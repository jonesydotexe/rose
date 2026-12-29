// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createDiscourseEngine} from './discourse.mjs';
import {createClauseEngine} from './clauses.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseline=parseLexicon(read('./data/ancora-r2.19-test.tsv')),extensions=parseExtensions(read('./conversation-data/extensions.tsv'),baseline),conversation=parseConversation(read('./conversation-data/progression.tsv'),baseline,extensions);
const snapshot={baseline,extensions,conversation},roots=[...baseline,...extensions],byId=new Map(roots.map(r=>[r.id,r])),id=l=>roots.find(r=>r.lemma===l).id;
const fs=roots.flatMap(forms),formMap=new Map(fs.map(f=>[f.form_id,f]));
assert.equal(roots.length,775);assert.equal(fs.length,937);assert.equal(formMap.size,937);
const engine=createDiscourseEngine(snapshot),clause=createClauseEngine(snapshot);
const fixtures=[
 [['El niño compra el libro','Trabaja'],'preferred','niño'],
 [['El niño compra el libro','Él trabaja'],'preferred','niño'],
 [['El hombre ve el padre','Él trabaja'],'ambiguous'],
 [['El hombre ve el padre','Trabaja'],'preferred','hombre'],
 [['La mujer ve el niño','Ella trabaja'],'preferred','mujer'],
 [['La mujer ve el niño','Él trabaja'],'preferred','niño'],
 [['La mujer ve el niño','Lo ve'],'preferred','mujer','niño'],
 [['El niño compra el libro','Lo compra'],'preferred','niño','libro'],
 [['El niño trabaja','Se ve'],'preferred','niño','niño'],
 [['Yo trabajo','Comía'],'preferred','participant:speaker'],
 [['El niño trabaja','Comía'],'preferred','niño'],
 [['La mujer compra la casa','Es nueva'],'preferred','mujer'],
 [['La mujer trabaja','Él trabaja'],'unresolved',null],
 [['Los niños trabajan','Trabajan'],'preferred','niño'],
 [['Los niños trabajan','Él trabaja'],'unresolved',null],
 [['El niño trabaja','Yo trabajo','Trabaja'],'preferred','niño'],
 [['El niño trabaja','La mujer trabaja','Trabaja'],'preferred','mujer'],
 [['El niño trabaja','Usted trabaja','Trabaja'],'preferred','participant:formal-addressee'],
 [['El niño trabaja','Me ve'],'preferred','niño','participant:speaker'],
 [['El niño trabaja','Le doy el libro'],'preferred','participant:speaker','libro'],
 [['El niño compra el libro','Se lo doy'],'ambiguous'],
 [['El libro lo compra el niño','Lo compra'],'preferred','niño','libro'],
 [['El niño trabaja y come','Trabaja'],'unresolved','niño'],
 [['¿Quién trabaja?','Trabaja'],'unresolved',null],
 [['Hay pan','Come'],'unresolved',null],
 [['El niño trabaja','El niño trabaja','Él trabaja'],'preferred','niño'],
 [['El niño trabaja','Se va'],'preferred','niño',null],
 [['El niño trabaja','La mujer lo ve'],'preferred','mujer','niño'],
 [['El niño trabaja','Tú trabajas'],'preferred','participant:addressee'],
 [['Él trabaja'],'unresolved',null],
 [['El niño trabaja','Ella come','Ella trabaja'],'unresolved',null],
 [['El niño trabaja','Yo trabajo','Yo trabajo','Yo trabajo','Yo trabajo','Trabaja'],'unresolved',null],
 [['El niño compra el libro','Puedo verlo'],'unresolved','participant:speaker','libro'],
 [['El niño trabaja','No trabaja'],'preferred','niño'],
 [['La mujer trabaja','Ella trabaja'],'preferred','mujer'],
 [['La mujer trabaja','La veo'],'preferred','participant:speaker','mujer'],
 [['La mujer trabaja','Lo veo'],'unresolved','participant:speaker',null],
 [['Los niños trabajan','Los veo'],'preferred','participant:speaker','niño'],
 [['El niño trabaja','Es nueva'],'unresolved',null],
 [['La mujer la ve'],'ambiguous'],
 [['Es él','Es ella'],'unresolved',null],
 [['El niño trabaja','El niño comen'],'blocked'],
 [['El niño trabaja','palabraextranjera'],'blocked'],
 [['El hombre ve el padre',...Array(5).fill('Lo ve')],'unsupported']
];
const asId=l=>l===null?null:l.startsWith('participant:')?l:id(l);
const target=l=>l?.antecedent_lemma_id??l?.referent_id??null;
const last=r=>r.paths[0].steps.at(-1).links;
const stages=[8,16,32,64,128,256,512];
let evaluations=0,blocked=0,preferred=0,ambiguous=0,unresolved=0,limited=0;
for(const [sentences,status,s,o] of fixtures){
 const full=engine.analyze(sentences);assert.equal(full.status,status,sentences.join(' | '));
 if(full.paths.length&&s!==undefined)assert.equal(target(last(full).find(l=>l.role==='subject')),asId(s),sentences.join(' | '));
 if(full.paths.length&&o!==undefined)assert.equal(target(last(full).find(l=>l.role==='object')),asId(o),sentences.join(' | '));
 for(const view of ['news','conversation'])for(const ceiling of stages){
  const r=engine.analyze(sentences,{view,ceiling}),off=engine.analyze(sentences,{view,ceiling,policy:'off'});evaluations+=2;
  const source=sentences.map(t=>clause.analyze(t,{view,ceiling}));
  assert.deepEqual(r.sentences,source);
  const invalid=source.some(x=>!['accepted','ambiguous'].includes(x.status));
  if(invalid){
   assert.equal(r.status,'blocked');assert.equal(off.status,'blocked');assert.equal(r.paths.length,0);assert.equal(r.confidence,null);blocked++;continue;
  }
  assert.equal(off.status,'grammar-only');assert.equal(off.paths.length,0);
  if(r.status==='unsupported'){assert.equal(r.paths.length,0);assert.equal(r.confidence,null);limited++;continue;}
  assert.ok(r.paths.length>0&&r.paths.length<=256);
  if(r.status==='preferred')preferred++;else if(r.status==='ambiguous')ambiguous++;else if(r.status==='unresolved')unresolved++;else assert.fail(r.status);
  const best=r.paths.filter(p=>p.score===r.paths[0].score);
  assert.equal(r.confidence.best_path_count,best.length);assert.equal(r.confidence.calibrated,false);
  assert.equal(r.confidence.margin,r.paths.length>1?r.paths[0].score-r.paths[1].score:null);
  if(r.status==='ambiguous')assert.ok(best.length>1);
  for(const path of r.paths){
   assert.equal(path.score,path.steps.reduce((sum,s)=>sum+s.score_delta,0));
   assert.equal(path.steps.length,sentences.length);
   const refs=new Map(path.referents.map(x=>[x.referent_id,x]));
   for(const step of path.steps){
    const a=r.sentences[step.sentence_index].analyses[step.analysis_index];
    assert.equal(a.distinct_lemmas,new Set(a.tokens.map(t=>t.lemma_id)).size);
    assert.ok(a.lemma_ids.every(l=>byId.has(l)));
    for(const c of a.clauses)assert.ok(formMap.has(c.verb_form_id));
    for(const l of step.links){
     if(l.surface_lemma_id!==null){
      assert.ok(a.tokens.some(t=>t.token_index===l.token_index&&(t.segment_index??null)===l.segment_index&&t.lemma_id===l.surface_lemma_id));
     }else assert.equal(l.token_index,null);
     if(l.referent_id!==null){
      const ref=refs.get(l.referent_id);assert.ok(ref);assert.equal(ref.lemma_id,l.antecedent_lemma_id);
      if(ref.kind==='nominal'){
       assert.ok(ref.origin.sentence_index<=step.sentence_index);
       const original=path.steps[ref.origin.sentence_index],an=r.sentences[ref.origin.sentence_index].analyses[original.analysis_index];
       assert.ok(an.tokens.some(t=>t.lemma_id===ref.lemma_id&&t.token_index===ref.origin.token_index));
      }else assert.equal(ref.lemma_id,null);
     }
    }
   }
  }
 }
}
const tie=engine.analyze(['El hombre ve el padre','Él trabaja']);
assert.deepEqual(new Set(tie.paths.filter(p=>p.score===tie.paths[0].score).map(p=>p.steps[1].links[0].antecedent_lemma_id)),new Set([id('hombre'),id('padre')]));
assert.ok(tie.paths.some(p=>p.steps[1].links[0].referent_id===null));
const pronoun=engine.analyze(['El niño compra el libro','Él trabaja']);
assert.equal(last(pronoun)[0].surface_lemma_id,id('él'));assert.equal(last(pronoun)[0].antecedent_lemma_id,id('niño'));
assert.ok(pronoun.paths.some(p=>p.steps[1].links[0].evidence.includes('provisional:inanimate-agent')));
const obj=engine.analyze(['El niño compra el libro','Lo compra']);
assert.ok(obj.paths.every(p=>{const [s,o]=p.steps[1].links;return !s.referent_id||!o.referent_id||s.referent_id!==o.referent_id;}));
const refl=engine.analyze(['El niño trabaja','Se ve']);assert.equal(last(refl)[0].referent_id,last(refl)[1].referent_id);
const dat=engine.analyze(['El niño trabaja','Le doy el libro']);assert.equal(last(dat).find(l=>l.role==='indirect_object').antecedent_lemma_id,id('niño'));
const cluster=engine.analyze(['El niño compra el libro','Se lo doy']);assert.ok(cluster.paths.filter(p=>p.score===cluster.paths[0].score).every(p=>p.steps[1].links.find(l=>l.kind==='direct-clitic').antecedent_lemma_id===id('libro')));
const enclitic=engine.analyze(['El niño compra el libro','Puedo verlo']);assert.equal(last(enclitic)[1].segment_index,1);
const two=engine.analyze(['El niño trabaja','El niño trabaja','Él trabaja']);assert.equal(new Set(two.paths[0].referents.filter(r=>r.lemma_id===id('niño')).map(r=>r.referent_id)).size,2);
const expired=engine.analyze(['El niño trabaja','Yo trabajo','Yo trabajo','Yo trabajo','Yo trabajo','Trabaja']);assert.equal(last(expired)[0].referent_id,null);
const imperfect=engine.analyze(['El niño trabaja','Comía']);
assert.ok(imperfect.paths.some(p=>p.steps[1].links[0].referent_id==='participant:speaker'));
assert.ok(imperfect.sentences[1].analyses.some(a=>a.clauses[0].verb_form_id.endsWith(':1sg')));
assert.ok(imperfect.sentences[1].analyses.some(a=>a.clauses[0].verb_form_id.endsWith(':3sg')));
const low=engine.analyze(['Es él','Es ella'],{ceiling:8});assert.equal(low.status,'unresolved');assert.equal(low.sentences[0].analyses[0].distinct_lemmas,2);
assert.equal(engine.analyze(['Es él','Es ella'],{view:'news',ceiling:8}).status,'blocked');
const orders=[
 ['El niño compra el libro','SVO'],['Compra el niño el libro','VSO'],['Compra el libro el niño','VOS'],
 ['El libro lo compra el niño','OVS'],['El libro el niño lo compra','OSV'],['El niño el libro lo compra','SOV']
];
for(const [text,order] of orders)for(const view of ['news','conversation'])for(const ceiling of stages){
 const r=engine.analyze([text,'Trabaja'],{view,ceiling});evaluations++;
 if(r.status==='blocked')continue;
 const a=r.sentences[0].analyses[r.paths[0].steps[0].analysis_index];
 assert.equal(a.clauses[0].word_order,order,text);
 assert.equal(last(r)[0].antecedent_lemma_id,id('niño'));
 assert.ok(r.paths.some(p=>p.steps[1].links[0].referent_id===null));
}
assert.equal(engine.analyze([]).status,'unsupported');assert.equal(engine.analyze(Array(7).fill('Es él')).status,'unsupported');
assert.throws(()=>engine.analyze('Es él. Es ella.'));assert.throws(()=>engine.analyze(['Es él'],{policy:'strict'}));
assert.deepEqual(engine.analyze(['Él trabaja']),engine.analyze(['Él trabaja'])); // stateless deterministic calls
console.log('ROSE-ES-007:',JSON.stringify({fixtures:fixtures.length,evaluations,rankedMatrix:{blocked,preferred,ambiguous,unresolved,limited},sixOrders:84}));
