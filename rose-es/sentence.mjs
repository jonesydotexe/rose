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
const dativeVerbs=new Set(['dar','decir','hacer','poner','llevar','comprar','preguntar']);
const reflexiveVerbs=new Set(['ver','poner','llevar','hacer','comprar','dar']);
const barePronominal=new Set(['ir','venir']);
const cliticReadings=['direct','dative','reflexive','pronominal'];
const locationVerbs=new Set(['ir','venir','salir','vivir','trabajar','estar']);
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
 // Corpus-backed personal-pronoun lemma mapping; os is a curated es-ES variant.
 for(const [lemma,variants] of [
  ['yo',[['me','1sg'],['nos','1pl']]],['tú',[['te','2sg'],['os','2pl']]]
 ])for(const [surface,recipient_slot] of variants)add(lemma,surface,'clitic',{recipient_slot,case_options:['direct','dative','reflexive']});
 for(const [surface,gender,number] of [['lo','m','sg'],['la','f','sg'],['los','m','pl'],['las','f','pl']])
  add('él',surface,'clitic',{gender,number,case_options:['direct']});
 for(const [surface,number] of [['le','sg'],['les','pl']])add('él',surface,'clitic',{number,case_options:['dative']});
 add('él','se','clitic',{case_options:['reflexive','pronominal','dative-substitute']});
 for(const [lemma,kind] of [['qué','object'],['quién','person'],['dónde','location'],['cuándo','time'],['cómo','manner'],['cuál','choice']])add(lemma,lemma,'interrogative',{question_role:kind});
 add('quién','quiénes','interrogative',{question_role:'person',number:'pl'});
 add('cuál','cuáles','interrogative',{question_role:'choice',number:'pl'});
 add('por','por','question-preposition');
 for(const root of registry)for(const f of forms(root))add(root.lemma,f.surface,'verb',f);
 // Selected single enclitics on an existing infinitive; no gerund accent synthesis.
 const infs=[...index.values()].flat().filter(t=>t.role==='verb'&&t.verb_form==='infinitive');
 const cliticSurfaces=[...index.values()].flat().filter(t=>t.role==='clitic');
 for(const v of infs)for(const c of cliticSurfaces){
  const fused=v.surface+c.surface;
  add(v.lemma,fused,'attached',{verb:v,clitic:c});
 }
 function analyze(text,{view='conversation',ceiling=512,context={},clause_mood='indicative',complement_gap=null}={}){
  if(!['indicative','subjunctive'].includes(clause_mood)||![null,'que','si'].includes(complement_gap))throw Error('invalid clause mode');
  if(!Object.hasOwn(maps,view)||!STAGES.includes(ceiling))throw Error('invalid view or ceiling');
  if(!context||typeof context!=='object'||Array.isArray(context)||Object.keys(context).some(k=>!['subject_slot','gender','verb_lemma_id','tense','clitic_reading','subject_lemma_id','word_order'].includes(k))||
   (context.subject_lemma_id!=null&&!ids.has(context.subject_lemma_id))||(context.word_order!=null&&!['SVO','SOV','VSO','VOS','OVS','OSV','SV','VS','VO','OV','V'].includes(context.word_order))||
   (context.clitic_reading!=null&&!cliticReadings.includes(context.clitic_reading))||
   (context.subject_slot!=null&&!slots.includes(context.subject_slot))||(context.gender!=null&&!['m','f'].includes(context.gender))||
   (context.verb_lemma_id!=null&&!ids.has(context.verb_lemma_id))||
   (context.tense!=null&&!['present','preterite','imperfect','future','conditional'].includes(context.tense)))throw Error('invalid context');
  if(typeof text!=='string')throw Error('text required');
  const base={schema:'rose-es/sentence/1',view,ceiling,analyses:[]};
  if(text.length>240)return {...base,status:'unsupported',reason:'input too long'};
  const normalized=normalize(text.trim());
  const question=normalized.startsWith('¿')&&normalized.endsWith('?');
  if(question&&(complement_gap||clause_mood!=='indicative'))return {...base,status:'unsupported',reason:'embedded clause mode requires declarative input'};
  const clean=question?normalized.slice(1,-1).trim():normalized.replace(/\.$/,'');
  if(!/^[a-záéíóúüñ]+(?:\s+[a-záéíóúüñ]+)*$/u.test(clean))return {...base,status:'unsupported',reason:'plain clause or paired question marks required'};
  const words=clean.split(/\s+/);
  if(words.length>12)return {...base,status:'unsupported',reason:'maximum 12 tokens'};
  const candidates=words.map(w=>index.get(w)||[]);
  const diagnostics=words.map((surface,i)=>({surface,candidates:unique(candidates[i].flatMap(x=>x.role==='attached'?[x.lemma_id,x.clitic.lemma_id]:[x.lemma_id])),known_lemma_id:roots.get(surface)?.id??null}));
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
  const blank=i=>({end:i,tokens:[],gender:null,subject_slot:null});
  const whs=question?[null,...at(0,'interrogative').map(t=>({kind:t.question_role,tokens:[t],end:1})),
   ...at(0,'question-preposition').flatMap(p=>at(1,'interrogative').filter(t=>t.lemma==='qué').map(t=>({kind:'reason',tokens:[p,t],end:2}))),
   ...at(0,'preposition').filter(p=>p.lemma==='a').flatMap(p=>at(1,'interrogative').filter(t=>t.lemma==='quién').map(t=>({kind:'person-object',tokens:[p,t],end:2})))] : [null];
  const starts=whs.flatMap(wh=>{const i=wh?.end??0;return [{wh,end:i,prefix:null},...(!wh?at(i,'adverb').filter(a=>!place.has(a.lemma)).map(prefix=>({wh,end:i+1,prefix})):[])];});
  const definiteTopic=i=>np(i,'object').filter(x=>x.tokens[0]?.lemma==='el'&&x.tokens[0]?.role==='determiner');
  const subjects=starts.flatMap(start=>{
   const i=start.end, subjectList=[blank(i),...np(i,'subject')];
   const out=subjectList.map(subj=>({...subj,start,topic:null}));
   if(!start.wh){
    // Marked fronted direct objects require a matching resumptive accusative clitic.
    for(const t of definiteTopic(i))for(const subj of [blank(t.end),...np(t.end,'subject')])out.push({...subj,start,topic:t});
    for(const subj of np(i,'subject'))for(const t of definiteTopic(subj.end))out.push({...subj,end:t.end,start,topic:t});
   }
   return out;
  });
  const analyses=[];
  function tail(f,subject,i){
   const out=[];
   const record=(end,tokens,frame,gender=null)=>out.push({end,tokens,frame,gender});
   if(f.usage==='existential'){
    if(subject.tokens.length||complement_gap)return [];
    for(const x of np(i,'object'))record(x.end,x.tokens,'existential');
    return out;
   }
   const lemma=f.lemma;
   if(complement_gap){
    if((complement_gap==='que'&&['decir','saber','ver','querer'].includes(lemma))||(complement_gap==='si'&&['saber','preguntar'].includes(lemma)))record(i,[],'clausal-complement');
    return out;
   }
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
  // A clitic is a token with an independent grammatical function, not a verb form.
  function clusters(i){
   const out=[{end:i,tokens:[]}];
   for(const a of at(i,'clitic')){
    out.push({end:i+1,tokens:[a]});
    for(const b of at(i+1,'clitic'))out.push({end:i+2,tokens:[a,b]});
   }
   return out;
  }
  function cliticOptions(f,cl,s){
   const lemma=f.lemma, ts=cl.tokens;
   if(!ts.length)return [{tokens:[],direct:false,pronominal:false}];
   if(f.usage==='existential')return [];
   const match=t=>t.surface==='se'?s.startsWith('3'):t.recipient_slot===s;
   if(ts.length===2){
    const [a,b]=ts;
    if(!b.case_options.includes('direct')||b.lemma!=='él'||!['lo','la','los','las'].includes(b.surface)||!dativeVerbs.has(lemma))return [];
    const opts=[];
    if(a.surface==='se'||(a.recipient_slot&&!match(a)))opts.push('dative');
    if(match(a)&&reflexiveVerbs.has(lemma))opts.push('reflexive');
    return opts.map(reading=>({tokens:[{...a,clitic_reading:reading,clitic_case:'dative',...(a.surface==='se'&&reading==='dative'?{recipient_number:null}: {})},{...b,clitic_reading:'direct',clitic_case:'accusative'}],direct:true,pronominal:false}));
   }
   const [a]=ts,opts=[];
   if(a.case_options.includes('direct')&&transitive.has(lemma)&&(!a.recipient_slot||!match(a)))opts.push('direct');
   if(a.case_options.includes('dative')&&dativeVerbs.has(lemma)&&(!a.recipient_slot||!match(a)))opts.push('dative');
   if(match(a)&&reflexiveVerbs.has(lemma))opts.push('reflexive');
   if(match(a)&&barePronominal.has(lemma))opts.push('pronominal');
   const result=opts.map(reading=>({tokens:[{...a,clitic_reading:reading,clitic_case:reading==='dative'?'dative':reading==='pronominal'?null:'accusative'}],direct:reading==='direct'||reading==='reflexive',pronominal:reading==='pronominal'}));
   if(match(a)&&dativeVerbs.has(lemma))result.push({tokens:[{...a,clitic_reading:'reflexive',clitic_case:'dative'}],direct:false,pronominal:false});
   return result;
  }
  function cliticTail(f,subject,i,cl,s,wh,topic){
   const out=[];
   const record=(end,tokens,frame,gender=null)=>out.push({end,tokens,frame,gender,clitics:[]});
   if(complement_gap)return !cl.tokens.length&&!wh&&!topic?tail(f,subject,i).map(c=>({...c,clitics:[]})):[];
   if(!cl.tokens.length){
    if(modal.has(f.lemma))for(const a of at(i,'attached')){
     const v={...a.verb,token_index:i,segment_index:0,orthographic_surface:a.surface};
     const c={...a.clitic,token_index:i,segment_index:1,orthographic_surface:a.surface};
     for(const reading of cliticOptions(v,{tokens:[c]},s)){
      if(context.clitic_reading&&!reading.tokens.some(t=>t.clitic_reading===context.clitic_reading))continue;
      const direct=reading.tokens.find(t=>t.clitic_reading==='direct');
      if(topic&&(!direct||direct.gender!==topic.gender||direct.number!==topic.number))continue;
      if(wh&&!['time','manner','reason'].includes(wh.kind))continue;
      const push=(end,tokens,frame)=>out.push({end,tokens:[v,...tokens],frame:'modal-enclitic:'+frame,gender:null,clitics:reading.tokens});
      if(reading.direct||reading.pronominal)push(i+1,[],reading.pronominal?'pronominal':reading.tokens.some(t=>t.clitic_reading==='reflexive')?'reflexive':'clitic-object');
      else for(const x of np(i+1,'object'))push(x.end,x.tokens,'clitic-dative');
     }
    }
    if(topic)return out;
    if(!wh||['time','manner','reason'].includes(wh.kind))return [...out,...tail(f,subject,i).map(c=>({...c,clitics:[]}))];
    if(f.usage==='existential'&&wh.kind==='object')record(i,[],'question-existential');
    else if(!f.usage){
     if(wh.kind==='object'||wh.kind==='choice'){
      if(transitive.has(f.lemma))record(i,[],'question-object');
      if(f.lemma==='ser'&&(wh.kind!=='choice'||num(s)===(wh.tokens[0].number??'sg')))record(i,[],'question-predicate');
     }
     if(wh.kind==='location'&&locationVerbs.has(f.lemma))record(i,[],'question-location');
     if(wh.kind==='person-object'){
      if(['ver','querer','llevar'].includes(f.lemma))record(i,[],'question-object-person');
      if(dativeVerbs.has(f.lemma))for(const x of np(i,'object'))record(x.end,x.tokens,'question-person-dative');
     }
     if(wh.kind==='person'){
      if(f.lemma==='ser'&&num(s)===(wh.tokens[0].number??'sg'))record(i,[],'question-predicate');
      // quién/ quiénes as interrogative subject, not an inferred object.
      if(!subject.tokens.length&&s===(wh.tokens[0].number==='pl'?'3pl':'3sg'))
       for(const c of tail(f,subject,i))if(c.frame!=='elliptical-copula')record(c.end,c.tokens,'question-subject:'+c.frame,c.gender);
     }
    }
    return out;
   }
   // Clitic climbing onto a modal/estar is restricted to one following nonfinite verb.
   // No clitic attaches to a participle. Preserve the existing main/embedded form IDs.
   const v=at(i,'verb').filter(t=>(modal.has(f.lemma)&&t.verb_form==='infinitive')||(f.lemma==='estar'&&t.verb_form==='gerund')||(f.lemma==='haber'&&t.verb_form==='participle'));
   const targets=[{verb:f,end:i,lead:[],frame:null},...v.map(verb=>({verb,end:i+1,lead:[verb],frame:modal.has(f.lemma)?'modal-infinitive':f.lemma==='haber'?'perfect':'progressive'}))];
   for(const target of targets)for(const reading of cliticOptions(target.verb,cl,s)){
    if(context.clitic_reading&&!reading.tokens.some(t=>t.clitic_reading===context.clitic_reading))continue;
    const direct=reading.tokens.find(t=>t.clitic_reading==='direct');
    if(topic&&(!direct||direct.gender!==topic.gender||direct.number!==topic.number))continue;
    if(wh&&!['time','manner','reason'].includes(wh.kind)&&!(['object','person-object'].includes(wh.kind)&&!reading.direct&&!reading.pronominal))continue;
    const push=(end,tokens,frame)=>out.push({end,tokens:[...target.lead,...tokens],frame:(target.frame?target.frame+':':'')+frame,gender:null,clitics:reading.tokens});
    if(reading.direct||reading.pronominal)push(target.end,[],reading.pronominal?'pronominal':reading.tokens.some(t=>t.clitic_reading==='reflexive')?'reflexive':'clitic-object');
    else if(wh?.kind==='object')push(target.end,[],'question-object-dative');
    else if(wh?.kind==='person-object'){
     const p=reading.tokens[0];if(p?.clitic_reading==='dative'&&p.lemma==='él'&&p.number===(wh.tokens[1].number??'sg'))for(const x of np(target.end,'object'))push(x.end,x.tokens,'question-person-dative');
    }
    else for(const x of np(target.end,'object'))push(x.end,x.tokens,'clitic-dative');
   }
   return out;
  }
  function emit(subj,neg,f,c,adjunct,post=null){
   const pre=subj.start, wh=pre.wh, topic=subj.topic, actual=post??subj;
   const s=slot(f.person,f.number),gender=actual.gender??context.gender??null;
   const explicit=actual.tokens.length>0;
   if(c.frame.startsWith('question-subject:')&&explicit)return;
   const tokens=[...(wh?.tokens??[]),...(pre.prefix?[pre.prefix]:[]),...subj.tokens,...(topic?.tokens??[]),...(neg?[neg]:[]),...c.clitics,f,...c.tokens,...(post?.tokens??[]),...(adjunct?[adjunct]:[])].sort((a,b)=>a.token_index-b.token_index||(a.segment_index??0)-(b.segment_index??0));
   // An attached infinitive is two grammatical segments of one orthographic token.
   for(let i=0;i<words.length;i++){
    const group=tokens.filter(t=>t.token_index===i);
    if(group.length===1){if(group[0].surface!==words[i]||group[0].segment_index!=null)return;}
    else if(group.length===2){if(group[0].segment_index!==0||group[1].segment_index!==1||group[0].surface+group[1].surface!==words[i]||group.some(t=>t.orthographic_surface!==words[i]))return;}
    else return;
   }
   if(tokens.some(t=>t.token_index<0||t.token_index>=words.length))return;
   if(context.clitic_reading&&!c.clitics.some(t=>t.clitic_reading===context.clitic_reading))return;
   const lemma_ids=unique(tokens.map(t=>t.lemma_id)),stageMap=maps[view];
   const outside=lemma_ids.filter(id=>!stageMap.has(id)||stageMap.get(id)>ceiling).map(id=>({lemma_id:id,required_stage:stageMap.get(id)??null}));
   const subjectTokens=c.frame.startsWith('question-subject:')?wh.tokens:actual.tokens;
   const objectTokens=topic?.tokens??(c.frame.startsWith('question-object')?wh.tokens:c.frame==='transitive'||c.frame==='clitic-dative'?c.tokens:[]);
   const subject_lemma_id=subjectTokens.find(t=>['noun','pronoun','interrogative'].includes(t.role))?.lemma_id??null;
   if(context.subject_lemma_id&&context.subject_lemma_id!==subject_lemma_id)return;
   const order=[...(subjectTokens.length?[['S',subjectTokens[0].token_index]]:[]),['V',f.token_index],...(objectTokens.length?[['O',objectTokens[0].token_index]]:[])].sort((a,b)=>a[1]-b[1]).map(x=>x[0]).join('');
   if(context.word_order&&context.word_order!==order)return;
   analyses.push({frame:c.frame,subject_lemma_id,subject_token_indices:unique(subjectTokens.map(t=>t.token_index)),object_lemma_id:objectTokens.find(t=>t.role==='noun'||t.role==='interrogative')?.lemma_id??null,object_token_indices:unique(objectTokens.map(t=>t.token_index)),clause_type:question?'interrogative':'declarative',question_role:wh?.kind??(question?'polar':null),word_order:order,subject:f.usage==='existential'?{kind:'impersonal'}:{kind:c.frame.startsWith('question-subject:')?'interrogative':explicit?'explicit':'implicit',slot:s,gender:gender??c.gender??null},negative:!!neg,verb_form_id:f.form_id,tokens,lemma_ids,distinct_lemmas:lemma_ids.length,outside});
  }
  for(const subj of subjects){
   for(const neg of [null,...at(subj.end,'negation')]){
    for(const cl of clusters(subj.end+(neg?1:0)))for(const f of at(cl.end,'verb')){
     if(f.mood!==clause_mood)continue;
     const s=slot(f.person,f.number),wh=subj.start.wh;
     const agrees=a=>(!a.subject_slot||a.subject_slot===s)&&matchGender(a.gender,context.gender)&&(!context.subject_slot||context.subject_slot===s)&&(!context.verb_lemma_id||context.verb_lemma_id===f.lemma_id)&&(!context.tense||context.tense===f.tense)&&!(f.usage==='existential'&&(a.tokens.length||context.subject_slot||context.gender));
     if(!agrees(subj))continue;
     const finish=(c,post=null)=>{
      const end=post&&post.end>c.end?post.end:c.end;
      for(const adjunct of [null,...at(end,'adverb').filter(a=>!place.has(a.lemma))]){
       if(end+(adjunct?1:0)!==words.length||(subj.start.prefix&&adjunct))continue;
       emit(subj,neg,f,c,adjunct,post);
      }
     };
     const withGender=a=>({...a,gender:a.gender??context.gender??null});
     for(const c of cliticTail(f,withGender(subj),cl.end+1,cl,s,wh,subj.topic)){
      finish(c);
      if(!subj.tokens.length&&!f.usage&&!c.frame.startsWith('copula')&&!c.frame.startsWith('elliptical')&&!c.frame.startsWith('question-subject:'))
       for(const post of np(c.end,'subject'))if(agrees(post))finish(c,post);
     }
     // VSO / VS: subject intervenes after finite verb, before its complement.
     if(!subj.tokens.length&&!f.usage&&!['ser','estar'].includes(f.lemma))
      for(const post of np(cl.end+1,'subject'))if(agrees(post))for(const c of cliticTail(f,withGender(post),post.end,cl,s,wh,subj.topic))finish(c,post);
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
 function construct({verb_form_id,subject='',complement='',negative=false,clitics=[],question=false}={},options={}){
  if(typeof subject!=='string'||typeof complement!=='string'||typeof negative!=='boolean'||typeof question!=='boolean'||!Array.isArray(clitics)||clitics.length>2||clitics.some(c=>typeof c!=='string'||!['me','te','nos','os','se','lo','la','los','las','le','les'].includes(c))||subject.length+complement.length>220)throw Error('invalid construction');
  const f=registry.flatMap(forms).find(f=>f.form_id===verb_form_id);
  if(!f||f.mood!=='indicative')throw Error('unsupported finite form ID');
  const body=[subject.trim(),negative?'no':'',...clitics,f.surface,complement.trim()].filter(Boolean).join(' ');
  const text=question?'¿'+body+'?':body;
  const result=analyze(text,options);
  const selected=result.analyses.filter(a=>a.verb_form_id===verb_form_id);
  // A homographic verb cannot make an incompatible requested form pass.
  return {text,result,requested_form_matches:selected.length,accepted:(result.status==='accepted'||result.status==='ambiguous')&&selected.length>0};
 }
 return Object.freeze({analyze,construct});
}
