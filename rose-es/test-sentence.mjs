// SPDX-License-Identifier: GPL-3.0-only
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createSentenceEngine} from './sentence.mjs';
import {forms} from './morphology.mjs';
const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
const baseText=read('./data/ancora-r2.19-test.tsv'),extText=read('./conversation-data/extensions.tsv'),convText=read('./conversation-data/progression.tsv');
const hash=s=>createHash('sha256').update(s).digest('hex');
assert.equal(hash(baseText),'6608b2665f9da6ba343b1e33f4d903121301e4c3d4d379b28a697b6e7331fc3a');
assert.equal(hash(extText),'661c881f97b14deac9e2aa48504f193681244b5c1343018f52af1ff5fc5cf144');
assert.equal(hash(convText),'b5d9f86354b4e377d2d1b8337338bcf66acc980969df2536c0b7503c8cae5913');
const baseline=parseLexicon(baseText),extensions=parseExtensions(extText,baseline),conversation=parseConversation(convText,baseline,extensions);
const registry=[...baseline,...extensions],byLemma=l=>registry.find(r=>r.lemma===l).id;
const morphology=registry.flatMap(forms);
const engine=createSentenceEngine({baseline,extensions,conversation});
const cases=[
 ['Es él','accepted',8],['Es él','outside-vocabulary',4],['No soy yo','accepted',16],
 ['Yo no como','accepted',128],['Yo no como','outside-vocabulary',64],['Fui a casa','accepted',64],
 ['Fui a casa','outside-vocabulary',32],['Ella es grande','accepted',128],['Los niños comen','accepted',256],
 ['Las niñas comen','accepted',256],['Las niñas come','rejected',512],['Los niña comen','rejected',512],
 ['Ella es médico','rejected',512],['Ella es médica','ambiguous',512],['Nosotros comemos','accepted',128],
 ['Vosotras coméis','accepted',128],['Usted come','accepted',128],['Ustedes come','rejected',512],
 ['Yo comes','rejected',512],['No no como','rejected',512],['Yo como no','rejected',512],
 ['Hay comida','accepted',256],['Yo hay comida','rejected',512],['Puedo comer','accepted',128],
 ['He comido','accepted',128],['Estoy comiendo','accepted',128],['He comiendo','rejected',512],
 ['Estoy comido','rejected',512],['Tengo vino','accepted',512],['Vino','accepted',64],
 ['Hoy como','accepted',128],['Como hoy','accepted',128],['Hoy como ayer','rejected',512],
 ['La mano','rejected',512],['La mujer trabaja','accepted',256],['El mujer trabaja','rejected',512],
 ['Tengo la mano pequeña','accepted',256],['Tengo la mano pequeño','rejected',512],
 ['Voy a la escuela','accepted',512],['Voy a la escuela','outside-vocabulary',256],
 ['Voy a médica','rejected',512],['No tengo dinero','accepted',256],
 ['Comía','ambiguous',128],['Fui','ambiguous',32],['Él es grande.','accepted',128],
 ['E\u0301l es grande','accepted',128],['El es grande','rejected',512],
 ['¿Comes?','unsupported',512],['Canto','unsupported',512],['','unsupported',512],
 ['x'.repeat(241),'unsupported',512],['yo '.repeat(13)+'como','unsupported',512]
];
for(const [text,status,ceiling] of cases){
 const a=engine.analyze(text,{ceiling});assert.equal(a.status,status,text+' U'+ceiling);
 for(const x of a.analyses){
  assert.equal(x.distinct_lemmas,new Set(x.tokens.map(t=>t.lemma_id)).size);
  assert.equal(x.tokens.map(t=>t.token_index).join(','),x.tokens.map((_,i)=>i).join(','));
  for(const t of x.tokens){assert.ok(registry.some(r=>r.id===t.lemma_id));if(t.form_id)assert.ok(morphology.some(f=>f.form_id===t.form_id&&f.lemma_id===t.lemma_id&&f.surface===t.surface));}
 }
}
assert.equal(engine.analyze('Es él',{view:'news',ceiling:8}).status,'outside-vocabulary');
assert.equal(engine.analyze('Es él',{view:'news',ceiling:16}).status,'accepted');
const news=engine.analyze('Yo como',{view:'news',ceiling:512});
assert.equal(news.status,'outside-vocabulary');assert.equal(news.analyses[0].outside[0].required_stage,null);
for(const view of ['news','conversation'])for(const ceiling of [8,16,32,64,128,256,512])assert.ok(['accepted','outside-vocabulary'].includes(engine.analyze('Es él',{view,ceiling}).status));
const ambiguous=engine.analyze('Fui');
assert.deepEqual(new Set(ambiguous.analyses.map(a=>a.tokens[0].lemma_id)),new Set([byLemma('ser'),byLemma('ir')]));
assert.equal(engine.analyze('Fui',{context:{verb_lemma_id:byLemma('ir')}}).status,'accepted');
assert.equal(engine.analyze('Comía',{context:{subject_slot:'1sg'}}).analyses[0].subject.slot,'1sg');
assert.equal(engine.analyze('Comía',{context:{subject_slot:'3sg'}}).analyses[0].subject.slot,'3sg');
assert.equal(engine.analyze('Comía',{context:{subject_slot:'2sg'}}).status,'rejected');
assert.equal(engine.analyze('Ella come',{context:{gender:'m'}}).status,'rejected');
assert.equal(engine.analyze('Fui a casa').analyses[0].tokens[0].lemma_id,byLemma('ir'));
assert.equal(engine.analyze('Tengo vino').analyses[0].tokens.at(-1).lemma_id,byLemma('vino'));
assert.equal(engine.analyze('Vino').analyses[0].tokens[0].lemma_id,byLemma('venir'));
assert.equal(engine.analyze('No tengo dinero').analyses[0].negative,true);
const pron=engine.analyze('Ella es grande').analyses[0];assert.equal(pron.tokens[0].lemma_id,byLemma('él'));
const repeated=engine.analyze('Yo soy yo').analyses[0];assert.equal(repeated.distinct_lemmas,2);assert.equal(repeated.tokens.length,3);
const narrow=engine.analyze('Fui',{ceiling:8});assert.equal(narrow.status,'accepted');assert.equal(narrow.excluded_analyses,1);assert.equal(narrow.outside_analyses[0].tokens[0].lemma_id,byLemma('ir'));
assert.equal(engine.analyze('Yo tendría dinero',{context:{tense:'conditional'}}).status,'accepted');
assert.equal(engine.analyze('Yo tendría dinero',{context:{tense:'future'}}).status,'rejected');
assert.equal(engine.analyze('Ella no tendrá dinero').status,'accepted');
assert.equal(engine.analyze('Ella tenía dinero').status,'accepted');
assert.throws(()=>engine.analyze('Es él',{ceiling:7}));
assert.throws(()=>engine.analyze('Es él',{view:'other'}));
assert.throws(()=>engine.analyze('Es él',{context:{tense:'made-up'}}));
assert.throws(()=>engine.analyze('Es él',{context:{verb_lemma_id:'ES-X987'}}));
const tend=byLemma('tener')+':ind:present:1sg';
assert.equal(engine.construct({verb_form_id:tend,subject:'yo',complement:'dinero',negative:true}).text,'yo no tengo dinero');
assert.equal(engine.construct({verb_form_id:tend,subject:'yo',complement:'dinero',negative:true}).accepted,true);
assert.equal(engine.construct({verb_form_id:tend,subject:'tú',complement:'dinero'}).accepted,false);
assert.equal(engine.construct({verb_form_id:tend,complement:'dinero'},{ceiling:8}).accepted,false);
assert.throws(()=>engine.construct({verb_form_id:byLemma('tener')+':nonfinite:infinitive'}));
const serPast=byLemma('ser')+':ind:preterite:1sg';
assert.equal(engine.construct({verb_form_id:serPast,complement:'a casa'}).accepted,false);
assert.equal(engine.construct({verb_form_id:serPast,complement:'médico'}).accepted,true);
console.log('ROSE-ES-003: '+cases.length+' sentence fixtures, two views, seven ceilings, context, source pins and form identity checks passed');
