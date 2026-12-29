// SPDX-License-Identifier: GPL-3.0-only
import {createDiscourseKernel} from './discourse.mjs';
import {createClauseEngine} from './clauses.mjs';
import {forms} from './morphology.mjs';
import {STAGES} from './stages.mjs';

const MAX_TURNS=6,MAX_PATHS=256;
const name=/^[a-z][a-z0-9_-]{0,31}$/;
const slot=f=>f.person+(f.number==='singular'?'sg':'pl');
const uniq=a=>[...new Set(a)];
const normal=x=>x.trim().normalize('NFC').toLowerCase();
const participant=id=>'participant:'+id;
const answered=(q,t)=>q&&q.speaker===t.addressee&&q.addressee===t.speaker;
export function createDialogueEngine(snapshot){
 const kernel=createDiscourseKernel(snapshot),clause=createClauseEngine(snapshot);
 const roots=[...snapshot.baseline,...snapshot.extensions],byLemma=new Map(roots.map(r=>[r.lemma,r]));
 const fs=roots.flatMap(forms),byForm=new Map(fs.map(f=>[f.form_id,f]));
 const stages={news:new Map(snapshot.baseline.map(r=>[r.id,r.stage])),conversation:new Map(snapshot.conversation.map(r=>[r.id,r.conversation_stage]))};
 function question(a,path,i,t){
  const c=a.clauses[0],links=path.steps.filter(s=>s.sentence_index===i&&s.clause==='matrix').flatMap(s=>s.links);
  const f=byForm.get(c.verb_form_id);
  return {turn_index:i,speaker:t.speaker,addressee:t.addressee,role:c.question_role,verb_form_id:f.form_id,verb_lemma_id:f.lemma_id,tense:f.tense,negative:c.negative,actor:links.find(l=>l.role==='subject')?.referent_id??null,subject_slot:c.subject.slot,object_lemma_id:c.object_lemma_id,object_referent:links.find(l=>l.role==='object')?.referent_id??null,frame:c.frame};
 }
 function answerSlot(q,t){
  if(q.actor===participant(t.speaker))return '1sg';
  if(q.actor===participant(t.addressee))return t.address==='formal'?'3sg':'2sg';
  if(q.actor===participant('group:'+t.speaker))return '1pl';
  if(q.actor===participant('group:'+t.addressee))return t.address==='formal'?'3pl':'2pl';
  if(q.actor?.startsWith('mention:'))return q.subject_slot;
  return null;
 }
 function response(q,t,a,path,i){
  if(!answered(q,t))return {kind:'not-addressed',question_turn:q.turn_index};
  const c=a.clauses[0],f=byForm.get(c.verb_form_id),links=path.steps.filter(s=>s.sentence_index===i&&s.clause==='matrix').flatMap(s=>s.links);
  const actor=links.find(l=>l.role==='subject')?.referent_id??null,object=links.find(l=>l.role==='object');
  const compatible=f.lemma_id===q.verb_lemma_id&&f.tense===q.tense;
  // New overt nominal mentions are not automatically coreferential. Lexical object
  // match is only evidence of topic compatibility, not truth or entity equality.
  const subjectFilled=c.subject.kind==='explicit'||actor!==null;
  const sameActor=q.role==='person'?subjectFilled:q.actor!==null&&actor===q.actor;
  const sameObject=q.object_lemma_id?(q.object_lemma_id===c.object_lemma_id||q.object_lemma_id===object?.antecedent_lemma_id):!q.object_referent||q.object_referent===object?.referent_id;
  const polarityCompatible=q.role==='polar'||c.negative===q.negative;
  const hasSlot=q.role==='polar'?sameObject:q.role==='person'?subjectFilled:q.role==='object'||q.role==='choice'||q.role==='person-object'?!!object:q.role==='location'?c.frame==='location':q.role==='time'?a.tokens.some(x=>x.clause==='matrix'&&x.role==='adverb'&&['hoy','ayer','mañana'].includes(x.lemma)):false;
  return {kind:compatible&&sameActor&&hasSlot&&polarityCompatible?'predicate-compatible':'not-established',question_turn:q.turn_index,question_role:q.role,actor_matched:sameActor,verb_matched:compatible,slot_filled:hasSlot,polarity:q.role==='polar'&&compatible&&sameActor&&hasSlot?(c.negative?'negative':'positive'):null};
 }
 function fragment(text,q,t,view,ceiling){
  if(!answered(q,t))return [];
  const clean=normal(text).replace(/\.$/,'');
  if(!/^[a-záéíóúüñ]+(?:\s+[a-záéíóúüñ]+){0,2}$/u.test(clean))return [];
  const words=clean.split(/\s+/);
  if(q.role==='polar'&&['sí','no'].includes(clean)){
   const root=byLemma.get(clean),stage=stages[view].get(root.id);
   const token={lemma_id:root.id,lemma:root.lemma,surface:clean,role:'response-particle',token_index:0};
   return [{kind:'particle',tokens:[token],lemma_ids:[root.id],distinct_lemmas:1,outside:!stage||stage>ceiling?[{lemma_id:root.id,required_stage:stage??null}]:[],clauses:[],response:{kind:q.negative?'polarity-unresolved':'polar-ellipsis',question_turn:q.turn_index,question_role:'polar',particle:clean,polarity:q.negative?null:clean==='sí'?'positive':'negative'}}];
  }
  const subject=q.role==='person',object=['object','choice'].includes(q.role),adjunct=['location','time'].includes(q.role);
  if(q.negative||(!subject&&!object&&!adjunct)||/modal|perfect|progressive|clitic/.test(q.frame))return [];
  const wanted=answerSlot(q,t);
  if(!subject&&!wanted)return [];
  const candidates=[];
  for(const f of fs.filter(f=>f.lemma_id===q.verb_lemma_id&&f.mood==='indicative'&&f.tense===q.tense&&(subject||slot(f)===wanted))){
   const proof=subject?clean+' '+f.surface:f.surface+' '+clean,parsed=clause.analyze(proof,{view,ceiling});
   for(const a of [...parsed.analyses,...parsed.outside_analyses]){
    const c=a.clauses[0];
    if(a.kind!=='single'||c.verb_form_id!==f.form_id||c.negative)continue;
    const offset=subject?0:1,actual=a.tokens.filter(x=>x.token_index>=offset&&x.token_index<offset+words.length);
    if(actual.length!==words.length||actual.some((x,j)=>x.surface!==words[j]||x.role==='verb'||x.role==='clitic'))continue;
    if(subject&&!(c.subject.kind==='explicit'&&c.subject_token_indices.length===words.length&&c.subject_token_indices.every(j=>j<words.length)))continue;
    if(object&&!(c.frame==='transitive'&&c.object_token_indices.length===words.length&&c.object_token_indices.every(j=>j>=1)))continue;
    if(q.role==='location'&&c.frame!=='location')continue;
    if(q.role==='time'&&!(words.length===1&&['hoy','ayer','mañana'].includes(actual[0].lemma)&&actual[0].role==='adverb'))continue;
    const tokens=actual.map(x=>({...x,token_index:x.token_index-offset})),lemma_ids=uniq(tokens.map(x=>x.lemma_id));
    const outside=lemma_ids.filter(id=>!stages[view].has(id)||stages[view].get(id)>ceiling).map(id=>({lemma_id:id,required_stage:stages[view].get(id)??null}));
    const mapIndices=indices=>indices.filter(j=>j>=offset&&j<offset+words.length).map(j=>j-offset);
    candidates.push({...a,kind:'fragment',tokens,lemma_ids,distinct_lemmas:lemma_ids.length,outside,clauses:[{...c,subject_token_indices:mapIndices(c.subject_token_indices),object_token_indices:mapIndices(c.object_token_indices),virtual_verb:true}],response:{kind:'wh-ellipsis',question_turn:q.turn_index,question_role:q.role,virtual_form_id:f.form_id}});
   }
  }
  return [...new Map(candidates.map(x=>[JSON.stringify(x),x])).values()];
 }
 function expand(path,a,i,index,t){
  if(a.kind==='particle')return [{...path,steps:[...path.steps,{sentence_index:i,analysis_index:index,clause:'fragment',links:[],deferred:[],score_delta:0}]}];
  const order=a.clauses.map((c,j)=>j);
  // Relative gaps bind the existing matrix antecedent; initial adjuncts are processed in surface order.
  if(a.kind!=='relative')order.sort((x,y)=>Math.min(...a.tokens.filter(t=>t.clause===a.clauses[x].label).map(t=>t.token_index))-Math.min(...a.tokens.filter(t=>t.clause===a.clauses[y].label).map(t=>t.token_index)));
  let paths=[path];
  for(const j of order){
   const next=[];
   for(const p of paths){
    const v=kernel.step(p,a,i,index,'rank',{...t,clauseIndex:j});
    if(!v||next.length+v.length>MAX_PATHS)return null;
    next.push(...v);
   }
   paths=next;
  }
  return paths;
 }
 function analyze(turns,{view='conversation',ceiling=512}={}){
  if(!Object.hasOwn(stages,view)||!STAGES.includes(ceiling))throw Error('invalid dialogue options');
  if(!Array.isArray(turns)||turns.some(t=>!t||typeof t!=='object'||typeof t.text!=='string'||typeof t.speaker!=='string'||typeof t.addressee!=='string'||!name.test(t.speaker)||!name.test(t.addressee)||t.speaker===t.addressee||!['informal','formal'].includes(t.address??'informal')))throw Error('invalid turns');
  const base={schema:'rose-es/dialogue/1',view,ceiling,turns:[],paths:[],excluded_context_paths:[],confidence:null};
  if(!turns.length||turns.length>MAX_TURNS||new Set(turns.flatMap(t=>[t.speaker,t.addressee])).size!==2)return {...base,status:'unsupported',reason:'one to six turns, exactly two participants required'};
  let paths=[{...kernel.empty(),pending:null,responses:[]}];
  for(const [i,input] of turns.entries()){
   const t={...input,address:input.address??'informal'},grammar=clause.analyze(t.text,{view,ceiling});
   const record={turn_index:i,speaker:t.speaker,addressee:t.addressee,address:t.address,grammar,analyses:[],outside_analyses:[],status:null};
   base.turns.push(record);
   const complete=['accepted','ambiguous'].includes(grammar.status),next=[];
   const add=(rows,a)=>{const key=JSON.stringify(a),at=rows.findIndex(x=>JSON.stringify(x)===key);return at===-1?rows.push(a)-1:at;};
   for(const path of paths){
    const alternatives=complete?grammar.analyses:grammar.status==='outside-vocabulary'?[]:fragment(t.text,path.pending,t,view,ceiling);
    if(!alternatives.length){base.excluded_context_paths.push({turn_index:i,prior_score:path.score,prior_steps:path.steps,reason:'no licensed in-context response'});continue;}
    for(const a of alternatives){
     if(a.outside.length){add(record.outside_analyses,a);base.excluded_context_paths.push({turn_index:i,prior_score:path.score,prior_steps:path.steps,reason:'fragment outside vocabulary',outside:a.outside});continue;}
     const index=add(record.analyses,a),expanded=expand(path,a,i,index,t);
     if(!expanded||next.length+expanded.length>MAX_PATHS)return {...base,status:'unsupported',reason:'dialogue path limit reached; no partial verdict'};
     for(const v of expanded){
      const isQuestion=a.clauses[0]?.clause_type==='interrogative';
      let reply=null;
      if(path.pending){
       if(isQuestion)reply={kind:'new-question',question_turn:path.pending.turn_index};
       else if(a.response)reply=a.response;
       else reply=response(path.pending,t,a,v,i);
      }
      // A reconstructed wh answer still needs the actual dialogue actor to match.
      if(a.kind==='fragment'&&path.pending?.role!=='person'){
       const actor=v.steps.at(-1).links.find(l=>l.role==='subject')?.referent_id??null;
       if(actor!==path.pending.actor)reply={...reply,kind:'actor-unresolved'};
      }
      const bonus=reply&&['predicate-compatible','polar-ellipsis','wh-ellipsis'].includes(reply.kind)?2:0;
      next.push({...v,score:v.score+bonus,pending:isQuestion?question(a,v,i,t):null,responses:[...path.responses,...(reply?[{...reply,turn_index:i,score:bonus}]:[])]});
     }
    }
   }
   record.status=next.length?(record.analyses.length>1?'ambiguous':'accepted'):record.outside_analyses.length||grammar.status==='outside-vocabulary'?'outside-vocabulary':grammar.status;
   if(!next.length)return {...base,status:'blocked',blocked_turn:i,reason:'no in-view grammatical or licensed elliptical reading'};
   paths=next;
  }
  const ranked=paths.map(({refs,...p})=>({...p,referents:[...refs.values()]})).sort((a,b)=>b.score-a.score);
  const best=ranked.filter(p=>p.score===ranked[0].score),margin=ranked.length>1?ranked[0].score-ranked[1].score:null;
  const incomplete=p=>p.pending!==null||p.steps.some(s=>s.deferred.length||s.links.some(l=>l.referent_id===null&&l.kind!=='pronominal'))||p.responses.some(r=>!['predicate-compatible','polar-ellipsis','wh-ellipsis'].includes(r.kind));
  const status=best.length>1?'ambiguous':incomplete(best[0])?'unresolved':'preferred';
  return {...base,status,paths:ranked,confidence:{method:'heuristic-score-margin/1',calibrated:false,margin,best_score:ranked[0].score,best_path_count:best.length},reason:null};
 }
 return Object.freeze({analyze});
}
// CELS feedback is descriptive; the caller owns learner grading, privacy and scheduling.
export function assessDialogue(result,turnIndex){
 if(result?.schema!=='rose-es/dialogue/1'||!Array.isArray(result.turns)||!Number.isSafeInteger(turnIndex)||turnIndex<0||turnIndex>=result.turns.length)throw Error('invalid assessment request');
 const t=result.turns[turnIndex];
 if(!result.paths.length)return {schema:'cels/rose-es-dialogue-feedback/1',turn_index:turnIndex,grammar:t.status,standalone_grammar:t.grammar.status,assessment:'unassessed',reason:result.status,alternatives:[],lemma_ids:[]};
 const alternatives=result.paths.map(p=>{
  const steps=p.steps.filter(s=>s.sentence_index===turnIndex),a=t.analyses[steps[0].analysis_index];
  return {analysis_index:steps[0].analysis_index,construction:a.kind,lemma_ids:a.lemma_ids,response:p.responses.find(r=>r.turn_index===turnIndex)?.kind??null,unresolved:steps.some(s=>s.deferred.length||s.links.some(l=>l.referent_id===null&&l.kind!=='pronominal'))};
 });
 return {schema:'cels/rose-es-dialogue-feedback/1',turn_index:turnIndex,grammar:t.status,standalone_grammar:t.grammar.status,assessment:'review-required',reason:'heuristic-context-not-a-grade',alternatives:[...new Map(alternatives.map(a=>[JSON.stringify(a),a])).values()],lemma_ids:uniq(alternatives.flatMap(a=>a.lemma_ids))};
}
