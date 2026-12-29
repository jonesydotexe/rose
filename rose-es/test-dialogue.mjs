// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createDialogueEngine,assessDialogue} from './dialogue.mjs';
import {createClauseEngine} from './clauses.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseline=parseLexicon(read('./data/ancora-r2.19-test.tsv')),extensions=parseExtensions(read('./conversation-data/extensions.tsv'),baseline),conversation=parseConversation(read('./conversation-data/progression.tsv'),baseline,extensions);
const snapshot={baseline,extensions,conversation},roots=[...baseline,...extensions],byId=new Map(roots.map(x=>[x.id,x])),id=l=>roots.find(x=>x.lemma===l).id;
const fs=roots.flatMap(forms),formMap=new Map(fs.map(f=>[f.form_id,f]));
assert.equal(roots.length,775);assert.equal(fs.length,937);assert.equal(formMap.size,937);
const e=createDialogueEngine(snapshot),clause=createClauseEngine(snapshot);
const to=ss=>ss.map((text,i)=>({speaker:i%2?'b':'a',addressee:i%2?'a':'b',text}));
const fixtures=[
 [['¿Trabajas?','Trabajo'],'preferred','predicate-compatible'],
 [['¿Trabajas?','Sí'],'preferred','polar-ellipsis'],
 [['¿Trabajas?','No'],'preferred','polar-ellipsis'],
 [['¿No trabajas?','Sí'],'unresolved','polarity-unresolved'],
 [['¿Trabajas?','No trabajo'],'preferred','predicate-compatible'],
 [['¿Trabajas?','Como'],'unresolved','not-established'],
 [['¿Qué comes?','Pan'],'preferred','wh-ellipsis'],
 [['¿Qué comes?','Como pan'],'preferred','predicate-compatible'],
 [['¿Quién trabaja?','El niño'],'preferred','wh-ellipsis'],
 [['¿Quién trabaja?','Yo'],'preferred','wh-ellipsis'],
 [['¿Quién trabaja?','Trabajo'],'preferred','predicate-compatible'],
 [['¿Dónde vives?','Aquí'],'preferred','wh-ellipsis'],
 [['¿Dónde vives?','En casa'],'preferred','wh-ellipsis'],
 [['¿Qué no comes?','Pan'],'blocked'],
 [['¿Qué no comes?','Como pan'],'unresolved','not-established'],
 [['¿Qué no comes?','No como pan'],'preferred','predicate-compatible'],
 [['¿Cuándo trabajas?','Hoy'],'preferred','wh-ellipsis'],
 [['¿A quién ves?','El niño'],'blocked'],
 [['¿Qué comes?','Sí'],'blocked'],
 [['¿Trabajas?','Pan'],'blocked'],
 [['Yo trabajo','Tú trabajas'],'preferred'],
 [['Te veo','Me ves'],'preferred'],
 [['¿Trabajas?','Trabajo','¿Comes?','Como'],'preferred','predicate-compatible'],
 [['El niño trabaja y come','Trabaja'],'preferred'],
 [['El libro que compra el niño es nuevo','Lo veo'],'preferred'],
 [['El niño a quien ve la mujer trabaja','Él trabaja'],'preferred'],
 [['Si vienes, como','Como'],'preferred'],
 [['Quiero que vengas','Vengo'],'preferred'],
 [['El niño trabaja','Digo que viene'],'preferred'],
 [['¿Es él?','Es él'],'unresolved','not-established'],
 [['¿Eres tú?','Soy yo'],'unresolved','predicate-compatible'],
 [['¿Trabajas?','Sí','No'],'blocked'],
 [['¿Trabajas?'],'unresolved'],
 [['No'],'blocked'],
 [['El hombre ve el padre','Él trabaja'],'ambiguous'],
 [['¿Ves el libro?','Veo el libro'],'preferred','predicate-compatible'],
 [['¿Ves el libro?','Veo la casa'],'unresolved','not-established'],
 [['¿Cuál comes?','Pan'],'preferred','wh-ellipsis'],
 [['¿Trabajas?','¿Comes?'],'unresolved','new-question'],
 [['El niño trabaja','Él comen'],'blocked'],
 [['¿Trabajas?','palabraextranjera'],'blocked'],
 [['La mujer trabaja','Digo que trabaja'],'preferred'],
 [['El niño trabaja y no come','Come'],'preferred'],
 [['El hombre ve el padre',...Array(5).fill('Lo ve')],'unsupported']
];
const counts={};let evaluations=0;
for(const [texts,status,reply] of fixtures){
 const input=to(texts),full=e.analyze(input);assert.equal(full.status,status,texts.join(' | '));
 if(reply)assert.equal(full.paths[0].responses.at(-1).kind,reply,texts.join(' | '));
 for(const view of ['news','conversation'])for(const ceiling of [8,16,32,64,128,256,512]){
  const r=e.analyze(input,{view,ceiling});evaluations++;counts[r.status]=(counts[r.status]??0)+1;
  const stage=new Map(view==='news'?baseline.map(x=>[x.id,x.stage]):conversation.map(x=>[x.id,x.conversation_stage]));
  for(const [i,t] of r.turns.entries()){
   assert.deepEqual(t.grammar,clause.analyze(input[i].text,{view,ceiling}));
   for(const a of t.analyses){
    assert.equal(a.distinct_lemmas,new Set(a.tokens.map(t=>t.lemma_id)).size);
    assert.ok(a.lemma_ids.every(id=>byId.has(id)&&stage.has(id)&&stage.get(id)<=ceiling));
    assert.deepEqual(new Set(a.lemma_ids),new Set(a.tokens.map(t=>t.lemma_id)));
    const visible=input[i].text.trim().normalize('NFC').toLowerCase().replace(/^¿|[?.]$/g,'').replace(/,/g,' ').trim().split(/\s+/);
    const grouped=new Map();
    for(const t of a.tokens){const row=grouped.get(t.token_index)??[];row.push(t);grouped.set(t.token_index,row);if(t.form_id)assert.equal(formMap.get(t.form_id).lemma_id,t.lemma_id);}
    assert.deepEqual([...grouped].sort((a,b)=>a[0]-b[0]).map(([,g])=>g.map(x=>x.surface).join('')),visible);
    for(const c of a.clauses)assert.ok(formMap.has(c.verb_form_id));
    if(a.kind==='fragment'){assert.ok(a.clauses[0].virtual_verb);assert.ok(!a.tokens.some(t=>t.role==='verb'));assert.equal(a.response.virtual_form_id,a.clauses[0].verb_form_id);}
   }
   const feedback=assessDialogue(r,i);assert.ok(['review-required','unassessed'].includes(feedback.assessment));
   assert.ok(feedback.lemma_ids.every(id=>stage.has(id)&&stage.get(id)<=ceiling));
  }
  if(!r.paths.length){assert.ok(['blocked','unsupported'].includes(r.status));assert.equal(r.confidence,null);continue;}
  assert.ok(r.paths.length<=256);
  assert.equal(r.confidence.calibrated,false);
  assert.equal(r.confidence.best_path_count,r.paths.filter(p=>p.score===r.paths[0].score).length);
  for(const p of r.paths){
   assert.equal(p.score,p.steps.reduce((n,s)=>n+s.score_delta,0)+p.responses.reduce((n,s)=>n+s.score,0));
   const refs=new Map(p.referents.map(x=>[x.referent_id,x]));
   for(const s of p.steps){
    const a=r.turns[s.sentence_index].analyses[s.analysis_index];assert.ok(a);
    for(const l of s.links){
     if(l.surface_lemma_id!==null)assert.ok(a.tokens.some(x=>x.token_index===l.token_index&&(x.segment_index??null)===l.segment_index&&x.lemma_id===l.surface_lemma_id));
     if(l.referent_id!==null){
      const ref=refs.get(l.referent_id);assert.ok(ref);assert.equal(ref.lemma_id,l.antecedent_lemma_id);
      if(ref.kind==='nominal'){
       assert.ok(ref.origin.sentence_index<=s.sentence_index);
       const parent=p.steps.find(x=>x.sentence_index===ref.origin.sentence_index);
       assert.ok(r.turns[parent.sentence_index].analyses[parent.analysis_index].tokens.some(t=>t.token_index===ref.origin.token_index&&t.lemma_id===ref.lemma_id));
      }else assert.equal(ref.lemma_id,null);
     }
    }
   }
  }
 }
}
const get=ss=>e.analyze(to(ss)),links=(r,i,c='matrix')=>r.paths[0].steps.find(s=>s.sentence_index===i&&s.clause===c).links;
const switcher=get(['Yo trabajo','Tú trabajas']);assert.equal(links(switcher,0)[0].referent_id,'participant:a');assert.equal(links(switcher,1)[0].referent_id,'participant:a');
const clitic=get(['Te veo','Me ves']);assert.equal(links(clitic,0)[1].referent_id,'participant:b');assert.equal(links(clitic,1)[1].referent_id,'participant:b');
const wh=get(['¿Qué comes?','Pan']);assert.deepEqual(wh.turns[1].analyses[0].lemma_ids,[id('pan')]);assert.equal(assessDialogue(wh,1).standalone_grammar,'rejected');assert.equal(assessDialogue(wh,1).alternatives[0].construction,'fragment');assert.equal(wh.turns[1].analyses[0].clauses[0].verb_form_id,id('comer')+':ind:present:1sg');
assert.equal(links(wh,1)[0].referent_id,'participant:b');
const particle=get(['¿Trabajas?','Sí']);assert.deepEqual(particle.turns[1].analyses[0].lemma_ids,[id('sí')]);assert.equal(particle.paths[0].responses[0].polarity,'positive');
const relative=get(['El libro que compra el niño es nuevo','Lo veo']);assert.equal(links(relative,0,'dependent').find(l=>l.kind==='relative-gap').antecedent_lemma_id,id('libro'));assert.equal(links(relative,0,'dependent').find(l=>l.kind==='relative-gap').surface_lemma_id,id('que'));
assert.equal(links(relative,1)[1].antecedent_lemma_id,id('libro'));
const coord=get(['El niño trabaja y come','Trabaja']);assert.equal(links(coord,0,'dependent')[0].referent_id,links(coord,0)[0].referent_id);
assert.ok(coord.paths.some(p=>p.steps.find(s=>s.clause==='dependent').links[0].referent_id===null));
const initial=get(['Si vienes, como','Como']);assert.equal(initial.paths[0].steps[0].clause,'dependent');
assert.equal(links(initial,0,'dependent')[0].referent_id,'participant:b');assert.equal(links(initial,0)[0].referent_id,'participant:a');
const formal=e.analyze([{speaker:'a',addressee:'b',address:'formal',text:'¿Usted trabaja?'},{speaker:'b',addressee:'a',text:'Trabajo'}]);
assert.equal(formal.status,'preferred');assert.equal(links(formal,0)[0].referent_id,'participant:b');assert.equal(formal.paths[0].responses[0].kind,'predicate-compatible');
const formalImplicit=e.analyze([{speaker:'a',addressee:'b',address:'formal',text:'¿Trabaja?'},{speaker:'b',addressee:'a',text:'Trabajo'}]);assert.equal(formalImplicit.status,'preferred');assert.ok(formalImplicit.paths.some(p=>p.steps[0].links[0].referent_id===null));
const sameSpeaker=e.analyze([{speaker:'a',addressee:'b',text:'¿Trabajas?'},{speaker:'a',addressee:'b',text:'Sí'}]);assert.equal(sameSpeaker.status,'blocked');
const low=e.analyze(to(['¿Es él?','No']),{ceiling:8});assert.equal(low.status,'blocked');assert.equal(low.turns[1].status,'outside-vocabulary');
const noInNews=e.analyze(to(['¿Trabajas?','Sí']),{view:'news',ceiling:512});assert.equal(noInNews.status,'blocked');assert.equal(noInNews.turns[1].outside_analyses[0].outside[0].required_stage,null);
assert.equal(e.analyze([]).status,'unsupported');assert.throws(()=>e.analyze([{speaker:'a',addressee:'a',text:'Trabajo'}]));
assert.equal(e.analyze([{speaker:'a',addressee:'b',text:'Trabajo'},{speaker:'b',addressee:'c',text:'Trabajo'}]).status,'unsupported');
assert.deepEqual(get(['¿Trabajas?','Trabajo']),get(['¿Trabajas?','Trabajo']));
console.log('ROSE-ES-008:',JSON.stringify({fixtures:fixtures.length,evaluations,counts,contract:'descriptive-no-grade'}));
