// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createClauseEngine} from './clauses.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseline=parseLexicon(read('./data/ancora-r2.19-test.tsv')),extensions=parseExtensions(read('./conversation-data/extensions.tsv'),baseline),conversation=parseConversation(read('./conversation-data/progression.tsv'),baseline,extensions);
const registry=[...baseline,...extensions],byLemma=l=>registry.find(r=>r.lemma===l).id,byId=new Map(registry.map(r=>[r.id,r]));
const allForms=registry.flatMap(forms),formMap=new Map(allForms.map(f=>[f.form_id,f]));
assert.equal(registry.length,775);assert.equal(allForms.length,937);assert.equal(formMap.size,937);
const e=createClauseEngine({baseline,extensions,conversation});
const cases=[
 ['Es él y es ella','accepted'],['Yo como y tú trabajas','accepted'],['Como o trabajo','accepted'],
 ['Como pero no trabajo','accepted'],['Como, pero no trabajo','accepted'],['No como ni trabajo','accepted'],
 ['Como ni trabajo','rejected'],['No como ni no trabajo','rejected'],['Yo comes y trabajo','rejected'],
 ['Como y tú trabaja','rejected'],['Como y','unsupported'],['Como y trabajo y vivo','rejected'],
 ['Como porque trabajo','accepted'],['Como si vienes','accepted'],['Si vienes, como','accepted'],
 ['Si vienes como','unsupported'],['Si vendrás, como','rejected'],['Como si vendrías','rejected'],
 ['Cuando vengas, como','accepted'],['Como cuando vienes','accepted'],['Como aunque trabajes','accepted'],
 ['Aunque trabajas, como','accepted'],['Como mientras trabajas','accepted'],
 ['Como porque trabajes','rejected'],['Como aunque tú trabaja','rejected'],['Como, porque trabajo','accepted'],
 ['Digo que viene','accepted'],['Yo digo que tú vienes','accepted'],['Digo que tú viene','rejected'],
 ['Sé que viene','accepted'],['Veo que viene','accepted'],['Quiero que vengas','accepted'],
 ['Quiero que vienes','rejected'],['Quiero que tú venga','rejected'],['Digo que vengas','rejected'],
 ['Sé si vienes','accepted'],['Pregunto si vienes','accepted'],['Digo si vienes','rejected'],
 ['El niño que come trabaja','ambiguous'],['Los niños que trabajan comen','accepted'],
 ['Los niños que trabaja comen','rejected'],['El libro que compra el niño es nuevo','ambiguous'],
 ['Veo el libro que compra el niño','ambiguous'],['El niño que compra el libro trabaja','ambiguous'],
 ['El niño que trabaja come','accepted'],['El niño a quien ve la mujer trabaja','accepted'],
 ['Los niños a quienes ve la mujer trabajan','accepted'],['Los niños a quien ve la mujer trabajan','rejected'],
 ['El libro a quien ve la mujer es nuevo','rejected'],['El niño a quien ves trabaja','accepted'],
 ['El niño que trabaja','rejected'],['El niño que se va trabaja','accepted'],
 ['El niño compra el libro y trabajo','accepted'],['Compra el niño el libro y trabajo','ambiguous'],
 ['Compra el libro el niño y trabajo','ambiguous'],['El libro lo compra el niño y trabajo','accepted'],
 ['El libro el niño lo compra y trabajo','ambiguous'],['El niño el libro lo compra y trabajo','ambiguous'],
 ['El niño compra el libro porque trabajo','accepted'],['Comía y trabajo','ambiguous'],
 ['Me veo y me voy','accepted'],['Puedo verlo y como','accepted'],['¿Comes?','accepted'],
 ['¿Comes y trabajas?','unsupported'],['Como el libro','accepted'],['El libro compra el niño','accepted'],
 ['','unsupported'],['x'.repeat(361),'unsupported']
];
const views={news:new Map(baseline.map(r=>[r.id,r.stage])),conversation:new Map(conversation.map(r=>[r.id,r.conversation_stage]))};
for(const [text,status] of cases){
 const result=e.analyze(text);assert.equal(result.status,status,text);
 for(const [view,map] of Object.entries(views))for(const ceiling of [8,16,32,64,128,256,512]){
  const a=e.analyze(text,{view,ceiling});
  for(const p of [...a.analyses,...a.outside_analyses,...a.semantic_excluded]){
   assert.equal(p.distinct_lemmas,new Set(p.tokens.map(t=>t.lemma_id)).size);
   assert.deepEqual(p.outside,p.lemma_ids.filter(id=>!map.has(id)||map.get(id)>ceiling).map(id=>({lemma_id:id,required_stage:map.get(id)??null})));
   for(const t of p.tokens){assert.ok(byId.has(t.lemma_id));if(t.form_id){const f=formMap.get(t.form_id);assert.ok(f);assert.equal(t.surface,f.surface);assert.equal(t.lemma_id,f.lemma_id);}}
   const groups=new Map();for(const t of p.tokens)(groups.get(t.token_index)??(groups.set(t.token_index,[]),groups.get(t.token_index))).push(t);
   const words=text.trim().normalize('NFC').toLowerCase().replace(/^¿|[?.]$/g,'').replace(/,/g,' ').trim().split(/\s+/);
   assert.equal(groups.size,words.length);
   for(const [i,g] of groups){assert.equal(g.map(t=>t.surface).join(''),words[i]);if(g.length>1){assert.equal(g.length,2);assert.equal(g[0].segment_index,0);assert.equal(g[1].segment_index,1);}}
   for(const c of p.clauses){assert.ok(formMap.has(c.verb_form_id));assert.ok(c.subject_token_indices.every(i=>groups.has(i)));assert.ok(c.object_token_indices.every(i=>groups.has(i)));}
   if(p.relative_gap)assert.ok(p.tokens.some(t=>t.lemma_id===p.relative_gap.antecedent_lemma_id&&p.relative_gap.antecedent_token_indices.includes(t.token_index)));
  }
  if(a.status==='accepted'||a.status==='ambiguous')assert.ok(a.analyses.every(p=>p.outside.length===0));
  if(a.status==='outside-vocabulary')assert.ok(a.analyses.every(p=>p.outside.length>0));
  if(status==='rejected'||status==='unsupported')assert.equal(a.status,status,text+' '+view+' U'+ceiling);
 }
}
assert.equal(e.analyze('Es él y es ella',{ceiling:8}).status,'accepted');
assert.equal(e.analyze('Es él y es ella',{view:'news',ceiling:8}).status,'outside-vocabulary');
assert.equal(e.analyze('Yo como y tú trabajas',{ceiling:64}).status,'outside-vocabulary');
assert.equal(e.analyze('Yo como y tú trabajas',{view:'news',ceiling:512}).status,'outside-vocabulary');
const repeat=e.analyze('Es él y es ella',{ceiling:8}).analyses[0];assert.equal(repeat.distinct_lemmas,3);assert.equal(repeat.tokens.length,5);
const rel=e.analyze('El libro que compra el niño es nuevo');
assert.equal(rel.analyses[0].relative_gap.relative_role,'object');assert.equal(rel.analyses[0].semantic_penalty,0);
assert.equal(rel.analyses[1].relative_gap.relative_role,'subject');assert.equal(rel.analyses[1].semantic_findings[0].code,'inanimate-agent');
const strict=e.analyze('El libro que compra el niño es nuevo',{semantic:'strict'});
assert.equal(strict.status,'accepted');assert.equal(strict.semantic_excluded.length,1);
assert.equal(strict.analyses[0].clauses[1].virtual_object,true);
assert.equal(strict.analyses[0].tokens.filter(t=>t.lemma_id===byLemma('libro')).length,1);
const noSem=e.analyze('El libro que compra el niño es nuevo',{semantic:'off'});assert.equal(noSem.status,'ambiguous');assert.ok(noSem.analyses.every(a=>a.semantic_penalty===0));
assert.equal(e.analyze('Como el libro',{semantic:'strict'}).status,'semantic-conflict');
assert.equal(e.analyze('Como el libro',{semantic:'strict'}).semantic_excluded[0].semantic_findings[0].code,'nonfood-object');
assert.equal(e.analyze('El niño que come trabaja',{semantic:'strict'}).analyses[0].relative_gap.relative_role,'subject');
assert.equal(e.analyze('El niño a quien ve la mujer trabaja').analyses[0].connectives[1].lemma_id,byLemma('quien'));
assert.equal(e.analyze('Quiero que vengas').analyses[0].clauses[1].mood,'subjunctive');
assert.equal(e.analyze('Como porque trabajo').analyses[0].relation,'cause');
assert.equal(e.analyze('No como ni trabajo').analyses[0].clauses[1].effective_negative,true);
assert.equal(e.analyze('No como ni trabajo').analyses[0].clauses[1].negative,false);
assert.equal(e.analyze('Si vienes, como').analyses[0].clauses[0].verb_form_id,byLemma('comer')+':ind:present:1sg');
assert.equal(e.analyze('Comía y trabajo',{context:{subject_slot:'3sg'}}).status,'accepted');
const orders=[
 ['El niño compra el libro y trabajo','SVO'],
 ['Compra el niño el libro y trabajo','VSO'],
 ['Compra el libro el niño y trabajo','VOS'],
 ['El libro lo compra el niño y trabajo','OVS'],
 ['El libro el niño lo compra y trabajo','OSV'],
 ['El niño el libro lo compra y trabajo','SOV']
];
for(const [s,order] of orders){
 const r=e.analyze(s,{semantic:'strict',context:{subject_lemma_id:byLemma('niño'),word_order:order}});
 assert.equal(r.status,'accepted',s);assert.equal(r.analyses[0].clauses[0].word_order,order);
 for(const view of ['news','conversation'])for(const ceiling of [8,16,32,64,128,256,512]){
  const q=e.analyze(s,{view,ceiling,semantic:'strict',context:{subject_lemma_id:byLemma('niño'),word_order:order}});
  assert.ok(['accepted','outside-vocabulary'].includes(q.status));assert.equal(q.analyses[0].clauses[0].word_order,order);
 }

}
assert.throws(()=>e.analyze('Como y trabajo',{semantic:'magic'}));
assert.throws(()=>e.analyze('Como y trabajo',{dependent_context:{bogus:true}}));
console.log('ROSE-ES-005: '+cases.length+' fixtures × 2 views × 7 ceilings; all six orders, relative gaps, mood, semantic ranking/filtering and context passed');
