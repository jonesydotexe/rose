// SPDX-License-Identifier: GPL-3.0-only
// Evidence is observed syntax, not verified lexical meaning. All editorial labels are defeasible.
const fields=['tokens','obj','iobj','nsubj','csubj','obl','ccomp','xcomp','aux'];
const sources={ancora:'e9ddfb7156f98e178eb7034cce3811d3acf08f76',coser:'142567692fa5254a988164056c5139172c16c1b5'};
const words=s=>s.split(' ');
const groups={
 human:words('niño amigo médico trabajador hombre mujer persona padre madre hermano hijo nieto tío marido madrina maestro novio señor ciudadano juez conductor jugador presidente ministro secretario diputado delegado víctima cliente analista'),
 animal:words('animal caballo burro cerdo oveja perro vaca toro ternero mulo bestia'),
 inanimate:words('casa libro día dinero comida carne pan escuela ciudad mano vino agua aceite mesa puerta piedra madera clavo botella vaso carretera coche avión camión tractor calle papel leche queso harina chocolate cebolla maíz trigo sal café balón'),
};
const edible=new Set(words('comida carne pan leche queso harina chocolate cebolla maíz trigo sal'));
const nonfood=new Set(words('casa libro día dinero escuela ciudad mano mesa puerta piedra madera clavo botella vaso carretera coche avión camión tractor calle papel balón'));
const prop=(value,source='editorial:es-006')=>({value,status:value===null?'unknown':'provisional',source:value===null?null:source});
// Roles are default literal readings, not universal frames; null = not modelled.
const profiles={
 comprar:['agent','theme','recipient','animate'],trabajar:['agent',null,null,'animate'],comer:['agent','patient',null,'animate','food'],
 hablar:['agent',null,null,'animate'],decir:['agent','content','recipient','animate'],preguntar:['agent','content','recipient','animate'],
 dar:['agent','theme','recipient','animate'],querer:['experiencer','theme',null,'animate'],saber:['experiencer','content',null,'animate'],
 ver:['experiencer','theme',null,'animate'],hacer:['agent','patient','recipient','animate'],ir:['theme',null,null,'animate'],
 venir:['theme',null,null,'animate'],salir:['theme',null,null,'animate'],vivir:['experiencer',null,null,'animate'],
 poner:['agent','theme','recipient','animate'],llevar:['agent','theme','recipient','animate'],tener:['possessor','theme'],
 gustar:['stimulus',null,'experiencer'],ser:['theme',null],estar:['theme',null],haber:[null,null],poder:[null,null],deber:[null,null]
};
export function parseObservations(text,roots){
 const [head,...lines]=text.trimEnd().split('\n');
 if(head!==['id','corpus',...fields].join('\t'))throw Error('invalid semantic evidence header');
 const ids=new Set(roots.map(r=>r.id)),out=new Map();
 for(const line of lines){
  const [id,corpus,...raw]=line.split('\t');
  if(!ids.has(id)||!Object.hasOwn(sources,corpus)||raw.length!==fields.length||raw.some(x=>! /^(0|[1-9]\d*)$/.test(x)||!Number.isSafeInteger(Number(x))))throw Error('invalid semantic observation');
  const n=raw.map(Number),key=id+':'+corpus;
  if(out.has(key)||n.slice(1,8).some(x=>x>n[0])||n[0]+n[8]===0)throw Error('inconsistent semantic observation');
  out.set(key,{status:'verified-observation',corpus,source_blob:sources[corpus],...Object.fromEntries(fields.map((f,i)=>[f,n[i]]))});
 }
 return out;
}
export function createSemanticRegistry({baseline,extensions,conversation},evidenceText=null){
 const roots=[...baseline,...extensions],ids=new Set(roots.map(r=>r.id));
 if(roots.length!==775||ids.size!==775||new Set(roots.map(r=>r.lemma)).size!==775||baseline.length!==512||conversation.length!==512||new Set(conversation.map(r=>r.id)).size!==512||conversation.some(r=>!ids.has(r.id)))throw Error('invalid semantic snapshot');
 const observations=evidenceText===null?new Map():parseObservations(evidenceText,roots);
 const byConversation=new Map(conversation.map(r=>[r.id,r.conversation_stage]));
 const records=roots.map(r=>{
  const group=Object.keys(groups).find(g=>groups[g].includes(r.lemma))??null,
   profile=Object.hasOwn(profiles,r.lemma)?profiles[r.lemma]:[];
  const observed=Object.keys(sources).map(c=>observations.get(r.id+':'+c)).filter(Boolean);
  const verbTokens=observed.reduce((s,o)=>s+o.tokens,0),objectTokens=observed.reduce((s,o)=>s+o.obj,0);
  return {lemma_id:r.id,lemma:r.lemma,stages:{news:r.stage??null,conversation:byConversation.get(r.id)??null},
   animacy:prop(group===null?null:group==='inanimate'?'inanimate':'animate'),
   entity_class:prop(group),agency:prop(group===null?null:group==='inanimate'?'normally-nonagentive':'potential-agent'),
   food:prop(edible.has(r.lemma)?'food':nonfood.has(r.lemma)||group==='human'?'normally-nonfood':null),
   transitivity:{status:verbTokens?'verified-observation':'unknown',lexical_verb_tokens:verbTokens,with_direct_object:objectTokens,without_direct_object:verbTokens-objectTokens,observations:observed},
   roles:{subject:prop(profile[0]??null),object:prop(profile[1]??null),indirect_object:prop(profile[2]??null)},
   selection:{subject:prop(profile[3]??null),object:prop(profile[4]??null)}};
 });
 const byId=new Map(records.map(r=>[r.lemma_id,r]));
 // Do not infer unknown referents from clitics or implicit subjects, or use corpus counts as hard rules.
 function assess(a,verbId,label){
  const verb=byId.get(verbId),subj=byId.get(a.subject_lemma_id),obj=byId.get(a.object_lemma_id),findings=[];
  const add=(code,role,id)=>findings.push({code,clause:label,role,lemma_id:id,verb_lemma_id:verbId,provisional:true,source:'editorial:es-006'});
  if(verb?.selection.subject.value==='animate'&&subj?.animacy.value==='inanimate')add('inanimate-agent','subject',subj.lemma_id);
  if(verb?.selection.object.value==='food'&&obj?.food.value==='normally-nonfood')add('nonfood-object','object',obj.lemma_id);
  return findings;
 }
 return {schema:'rose-es/semantics/1',records,byId,assess};
}
