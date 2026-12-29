// SPDX-License-Identifier: GPL-3.0-only
import {createSentenceEngine} from './sentence.mjs';
import {STAGES} from './stages.mjs';
import {forms} from './morphology.mjs';

const coordinators={y:'additive',o:'alternative',pero:'contrast',ni:'negative-additive'};
const adjuncts={porque:'cause',aunque:'concession',cuando:'time',mientras:'simultaneity',si:'condition'};
const human=new Set(['niño','amigo','médico','trabajador','hombre','mujer','persona','padre','madre']);
const inanimate=new Set(['casa','libro','día','dinero','comida','carne','pan','escuela','ciudad','mano','vino']);
const nonfood=new Set(['casa','libro','día','dinero','escuela','ciudad','mano']);
const agentive=new Set(['comprar','trabajar','comer','hablar','decir','preguntar','dar','querer','saber','ver','hacer','ir','venir','salir','vivir','poner','llevar']);
const uniq=a=>[...new Set(a)];
const range=(a,b)=>Array.from({length:b-a},(_,i)=>a+i);
const same=(a,b)=>a.length===b.length&&a.every((x,i)=>x===b[i]);
const all=r=>[...(r.analyses??[]),...(r.outside_analyses??[])];
const MAX_ANALYSES=256;
export function createClauseEngine(snapshot){
 const core=createSentenceEngine(snapshot);
 const registry=[...snapshot.baseline,...snapshot.extensions];
 const byId=new Map(registry.map(r=>[r.id,r])),byLemma=new Map(registry.map(r=>[r.lemma,r]));
 const formMap=new Map(registry.flatMap(forms).map(f=>[f.form_id,f]));
 const views={news:new Map(snapshot.baseline.map(r=>[r.id,r.stage])),conversation:new Map(snapshot.conversation.map(r=>[r.id,r.conversation_stage]))};
 function assess(a,label){
  const findings=[],f=formMap.get(a.verb_form_id),verb=byId.get(f?.lemma_id)?.lemma;
  const subj=byId.get(a.subject_lemma_id)?.lemma,obj=byId.get(a.object_lemma_id)?.lemma;
  const add=(code,role,id)=>findings.push({code,clause:label,role,lemma_id:id,verb_lemma_id:f.lemma_id,provisional:true});
  if(agentive.has(verb)&&inanimate.has(subj))add('inanimate-agent','subject',a.subject_lemma_id);
  if(verb==='comer'&&(nonfood.has(obj)||human.has(obj)))add('nonfood-object','object',a.object_lemma_id);
  return findings;
 }
 function analyze(text,{view='conversation',ceiling=512,semantic='rank',context={},dependent_context={}}={}){
  if(!Object.hasOwn(views,view)||!STAGES.includes(ceiling)||!['off','rank','strict'].includes(semantic))throw Error('invalid complex clause options');
  if(typeof text!=='string')throw Error('text required');
  // Reuse core validation even when the multi-clause input is unsupported.
  core.analyze('',{view,ceiling,context});core.analyze('',{view,ceiling,context:dependent_context});
  const base={schema:'rose-es/clauses/1',view,ceiling,semantic,analyses:[],outside_analyses:[],semantic_excluded:[]};
  if(text.length>360)return {...base,status:'unsupported',reason:'maximum 360 characters'};
  const normalized=text.trim().normalize('NFC').toLowerCase(),question=normalized.startsWith('¿')&&normalized.endsWith('?');
  const plain=question?normalized.slice(1,-1).trim():normalized.replace(/\.$/,'');
  if(!/^[a-záéíóúüñ]+(?:\s*,\s*[a-záéíóúüñ]+|\s+[a-záéíóúüñ]+)*$/u.test(plain))return {...base,status:'unsupported',reason:'bounded clause punctuation required'};
  const chunks=plain.split(','),words=chunks.flatMap(s=>s.trim().split(/\s+/));
  if(words.length>24||chunks.length>2)return {...base,status:'unsupported',reason:'maximum 24 words and one comma'};
  const comma=chunks.length===2?chunks[0].trim().split(/\s+/).length:null;
  const candidates=[];let attempted=false,unsupported=false,truncated=false;
  const map=views[view],cache=new Map();
  function run(indices,opts={},virtual=[]){
   // virtual entries map to real antecedent indices without adding visible tokens.
   const sequence=[...indices],key=JSON.stringify([sequence,opts,virtual]);
   if(cache.has(key))return cache.get(key);
   const r=core.analyze(sequence.map(i=>words[i]).join(' '),{view,ceiling,...opts});
   if(r.status==='unsupported')unsupported=true;
   const out=all(r).map(a=>({raw:a,visible:a.tokens.filter(t=>!virtual.includes(t.token_index)).map(t=>({...t,token_index:sequence[t.token_index]})),
    subject_indices:a.subject_token_indices.map(i=>sequence[i]),object_indices:a.object_token_indices.map(i=>sequence[i]),
    virtual_subject:a.subject_token_indices.some(i=>virtual.includes(i)),virtual_object:a.object_token_indices.some(i=>virtual.includes(i))}));
   cache.set(key,out);return out;
  }
  function connector(lemma,index,role){
   const root=byLemma.get(lemma);if(!root)throw Error('missing connective lemma '+lemma);
   return {lemma_id:root.id,lemma,surface:words[index],role,token_index:index};
  }
  function emit(kind,relation,main,dep=null,links=[],gap=null){
   if(candidates.length>=MAX_ANALYSES){truncated=true;return;}
   const parts=[{label:'matrix',part:main},...(dep?[{label:'dependent',part:dep}]:[])];
   const tokens=[...parts.flatMap(({part,label})=>part.visible.map(t=>({...t,clause:label}))),...links].sort((a,b)=>a.token_index-b.token_index||(a.segment_index??0)-(b.segment_index??0));
   // All real orthographic tokens accounted for exactly once, except established fused segments.
   for(let i=0;i<words.length;i++){
    const g=tokens.filter(t=>t.token_index===i);
    if(g.length===1){if(g[0].surface!==words[i]||g[0].segment_index!=null)return;}
    else if(g.length===2){if(g[0].segment_index!==0||g[1].segment_index!==1||g.map(t=>t.surface).join('')!==words[i])return;}
    else return;
   }
   const lemma_ids=uniq(tokens.map(t=>t.lemma_id));
   const outside=lemma_ids.filter(id=>!map.has(id)||map.get(id)>ceiling).map(id=>({lemma_id:id,required_stage:map.get(id)??null}));
   const findings=semantic==='off'?[]:parts.flatMap(({part,label})=>assess(part.raw,label));
   const clauses=parts.map(({part,label})=>({label,frame:part.raw.frame,word_order:part.raw.word_order,subject:part.raw.subject,subject_lemma_id:part.raw.subject_lemma_id,object_lemma_id:part.raw.object_lemma_id,subject_token_indices:part.subject_indices,object_token_indices:part.object_indices,verb_form_id:part.raw.verb_form_id,negative:part.raw.negative,effective_negative:part.raw.negative||(kind==='coordination'&&relation==='negative-additive'&&label==='dependent'),mood:formMap.get(part.raw.verb_form_id)?.mood,clause_type:part.raw.clause_type,question_role:part.raw.question_role,virtual_subject:part.virtual_subject??false,virtual_object:part.virtual_object??false}));
   candidates.push({kind,relation,clauses,connectives:links,relative_gap:gap,tokens,lemma_ids,distinct_lemmas:lemma_ids.length,outside,semantic_findings:findings,semantic_penalty:findings.length});
  }
  // Single-clause backward-compatible reading, including questions.
  if(comma==null){
   const r=core.analyze(text,{view,ceiling,context});
   if(r.status==='unsupported')unsupported=true;
   for(const a of all(r))emit('single',null,{raw:a,visible:a.tokens,subject_indices:a.subject_token_indices,object_indices:a.object_token_indices});
  }
  if(!question){
   for(let i=1;i<words.length-1;i++){
    const w=words[i];
    if(comma!=null&&comma!==i)continue;
    if(Object.hasOwn(coordinators,w)){
     attempted=true;
     for(const a of run(range(0,i),{context}))for(const b of run(range(i+1,words.length),{context:dependent_context})){
      if(w==='ni'&&(!a.raw.negative||b.raw.negative))continue;
      emit('coordination',coordinators[w],a,b,[connector(w,i,'coordinator')]);
     }
    }
    if(Object.hasOwn(adjuncts,w)){
     attempted=true;
     for(const a of run(range(0,i),{context}))for(const mood of ['indicative',...(['aunque','cuando'].includes(w)?['subjunctive']:[])]){
      for(const b of run(range(i+1,words.length),{context:dependent_context,clause_mood:mood})){
       if(w==='si'&&['future','conditional'].includes(formMap.get(b.raw.verb_form_id)?.tense))continue;
       emit('adjunct',adjuncts[w],a,b,[connector(w,i,'subordinator')]);
      }
     }
    }
    if(comma==null&&['que','si'].includes(w)){
     attempted=true;
     for(const a of run(range(0,i),{context,complement_gap:w})){
      if(a.raw.frame!=='clausal-complement')continue;
      const matrixVerb=byId.get(formMap.get(a.raw.verb_form_id)?.lemma_id)?.lemma;
      const mood=matrixVerb==='querer'?'subjunctive':'indicative';
      for(const b of run(range(i+1,words.length),{context:dependent_context,clause_mood:mood})){
       emit('complement',w==='si'?'embedded-polar':'content',a,b,[connector(w,i,'complementizer')]);
      }
     }
    }
    // Restrictive relative que. Antecedent must be a contiguous overt NP in
    // a matrix subject/object role. Try subject or direct-object gap; retain both.
    const personal=w==='a'&&['quien','quienes'].includes(words[i+1]);
    if(comma==null&&(w==='que'||personal)){
     attempted=true;const relStart=i+(personal?2:1);
     for(let end=relStart+1;end<=words.length;end++){
      const matrixIndices=[...range(0,i),...range(end,words.length)];
      for(const a of run(matrixIndices,{context})){
       for(const [matrixRole,indices] of [['subject',a.subject_indices],['object',a.object_indices]]){
        if(!indices.length||indices.length>3||indices.at(-1)!==i-1||!same(indices,range(indices[0],i)))continue;
        const antecedent=a.visible.filter(t=>indices.includes(t.token_index));
        const noun=antecedent.find(t=>t.role==='noun');
        if(!noun||antecedent[0]?.role!=='determiner')continue;
        if(personal&&(!human.has(noun.lemma)||noun.number!==(words[i+1]==='quienes'?'pl':'sg')))continue;
        const rel=range(relStart,end);
        for(const role of personal?['object']:['subject','object']){
         const sequence=role==='subject'?[...indices,...rel]:[...rel,...indices];
         const virtual=role==='subject'?range(0,indices.length):range(rel.length,sequence.length);
         for(const b of run(sequence,{context:dependent_context},virtual)){
          const actual=role==='subject'?b.subject_indices:b.object_indices;
          if(!same(actual,indices))continue;
          if(personal&&!['ver','querer','llevar'].includes(byId.get(formMap.get(b.raw.verb_form_id)?.lemma_id)?.lemma))continue;
          // No duplicated gap/real constituent or clitic doubling claimed.
          if(b.visible.some(t=>t.role==='clitic')&&role==='object')continue;
          emit('relative','restrictive',a,b,personal?[connector('a',i,'relative-preposition'),connector('quien',i+1,'relative-pronoun')]:[connector('que',i,'relative-pronoun')],{antecedent_lemma_id:noun.lemma_id,antecedent_token_indices:indices,matrix_role:matrixRole,relative_role:role});
         }
        }
       }
      }
     }
    }
   }
   // Initial adjunct requires an explicit comma delimiting the dependent clause.
   if(comma!=null&&comma>1&&comma<words.length&&Object.hasOwn(adjuncts,words[0])){
    attempted=true;const w=words[0];
    for(const a of run(range(comma,words.length),{context}))for(const mood of ['indicative',...(['aunque','cuando'].includes(w)?['subjunctive']:[])]){
     for(const b of run(range(1,comma),{context:dependent_context,clause_mood:mood})){
      if(w==='si'&&['future','conditional'].includes(formMap.get(b.raw.verb_form_id)?.tense))continue;
      emit('adjunct',adjuncts[w],a,b,[connector(w,0,'subordinator')]);
     }
    }
   }
  }
  if(truncated)return {...base,status:'unsupported',reason:'analysis limit reached; no partial verdict'};
  const dedup=[...new Map(candidates.map(a=>[JSON.stringify(a),a])).values()].sort((a,b)=>a.semantic_penalty-b.semantic_penalty);
  const inView=dedup.filter(a=>!a.outside.length),outside=dedup.filter(a=>a.outside.length);
  const eligible=semantic==='strict'?inView.filter(a=>!a.semantic_penalty):inView;
  const excluded=semantic==='strict'?inView.filter(a=>a.semantic_penalty):[];
  const status=eligible.length===1?'accepted':eligible.length>1?'ambiguous':inView.length?'semantic-conflict':dedup.length?'outside-vocabulary':attempted?'rejected':unsupported?'unsupported':'rejected';
  return {...base,status,analyses:eligible.length?eligible:status==='outside-vocabulary'?outside:[],outside_analyses:status==='outside-vocabulary'?[]:outside,semantic_excluded:excluded,reason:status==='rejected'?'no compatible bounded clause analysis':status==='unsupported'?'unmodelled surface or structure':null};
 }
 return Object.freeze({analyze,single:core});
}
