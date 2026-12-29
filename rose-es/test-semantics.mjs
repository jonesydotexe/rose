// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createSemanticRegistry,parseObservations} from './semantics.mjs';
import {observe,observationTsv} from './build-semantics.mjs';
import {createClauseEngine} from './clauses.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseline=parseLexicon(read('./data/ancora-r2.19-test.tsv')),extensions=parseExtensions(read('./conversation-data/extensions.tsv'),baseline),conversation=parseConversation(read('./conversation-data/progression.tsv'),baseline,extensions);
const snapshot={baseline,extensions,conversation},roots=[...baseline,...extensions],data=read('./semantic-data/observations.tsv');
assert.equal(createHash('sha256').update(data).digest('hex'),'ab80aab1c6c982c8b17e6d814e8c7bba45f0c9d55b7ba685226a4277ff70764f');
const sem=createSemanticRegistry(snapshot,data),id=l=>roots.find(r=>r.lemma===l).id;
assert.equal(sem.records.length,775);
assert.equal(sem.records.filter(r=>r.stages.news!==null).length,512);
assert.equal(sem.records.filter(r=>r.stages.conversation!==null).length,512);
const f=roots.flatMap(forms);assert.equal(f.length,937);assert.equal(new Set(f.map(x=>x.form_id)).size,937);
assert.equal(parseObservations(data,roots).size,313);
for(const r of sem.records){
 assert.equal(r.lemma,roots.find(x=>x.id===r.lemma_id).lemma);
 assert.ok(['provisional','unknown'].includes(r.animacy.status));
 assert.ok(['provisional','unknown'].includes(r.agency.status));
 for(const p of [...Object.values(r.roles),...Object.values(r.selection)])assert.ok(['provisional','unknown'].includes(p.status));
 const t=r.transitivity;assert.equal(t.lexical_verb_tokens,t.with_direct_object+t.without_direct_object);
 for(const o of t.observations){
  const lex=roots.find(x=>x.id===r.lemma_id),conv=conversation.find(x=>x.id===r.lemma_id);
  const count=o.corpus==='ancora'?(lex.count??conv?.written_count):conv?.spoken_count;
  if(count!=null)assert.ok(o.tokens+o.aux<=count,r.lemma+' '+o.corpus);
 }
}
assert.equal(sem.byId.get(id('niño')).animacy.value,'animate');
assert.equal(sem.byId.get(id('comprar')).roles.subject.value,'agent');
assert.equal(sem.byId.get(id('ver')).roles.subject.value,'experiencer');
assert.equal(sem.byId.get(id('comer')).selection.object.value,'food');
assert.equal(sem.byId.get(id('el')).animacy.status,'unknown');
assert.equal(sem.byId.get(id('comprar')).transitivity.status,'verified-observation');
assert.equal(createSemanticRegistry(snapshot).byId.get(id('comprar')).transitivity.status,'unknown');
assert.throws(()=>parseObservations(data+data.split('\n')[1]+'\n',roots));
assert.throws(()=>parseObservations(data.replace(/ES-L\d{4}/,'ES-L9999'),roots));
// Artificial CoNLL-U: two obj dependents count once; subtype collapses; AUX separate;
// multiword rows and empty nodes ignored; sentence-local head IDs reset.
const row=(i,l,p,h,d)=>[i,l,l,p,'_','_',h,d,'_','_'].join('\t');
const sample=[row(1,'comprar','VERB',0,'root'),row(2,'pan','NOUN',1,'obj'),row(3,'carne','NOUN',1,'obj'),row(4,'niño','NOUN',1,'nsubj:pass'),row(5,'haber','AUX',1,'aux'),row('5.1','comprar','VERB',0,'root'),'',row(1,'comprar','VERB',0,'root'),row('1-2','comprar','VERB',0,'root')].join('\n');
const o=observe(sample);assert.deepEqual(o.get('comprar'),[2,1,0,1,0,0,0,0,0]);assert.deepEqual(o.get('haber'),[0,0,0,0,0,0,0,0,1]);
assert.match(observationTsv(roots,o,new Map()),/ancora\t2\t1\t0\t1\t0\t0\t0\t0\t0/);
const e=createClauseEngine(snapshot),stages=[8,16,32,64,128,256,512],policies=['off','rank','strict'];
const scenarios=[
 ['el niño','compra','el libro','lo','niño','literal'],
 ['el niño','come','el pan','lo','niño','literal'],
 ['el hombre','ve','el padre','lo','hombre','tie'],
 ['la ciudad','compra','la casa','la','ciudad','metonymy']
];
const stats=Object.fromEntries(policies.map(p=>[p,{inView:0,goldRetained:0,uniqueBestGold:0,tiedBestGold:0,excludedGold:0}]));
const key=a=>JSON.stringify([a.kind,a.clauses,a.tokens,a.lemma_ids,a.outside]);
let evaluations=0;
for(const [s,v,o,cl,subject,kind] of scenarios){
 const cases={SVO:s+' '+v+' '+o,VSO:v+' '+s+' '+o,VOS:v+' '+o+' '+s,OVS:o+' '+cl+' '+v+' '+s,OSV:o+' '+s+' '+cl+' '+v,SOV:s+' '+o+' '+cl+' '+v};
 for(const [order,sentence] of Object.entries(cases))for(const view of ['news','conversation'])for(const ceiling of stages){
  const gold=a=>a.clauses[0].word_order===order&&a.clauses[0].subject_lemma_id===id(subject);
  const result=Object.fromEntries(policies.map(p=>[p,e.analyze(sentence,{view,ceiling,semantic:p})]));evaluations+=3;
  const {off,rank,strict}=result;
  assert.deepEqual(new Set(off.analyses.map(key)),new Set(rank.analyses.map(key)));
  assert.deepEqual(new Set(off.outside_analyses.map(key)),new Set(rank.outside_analyses.map(key)));
  if(off.status==='outside-vocabulary'){assert.equal(strict.status,off.status);continue;}
  assert.ok(off.analyses.some(gold),sentence);
  assert.deepEqual(new Set(off.analyses.map(key)),new Set([...strict.analyses,...strict.semantic_excluded].map(key)));
  for(const [p,r] of Object.entries(result)){
   for(const a of [...r.analyses,...r.semantic_excluded])assert.equal(a.distinct_lemmas,new Set(a.tokens.map(t=>t.lemma_id)).size);
   if(view!=='conversation'||ceiling!==512)continue;
   const m=stats[p];m.inView++;
   if(r.analyses.some(gold))m.goldRetained++;
   if(r.semantic_excluded.some(gold))m.excludedGold++;
   const best=r.analyses.filter(a=>a.semantic_penalty===r.analyses[0]?.semantic_penalty);
   if(best.some(gold)){if(best.length===1)m.uniqueBestGold++;else m.tiedBestGold++;}
  }
  if(kind==='literal')assert.ok(rank.analyses.filter(a=>a.semantic_penalty===rank.analyses[0].semantic_penalty).every(gold));
  if(kind==='tie')assert.ok(rank.analyses.every(a=>a.semantic_penalty===0));
  if(kind==='metonymy')assert.ok(strict.semantic_excluded.some(gold));
 }
}
assert.equal(evaluations,1008);
assert.deepEqual(stats,{off:{inView:24,goldRetained:24,uniqueBestGold:8,tiedBestGold:16,excludedGold:0},rank:{inView:24,goldRetained:24,uniqueBestGold:16,tiedBestGold:8,excludedGold:0},strict:{inView:24,goldRetained:18,uniqueBestGold:14,tiedBestGold:4,excludedGold:6}});
assert.ok(e.analyze('Como',{semantic:'strict'}).analyses.every(a=>a.semantic_penalty===0));
assert.ok(e.analyze('Él compra el libro',{semantic:'strict'}).analyses.every(a=>a.semantic_penalty===0));
assert.equal(e.analyze('El niño comen el pan').status,'rejected');
const coverage={animacy:sem.records.filter(r=>r.animacy.status==='provisional').length,agency:sem.records.filter(r=>r.agency.status==='provisional').length,observed:sem.records.filter(r=>r.transitivity.status==='verified-observation').length,profiles:sem.records.filter(r=>Object.values(r.roles).some(x=>x.status==='provisional')).length,restrictions:sem.records.filter(r=>Object.values(r.selection).some(x=>x.status==='provisional')).length};
console.log('ROSE-ES-006:',JSON.stringify({records:sem.records.length,coverage,evaluations,stats}));
