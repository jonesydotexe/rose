// SPDX-License-Identifier: GPL-3.0-only
import {createClauseEngine} from './clauses.mjs';
import {createSemanticRegistry} from './semantics.mjs';
import {forms} from './morphology.mjs';
import {STAGES} from './stages.mjs';

const MAX_SENTENCES=6,MAX_PATHS=256,HORIZON=3;
const deictic={'1sg':'speaker','1pl':'speaker-group','2sg':'addressee','2pl':'addressee-group'};
const participant=(name,slot)=>({referent_id:'participant:'+name,lemma_id:null,number:slot.slice(1),gender:null,slot,kind:'participant'});
const agree=(r,number,gender)=> (!number||!r.number||number===r.number)&&(!gender||!r.gender||gender===r.gender);
const match=(r,slot,gender)=>r.slot===slot&&agree(r,slot.slice(1),gender);
const empty=()=>({score:0,steps:[],refs:new Map()});
export function createDiscourseKernel(snapshot){
 const clause=createClauseEngine(snapshot),semantic=createSemanticRegistry(snapshot);
 const formMap=new Map([...snapshot.baseline,...snapshot.extensions].flatMap(forms).map(f=>[f.form_id,f]));
 const mention=(t,i)=>({referent_id:'mention:'+i+':'+t.token_index,lemma_id:t.lemma_id,number:t.number,gender:t.gender??null,slot:'3'+t.number,kind:'nominal',origin:{sentence_index:i,token_index:t.token_index}});
 const refLink=(role,kind,t,r,score=0,evidence=[])=>({role,kind,token_index:t?.token_index??null,segment_index:t?.segment_index??null,surface_lemma_id:t?.lemma_id??null,referent_id:r?.referent_id??null,antecedent_lemma_id:r?.lemma_id??null,score,evidence});
 function choices(refs,i,role,kind,t,filter,excluded,verbId,localStart=null){
  const out=[{r:null,link:refLink(role,kind,t,null,0,['external-or-unresolved'])}];
  for(const r of refs.values()){
   const age=i-r.last_sentence;
   if(age<(localStart===null?1:0)||age>HORIZON||r.referent_id===excluded||!filter(r))continue;
   if(age===0&&r.origin?.sentence_index===i&&r.origin.token_index>=localStart)continue;
   const evidence=['agreement-compatible','recency:'+age];let score=4-age;
   if((kind==='implicit-subject'&&r.last_role==='subject')||((role==='object'||role==='indirect_object')&&r.last_role===role)){
    score+=kind==='implicit-subject'?3:2;evidence.push('role-continuity');
   }
   // Use only documented literal selection preferences, never exclusion.
   if(verbId&&r.lemma_id&&(role==='subject'||role==='object')){
    const a=role==='subject'?{subject_lemma_id:r.lemma_id}:{object_lemma_id:r.lemma_id};
    const findings=semantic.assess(a,verbId,'matrix');
    if(findings.length){score-=4*findings.length;evidence.push(...findings.map(f=>'provisional:'+f.code));}
   }
   out.push({r,link:refLink(role,kind,t,r,score,evidence)});
  }
  return out;
 }
 function anchored(refs,i,role,kind,t,name,slot){
  const r=participant(name,slot),previous=refs.get(r.referent_id),age=i-(previous?.last_sentence??-100);
  const continuity=kind==='implicit-subject'&&age>=1&&age<=HORIZON&&previous.last_role==='subject';
  return {r,link:refLink(role,kind,t,r,continuity?7-age:0,['speech-participant',...(continuity?['role-continuity','recency:'+age]:[])])};
 }
 function step(path,analysis,i,index,policy,dialogue=null){
  const c=analysis.clauses[dialogue?.clauseIndex??0],tokens=analysis.tokens.filter(t=>t.clause===c.label),prior=path.refs;
  const start=dialogue?Math.min(...tokens.map(t=>t.token_index)):null;
  const penalty=dialogue?analysis.semantic_findings.filter(f=>f.clause===c.label).length:analysis.semantic_penalty;
  const participants=dialogue?{'1sg':dialogue.speaker,'2sg':dialogue.addressee,'1pl':'group:'+dialogue.speaker,'2pl':'group:'+dialogue.addressee}:deictic;
  const address=dialogue?dialogue.addressee:'formal-addressee',addressGroup=dialogue?'group:'+dialogue.addressee:'formal-addressee-group';
  const virtual=role=>{
   const indices=analysis.relative_gap?.antecedent_token_indices??[];
   const t=analysis.tokens.find(t=>indices.includes(t.token_index)&&t.role==='noun');
   const r=t?prior.get(mention(t,i).referent_id):null;
   return {r,link:refLink(role,'relative-gap',analysis.connectives.find(t=>t.role==='relative-pronoun'),r,0,[r?'local-relative-antecedent':'unresolved-relative-antecedent'])};
  };
  const head=(indices,roles)=>tokens.find(t=>indices.includes(t.token_index)&&roles.includes(t.role));
  const sub=head(c.subject_token_indices,['noun','pronoun','interrogative']),obj=head(c.object_token_indices,['noun']);
  const form=formMap.get(c.verb_form_id),verbId=policy==='rank'&&!/modal|perfect|progressive/.test(c.frame)?form?.lemma_id:null;
  let subjects=[];
  const direct=(role,kind,t,r,evidence)=>({r,link:refLink(role,kind,t,r,0,[evidence])});
  if(c.clause_type==='interrogative'&&!dialogue){
   // Questions do not assert a new discourse referent in this bounded model.
   return [{...path,score:path.score-2*analysis.semantic_penalty,steps:[...path.steps,{sentence_index:i,analysis_index:index,links:[],deferred:['interrogative'],score_delta:-2*analysis.semantic_penalty}]}];
  }
  if(c.subject.kind==='impersonal'||(dialogue&&c.subject.kind==='interrogative'))subjects=[{r:null,link:null}];
  else if(dialogue&&c.virtual_subject)subjects=[virtual('subject')];
  else if(sub?.role==='noun')subjects=[direct('subject','nominal',sub,mention(sub,i),'overt-mention')];
  else if(sub?.role==='pronoun'&&['usted','ustedes'].includes(sub.surface))subjects=[anchored(prior,i,'subject','deictic',sub,sub.surface==='usted'?address:addressGroup,c.subject.slot)];
  else if(participants[c.subject.slot])subjects=[anchored(prior,i,'subject',sub?'deictic':'implicit-subject',sub,participants[c.subject.slot],c.subject.slot)];
  else if(sub?.role==='pronoun'&&sub.lemma!=='él')subjects=[direct('subject','indefinite',sub,null,'unmodelled-indefinite-reference')];
  else subjects=choices(prior,i,'subject',sub?'subject-pronoun':'implicit-subject',sub,r=>match(r,c.subject.slot,c.subject.gender)&&(!sub||r.kind!=='participant')&&(!dialogue||r.kind!=='participant'||(dialogue.address==='formal'&&r.referent_id==='participant:'+(c.subject.slot==='3pl'?addressGroup:address))),null,verbId,start);
  if(dialogue?.address==='formal'&&c.subject.kind==='implicit'&&c.subject.slot?.startsWith('3')){
   const formal=anchored(prior,i,'subject','implicit-formal-address',null,c.subject.slot==='3pl'?addressGroup:address,c.subject.slot);
   if(!subjects.some(x=>x.r?.referent_id===formal.r.referent_id))subjects.push(formal);
  }
  // Only core-identified object NPs are eligible; a copular predicate is not a new object.
  const object=dialogue&&c.virtual_object?virtual('object'):obj?direct('object','nominal',obj,mention(obj,i),'overt-mention'):null;
  const clitics=tokens.filter(t=>t.role==='clitic'),results=[];
  for(const subject of subjects){
   let partial=[{links:[subject.link,object?.link].filter(Boolean),updates:[['subject',subject.r],['object',object?.r]]}];
   for(const t of clitics){
    const role=t.clitic_case==='dative'?'indirect_object':'object';let options;
    if(t.clitic_reading==='pronominal'){
     options=[{r:null,link:refLink(role,'pronominal',t,null,0,['nonreferential'])}];
    }else if(t.clitic_reading==='reflexive'){
     options=[direct(role,'reflexive',t,subject.r,subject.r?'local-subject-binding':'unresolved-local-subject')];
    }else if(t.clitic_reading==='direct'&&object){
     options=[direct(role,'resumptive',t,object.r,'local-object-binding')];
    }else if(t.recipient_slot&&participants[t.recipient_slot]){
     options=[anchored(prior,i,role,'deictic-clitic',t,participants[t.recipient_slot],t.recipient_slot)];
    }else{
     options=choices(prior,i,role,t.clitic_reading==='dative'?'dative-clitic':'direct-clitic',t,r=>r.slot.startsWith('3')&&agree(r,t.number,t.gender)&&(!dialogue||r.kind!=='participant'||(dialogue.address==='formal'&&r.referent_id==='participant:'+(r.number==='pl'?addressGroup:address))),subject.r?.referent_id,verbId,start);
    }
    partial=partial.flatMap(p=>options.map(q=>({links:[...p.links,q.link],updates:[...p.updates,[role,q.r]]})));
    if(partial.length>MAX_PATHS)return null;
   }
   for(const p of partial){
    const refs=new Map(prior);
    // Keep subject salience when a reflexive or resumptive also points at it.
    for(const [role,r] of [...p.updates].reverse())if(r)refs.set(r.referent_id,{...r,last_sentence:i,last_role:role});
    const score_delta=p.links.reduce((s,l)=>s+l.score,0)-2*penalty;
    const deferred=[...(!dialogue?analysis.clauses.slice(1).map(x=>x.label):[]),...(c.frame==='existential'?['existential-pivot']:[]),...(c.frame==='copula-nominal'&&tokens.some(t=>t.role==='pronoun'&&!c.subject_token_indices.includes(t.token_index))?['predicate-pronoun']:[]),...(/modal|perfect|progressive/.test(c.frame)&&!obj?['nonfinite-argument-structure']:[])];
    results.push({score:path.score+score_delta,refs,steps:[...path.steps,{sentence_index:i,analysis_index:index,...(dialogue?{clause:c.label}:{}),links:p.links,deferred,score_delta}]});
    if(results.length>MAX_PATHS)return null;
   }
  }
  return results;
 }
 function analyze(sentences,{view='conversation',ceiling=512,policy='rank'}={}){
  if(!['news','conversation'].includes(view)||!STAGES.includes(ceiling)||!['rank','off'].includes(policy))throw Error('invalid discourse options');
  if(!Array.isArray(sentences)||sentences.some(s=>typeof s!=='string'))throw Error('sentences must be an array of strings');
  const base={schema:'rose-es/discourse/1',view,ceiling,policy,sentences:[],paths:[],confidence:null};
  if(!sentences.length||sentences.length>MAX_SENTENCES)return {...base,status:'unsupported',reason:'one to six sentences required'};
  const parsed=sentences.map(text=>clause.analyze(text,{view,ceiling,semantic:policy}));
  const result={...base,sentences:parsed};
  const blocked=parsed.map((p,i)=>({sentence_index:i,status:p.status})).filter(p=>!['accepted','ambiguous'].includes(p.status));
  if(blocked.length)return {...result,status:'blocked',blocked,reason:'discourse requires in-view grammatical analyses for every sentence'};
  // Off mode is a grammar-only control: reference resolution is deliberately disabled.
  if(policy==='off')return {...result,status:'grammar-only',reason:'discourse ranking disabled'};
  let paths=[empty()];
  for(const [i,p] of parsed.entries()){
   const next=[];
   for(const path of paths)for(const [index,a] of p.analyses.entries()){
    const expanded=step(path,a,i,index,policy);
    if(!expanded||next.length+expanded.length>MAX_PATHS)return {...result,status:'unsupported',reason:'discourse path limit reached; no partial verdict'};
    next.push(...expanded);
   }
   paths=next;
  }
  const ranked=paths.map(({refs,...p})=>({...p,referents:[...refs.values()]})).sort((a,b)=>b.score-a.score);
  const best=ranked.filter(p=>p.score===ranked[0].score),margin=ranked.length>1?ranked[0].score-ranked[1].score:null;
  const incomplete=p=>p.steps.some(s=>s.deferred.length||s.links.some(l=>l.referent_id===null&&l.kind!=='pronominal'));
  const status=best.length>1?'ambiguous':incomplete(best[0])?'unresolved':'preferred';
  const label=status==='ambiguous'?'tied':status==='unresolved'?'unresolved':margin===null?'no-competing-path':margin>=3?'strong-preference':'weak-preference';
  return {...result,status,paths:ranked,confidence:{method:'heuristic-score-margin/1',label,best_score:ranked[0].score,margin,best_path_count:best.length,calibrated:false},reason:null};
 }
 return Object.freeze({analyze,step,empty,mention});
}
export function createDiscourseEngine(snapshot){
 const {analyze}=createDiscourseKernel(snapshot);return Object.freeze({analyze});
}
