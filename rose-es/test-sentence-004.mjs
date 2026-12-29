// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createSentenceEngine} from './sentence.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseline=parseLexicon(read('./data/ancora-r2.19-test.tsv')),extensions=parseExtensions(read('./conversation-data/extensions.tsv'),baseline),conversation=parseConversation(read('./conversation-data/progression.tsv'),baseline,extensions);
const registry=[...baseline,...extensions],byLemma=l=>registry.find(r=>r.lemma===l).id,byId=new Map(registry.map(r=>[r.id,r]));
const allForms=registry.flatMap(forms),formMap=new Map(allForms.map(f=>[f.form_id,f]));
assert.equal(registry.length,775);assert.equal(allForms.length,937);assert.equal(formMap.size,937);
const engine=createSentenceEngine({baseline,extensions,conversation});
const cases=[
 // polar, wh, accent, agreement, placement
 ['¿Comes?','accepted'],['¿Comes tú?','accepted'],['¿Tú comes?','accepted'],['¿No comes?','accepted'],
 ['¿Qué comes?','accepted'],['¿Qué come él?','accepted'],['¿Quién come?','accepted'],['¿Quiénes comen?','accepted'],
 ['¿Quiénes come?','rejected'],['¿Dónde vive?','accepted'],['¿Cuándo comes?','accepted'],['¿Cómo comes?','accepted'],
 ['¿Por qué no comes?','accepted'],['¿Qué le das?','accepted'],['¿A quién ves?','accepted'],['¿A quién das dinero?','accepted'],['¿A quién le das dinero?','accepted'],['¿A quién les das dinero?','rejected'],['¿Quiénes es él?','rejected'],['¿Cuáles es?','rejected'],['¿Qué hay?','accepted'],['¿Hay comida?','accepted'],
 ['¿Que comes?','unsupported'],['¿Quién come él?','rejected'],['¿Comes','unsupported'],['Comes?','unsupported'],
 ['¿Comes??','unsupported'],['¿Quiénes hay comida?','rejected'],['¿Yo comes?','rejected'],
 // single proclitics, reflexive agreement, dative, substitution
 ['Me veo','accepted'],['Te veo','accepted'],['Se ve','accepted'],['Se veo','rejected'],
 ['Él se ve','accepted'],['Yo te veo','accepted'],['Yo me veo','accepted'],['Tú me ves','accepted'],
 ['No me voy','accepted'],['Me voy','accepted'],['Se va','accepted'],['Yo se voy','rejected'],
 ['Nos vamos','accepted'],['Os vais','accepted'],['Vosotros os vais','accepted'],['Nos va','rejected'],
 ['Lo veo','accepted'],['La veo','accepted'],['Le doy dinero','accepted'],['Me doy dinero','accepted'],
 ['Me compro un libro','accepted'],['Se lo da','ambiguous'],['Le lo da','rejected'],['Me lo da','accepted'],
 ['Me lo doy','accepted'],['Lo me da','rejected'],['Lo he comido','accepted'],['Lo puedo comer','accepted'],
 ['Yo lo estoy comiendo','accepted'],['Lo he comiendo','rejected'],['Yo lo no veo','rejected'],
 ['Yo no lo veo','accepted'],['No veo lo','rejected'],['Se hay comida','rejected'],
 // single embedded enclitics, token/segment tracking, illegal double attachment
 ['Quiero irme','accepted'],['Quiero irse','rejected'],['Puedo verlo','accepted'],['Puedo verme','accepted'],
 ['No quiero comprarlo','accepted'],['Lo puedo verlo','rejected'],['El libro quiero comprarlo','accepted'],
 ['La casa quiero comprarlo','rejected'],['Quiero comprarme un libro','accepted'],['Estoy viéndolo','unsupported'],
 ['¿Puedes verlo?','accepted'],['¿Por qué quieres irte?','accepted'],['Puedo verlos','accepted'],
 // ordinary and marked fronted constituents
 ['El niño compra el libro','accepted'],['Compra el niño el libro','ambiguous'],['Compra el libro el niño','ambiguous'],
 ['El libro lo compra el niño','accepted'],['El libro el niño lo compra','ambiguous'],['El niño el libro lo compra','ambiguous'],
 ['La casa lo compra el niño','rejected'],['La casa la compra el niño','accepted'],['Los libros los compra el niño','accepted'],
 ['El libro los compra el niño','rejected'],['El niño compra los libros','accepted'],
 ['Compran los niños el libro','accepted'],['Compra los niños el libro','accepted'], // singular el libro may be the subject; no semantic inference
 ['Los niños compra el libro','rejected'],['El niño compra el libro hoy','accepted'],['Hoy compra el libro el niño','ambiguous'],
 ['El niño los libro compra','rejected']
];
const views={news:new Map(baseline.map(r=>[r.id,r.stage])),conversation:new Map(conversation.map(r=>[r.id,r.conversation_stage]))};
for(const [text,status] of cases){
 const result=engine.analyze(text);assert.equal(result.status,status,text);
 for(const [view,map] of Object.entries(views))for(const ceiling of [8,16,32,64,128,256,512]){
  const a=engine.analyze(text,{view,ceiling});
  for(const p of [...a.analyses,...(a.outside_analyses??[])]){
   assert.equal(p.distinct_lemmas,new Set(p.tokens.map(t=>t.lemma_id)).size);
   assert.equal(p.lemma_ids.length,p.distinct_lemmas);
   assert.deepEqual(p.outside,p.lemma_ids.filter(id=>!map.has(id)||map.get(id)>ceiling).map(id=>({lemma_id:id,required_stage:map.get(id)??null})));
   for(const t of p.tokens){assert.ok(byId.has(t.lemma_id));if(t.form_id){const f=formMap.get(t.form_id);assert.ok(f);assert.equal(t.surface,f.surface);assert.equal(t.lemma_id,f.lemma_id);}}
   const group=new Map();for(const t of p.tokens)(group.get(t.token_index)??(group.set(t.token_index,[]),group.get(t.token_index))).push(t);
   for(const g of group.values())if(g.length>1){assert.equal(g.length,2);assert.equal(g[0].segment_index,0);assert.equal(g[1].segment_index,1);assert.equal(g[0].surface+g[1].surface,g[0].orthographic_surface);assert.equal(g[0].orthographic_surface,g[1].orthographic_surface);}
  }
  if(a.status==='accepted'||a.status==='ambiguous')assert.ok(a.analyses.every(p=>p.outside.length===0));
  if(a.status==='outside-vocabulary')assert.ok(a.analyses.every(p=>p.outside.length>0));
  if(status==='rejected'||status==='unsupported')assert.equal(a.status,status,text+' '+view+' U'+ceiling);
 }
}
const reading=(text,context={})=>engine.analyze(text,{context});
assert.equal(reading('Se lo da',{clitic_reading:'dative'}).status,'accepted');
assert.equal(reading('Se lo da',{clitic_reading:'reflexive'}).status,'accepted');
assert.equal(reading('Se lo da',{clitic_reading:'pronominal'}).status,'rejected');
assert.equal(reading('Se lo da',{clitic_reading:'dative'}).analyses[0].tokens[0].recipient_number,null);
assert.equal(reading('Me veo').analyses[0].tokens[0].lemma_id,byLemma('yo'));
assert.equal(reading('Os vais').analyses[0].tokens[0].lemma_id,byLemma('tú'));
assert.equal(reading('Se ve').analyses[0].tokens[0].lemma_id,byLemma('él'));
assert.equal(reading('La veo').analyses[0].tokens[0].lemma_id,byLemma('él'));
assert.equal(reading('Yo me veo').analyses[0].distinct_lemmas,2);
assert.equal(reading('Puedo verlo').analyses[0].distinct_lemmas,3);
assert.equal(reading('Puedo verlo').analyses[0].tokens.find(t=>t.segment_index===0).form_id,byLemma('ver')+':nonfinite:infinitive');
assert.deepEqual(new Set(reading('Compra el niño el libro').analyses.map(p=>p.word_order)),new Set(['VSO','VOS']));
assert.equal(reading('Compra el niño el libro',{subject_lemma_id:byLemma('niño')}).analyses[0].word_order,'VSO');
assert.equal(reading('Compra el niño el libro',{word_order:'VOS'}).analyses[0].subject_lemma_id,byLemma('libro'));
assert.equal(reading('El libro el niño lo compra',{subject_lemma_id:byLemma('niño')}).analyses[0].word_order,'OSV');
assert.equal(reading('El niño el libro lo compra',{subject_lemma_id:byLemma('niño')}).analyses[0].word_order,'SOV');
assert.equal(reading('¿Quiénes comen?').analyses[0].subject.kind,'interrogative');
assert.equal(reading('¿Qué come él?').analyses[0].word_order,'OVS');
assert.equal(engine.analyze('¿Es él?',{ceiling:8}).status,'accepted');
assert.equal(engine.analyze('¿Es él?',{view:'news',ceiling:8}).status,'outside-vocabulary');
assert.equal(engine.analyze('¿Quién come?',{view:'news',ceiling:512}).status,'outside-vocabulary');
assert.equal(engine.analyze('¿Qué comes?',{ceiling:64}).status,'outside-vocabulary');
assert.throws(()=>reading('Se lo da',{clitic_reading:'magic'}));
assert.throws(()=>reading('Compra el niño el libro',{word_order:'XS'}));
assert.throws(()=>reading('Compra el niño el libro',{subject_lemma_id:'ES-X001'}));
const gen=engine.construct({verb_form_id:byLemma('ver')+':ind:present:1sg',subject:'yo',clitics:['te'],negative:true,question:true});
assert.equal(gen.text,'¿yo no te veo?');assert.equal(gen.accepted,true);
assert.equal(engine.construct({verb_form_id:byLemma('ver')+':ind:present:1sg',clitics:['se']}).accepted,false);
assert.equal(engine.construct({verb_form_id:byLemma('poder')+':ind:present:1sg',complement:'verlo'}).accepted,true);
console.log('ROSE-ES-004: '+cases.length+' fixtures × 2 views × 7 ceilings; clitic segments, six word orders, context and construction passed');
