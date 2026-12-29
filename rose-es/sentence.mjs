// SPDX-License-Identifier: GPL-3.0-only
import {forms} from './morphology.mjs';
import {STAGES} from './stages.mjs';

// This is a bounded teaching grammar, not a Spanish grammaticality oracle.
const slots=['1sg','2sg','3sg','1pl','2pl','3pl'];
const pronouns={
 yo:[['yo','1sg',null],['nosotros','1pl','m'],['nosotras','1pl','f']],
 tú:[['tú','2sg',null],['vosotros','2pl','m'],['vosotras','2pl','f'],['usted','3sg',null],['ustedes','3pl',null]],
 él:[['él','3sg','m'],['ella','3sg','f'],['ellos','3pl','m'],['ellas','3pl','f']],
 uno:[['uno','3sg','m'],['una','3sg','f']]
};
// Explicit paradigms, not guessed suffix stripping. Noun flags specify bare mass use.
const nouns={
 casa:['casa','casas','f'],libro:['libro','libros','m'],día:['día','días','m'],
 mujer:['mujer','mujeres','f'],hombre:['hombre','hombres','m'],persona:['persona','personas','f'],
 padre:['padre','padres','m'],madre:['madre','madres','f'],dinero:['dinero','dineros','m',true],
 comida:['comida','comidas','f',true],carne:['carne','carnes','f',true],pan:['pan','panes','m',true],
 escuela:['escuela','escuelas','f'],ciudad:['ciudad','ciudades','f'],mano:['mano','manos','f'],
 vino:['vino','vinos','m',true],
 niño:['niño','niños','m','niña','niñas'],amigo:['amigo','amigos','m','amiga','amigas'],
 médico:['médico','médicos','m','médica','médicas'],trabajador:['trabajador','trabajadores','m','trabajadora','trabajadoras']
};
const adjectives={
 grande:['grande','grandes','grande','grandes'],nuevo:['nuevo','nuevos','nueva','nuevas'],
 pequeño:['pequeño','pequeños','pequeña','pequeñas'],
 trabajador:['trabajador','trabajadores','trabajadora','trabajadoras'],
 médico:['médico','médicos','médica','médicas']
};
const adverbs=new Set(['hoy','ayer','mañana','aquí','allí']);
const place=new Set(['aquí','allí']);
const locationNouns=new Set(['casa','escuela','ciudad']);
const prep=new Set(['a','en','de','con','para']);
const intransitive=new Set(['ir','venir','salir','vivir','trabajar','hablar','comer']);
const transitive=new Set(['tener','hacer','decir','poner','ver','saber','querer','dar','llevar','comprar','preguntar','comer']);
const modal=new Set(['poder','deber','querer']);
const normalize=s=>s.normalize('NFC').toLowerCase();
const unique=a=>[...new Set(a)];
const slot=(person,number)=>String(person)+(number==='singular'?'sg':'pl');
const matchGender=(a,b)=>!a||!b||a===b;
const num=s=>s.endsWith('pl')?'pl':'sg';
export function createSentenceEngine({baseline,extensions,conversation}){
 const registry=[...baseline,...extensions],roots=new Map(registry.map(r=>[r.lemma,r]));
 const ids=new Set(registry.map(r=>r.id));
 if(registry.length!==775||roots.size!==775||ids.size!==775||baseline.length!==512||conversation.length!==512||new Set(conversation.map(r=>r.id)).size!==512||conversation.some(r=>!ids.has(r.id)))throw Error('invalid lexical snapshot');
 const maps={news:new Map(baseline.map(r=>[r.id,r.stage])),conversation:new Map(conversation.map(r=>[r.id,r.conversation_stage]))};
 const index=new Map();
 const add=(lemma,surface,role,features={})=>{
  const root=roots.get(lemma);if(!root)throw Error('missing curated lemma: '+lemma);
  const x={lemma_id:root.id,lemma,surface,role,...features};
  const a=index.get(surface)||[];a.push(x);index.set(surface,a);
 };
 for(const [lemma,variants] of Object.entries(pronouns))for(const [surface,subject_slot,gender] of variants)add(lemma,surface,'pronoun',{subject_slot,gender,number:num(subject_slot)});
 for(const [lemma,surfaces] of [['el',['el','los','la','las']],['uno',['un','unos','una','unas']]])
  surfaces.forEach((s,i)=>add(lemma,s,'determiner',{gender:i<2?'m':'f',number:i%2?'pl':'sg'}));
 for(const [lemma,[sg,pl,g,otherSg,otherPl]] of Object.entries(nouns)){
  add(lemma,sg,'noun',{gender:g,number:'sg',mass:otherSg===true});add(lemma,pl,'noun',{gender:g,number:'pl'});
  if(typeof otherSg==='string'){add(lemma,otherSg,'noun',{gender:'f',number:'sg'});add(lemma,otherPl,'noun',{gender:'f',number:'pl'});}
 }
 for(const [lemma,surfaces] of Object.entries(adjectives))surfaces.forEach((surface,i)=>add(lemma,surface,'adjective',{gender:i<2?'m':'f',number:i%2?'pl':'sg'}));
 for(const lemma of adverbs)add(lemma,lemma,'adverb');
 for(const lemma of prep)add(lemma,lemma,'preposition');
 add('no','no','negation');
 for(const root of registry)for(const f of forms(root))add(root.lemma,f.surface,'verb',f);
 function analyze(text,{view='conversation',ceiling=512,context={}}={}){
  if(!Object.hasOwn(maps,view)||!STAGES.includes(ceiling))throw Error('invalid view or ceiling');
  if(!context||typeof context!=='object'||Array.isArray(context)||Object.keys(context).some(k=>!['subject_slot','gender','verb_lemma_id','tense'].includes(k))||
   (context.subject_slot!=null&&!slots.includes(context.subject_slot))||(context.gender!=null&&!['m','f'].includes(context.gender))||
   (context.verb_lemma_id!=null&&!ids.has(context.verb_lemma_id))||
   (context.tense!=null&&!['present','preterite','imperfect','future','conditional'].includes(context.tense)))throw Error('invalid context');
  if(typeof text!=='string')throw Error('text required');
  const base={schema:'rose-es/sentence/1',view,ceiling,analyses:[]};
  if(text.length>240)return {...base,status:'unsupported',reason:'input too long'};
  const clean=normalize(text.trim()).replace(/\.$/,'');
  if(!/^[a-záéíóúüñ]+(?:\s+[a-záéíóúüñ]+)*$/u.test(clean))return {...base,status:'unsupported',reason:'plain declarative clause required'};
  const words=clean.split(/\s+/);
  if(words.length>12)return {...base,status:'unsupported',reason:'maximum 12 tokens'};
  const candidates=words.map(w=>index.get(w)||[]);
  const diagnostics=words.map((surface,i)=>({surface,candidates:unique(candidates[i].map(x=>x.lemma_id)),known_lemma_id:roots.get(surface)?.id??null}));
  if(candidates.some(a=>!a.length))return {...base,status:'unsupported',reason:'unmodelled token or form',tokens:diagnostics};
  const at=(i,role)=> (candidates[i]||[]).filter(x=>x.role===role).map(x=>({...x,token_index:i}));
  // Return all agreeing noun phrase parses, with a tightly bounded length.
  function np(i,kind){
   const out=[];
   if(kind!=='object')for(const p of at(i,'pronoun'))out.push({end:i+1,tokens:[p],gender:p.gender,number:p.number,subject_slot:p.subject_slot});
   for(const d of [null,...at(i,'determiner')]){
    const ni=i+(d?1:0);
    for(const n of at(ni,'noun')){
     if(d&&(d.gender!==n.gender||d.number!==n.number))continue;
     if(!d&&(kind==='subject'||(kind==='object'&&n.number==='sg'&&!n.mass)))continue;
     const t=d?[d,n]:[n],b={gender:n.gender,number:n.number,subject_slot:'3'+n.number};
     out.push({...b,end:ni+1,tokens:t});
     for(const a of at(ni+1,'adjective'))if(a.gender===n.gender&&a.number===n.number)out.push({...b,end:ni+2,tokens:[...t,a]});
    }
   }
   return out;
  }
  const starts=[null,...at(0,'adverb').filter(a=>!place.has(a.lemma))];
  const subjects=starts.flatMap(prefix=>{const i=prefix?1:0;return [{end:i,tokens:[],gender:null,subject_slot:null},...np(i,'subject')].map(s=>({...s,prefix}));});
  const analyses=[];
  function tail(f,subject,i){
   const out=[];
   const record=(end,tokens,frame,gender=null)=>out.push({end,tokens,frame,gender});
   if(f.usage==='existential'){
    if(subject.tokens.length)return [];
    for(const x of np(i,'object'))record(x.end,x.tokens,'existential');
    return out;
   }
   const lemma=f.lemma;
   if(lemma==='ser'||lemma==='estar'){
    for(const a of at(i,'adjective'))if(a.number===num(slot(f.person,f.number))&&matchGender(a.gender,subject.gender))record(i+1,[a],'copula-adjective',a.gender);
    if(lemma==='ser'){
     for(const p of np(i,'predicate'))if(p.number===num(slot(f.person,f.number))&&matchGender(p.gender,subject.gender))record(p.end,p.tokens,'copula-nominal',p.gender);
     // Elliptical ser is a labelled candidate, not a claim of complete predication.
     if(i===words.length)record(i,[],'elliptical-copula');
    }
   }
   if(intransitive.has(lemma))record(i,[],'intransitive');
   if(transitive.has(lemma))for(const x of np(i,'object'))record(x.end,x.tokens,'transitive');
   if(['ir','venir','salir','vivir','trabajar','estar'].includes(lemma)){
    for(const a of at(i,'adverb'))if(place.has(a.lemma))record(i+1,[a],'location');
    for(const p of at(i,'preposition')){
     if(!(['ir','venir','salir'].includes(lemma)?['a','de']:['en']).includes(p.lemma))continue;
     for(const x of np(i+1,'predicate'))if(x.tokens.some(t=>t.role==='noun'&&locationNouns.has(t.lemma))&&(x.tokens.some(t=>t.role==='determiner')||x.tokens.some(t=>t.role==='noun'&&t.lemma==='casa')))record(x.end,[p,...x.tokens],'location');
    }
   }
   for(const v of at(i,'verb')){
    const kind=modal.has(lemma)&&v.verb_form==='infinitive'?'modal-infinitive':lemma==='haber'&&v.verb_form==='participle'?'perfect':lemma==='estar'&&v.verb_form==='gerund'?'progressive':null;
    if(!kind)continue;
    if(intransitive.has(v.lemma))record(i+1,[v],kind);
    if(transitive.has(v.lemma))for(const x of np(i+1,'object'))record(x.end,[v,...x.tokens],kind);
   }
   return out;
  }
  for(const subj of subjects){
   for(const neg of [null,...at(subj.end,'negation')]){
    const vi=subj.end+(neg?1:0);
    for(const f of at(vi,'verb')){
     if(f.mood!=='indicative')continue;
     const s=slot(f.person,f.number);
     if(subj.subject_slot&&subj.subject_slot!==s)continue;
     if(f.usage==='existential'&&(subj.tokens.length||context.subject_slot||context.gender))continue;
     let gender=subj.gender??context.gender??null;
     if(!matchGender(subj.gender,context.gender))continue;
     if(context.subject_slot&&context.subject_slot!==s||context.verb_lemma_id&&context.verb_lemma_id!==f.lemma_id||context.tense&&context.tense!==f.tense)continue;
     for(const c of tail(f,{...subj,gender},vi+1)){
      for(const adjunct of [null,...at(c.end,'adverb').filter(a=>!place.has(a.lemma))]){
       if(c.end+(adjunct?1:0)!==words.length||(subj.prefix&&adjunct))continue;
       const tokens=[...(subj.prefix?[subj.prefix]:[]),...subj.tokens,...(neg?[neg]:[]),f,...c.tokens,...(adjunct?[adjunct]:[])];
       const lemma_ids=unique(tokens.map(t=>t.lemma_id)),stageMap=maps[view];
       const outside=lemma_ids.filter(id=>!stageMap.has(id)||stageMap.get(id)>ceiling).map(id=>({lemma_id:id,required_stage:stageMap.get(id)??null}));
       analyses.push({frame:c.frame,subject:f.usage==='existential'?{kind:'impersonal'}:{kind:subj.tokens.length?'explicit':'implicit',slot:s,gender:gender??c.gender??null},negative:!!neg,verb_form_id:f.form_id,tokens,lemma_ids,distinct_lemmas:lemma_ids.length,outside});
      }
     }
    }
   }
  }
  // Invariant adjectives may yield duplicate analyses for unknown subject gender; preserve distinct gender readings, collapse exact duplicates.
  const all=[...new Map(analyses.map(a=>[JSON.stringify(a),a])).values()];
  const ok=all.filter(a=>!a.outside.length);
  const status=ok.length===1?'accepted':ok.length>1?'ambiguous':all.length?'outside-vocabulary':'rejected';
  return {...base,status,reason:status==='rejected'?'no compatible analysis in bounded grammar':null,tokens:diagnostics,analyses:ok.length?ok:all,excluded_analyses:ok.length?all.length-ok.length:0,outside_analyses:ok.length?all.filter(a=>a.outside.length):[]};
 }
 // Construction uses an existing finite indicative form ID and then the same parser.
 // No surface guessing or automatic repair is permitted.
 function construct({verb_form_id,subject='',complement='',negative=false}={},options={}){
  if(typeof subject!=='string'||typeof complement!=='string'||typeof negative!=='boolean'||subject.length+complement.length>220)throw Error('invalid construction');
  const f=registry.flatMap(forms).find(f=>f.form_id===verb_form_id);
  if(!f||f.mood!=='indicative')throw Error('unsupported finite form ID');
  const text=[subject.trim(),negative?'no':'',f.surface,complement.trim()].filter(Boolean).join(' ');
  const result=analyze(text,options);
  const selected=result.analyses.filter(a=>a.verb_form_id===verb_form_id);
  // A homographic verb cannot make an incompatible requested form pass.
  return {text,result,requested_form_matches:selected.length,accepted:(result.status==='accepted'||result.status==='ambiguous')&&selected.length>0};
 }
 return Object.freeze({analyze,construct});
}
