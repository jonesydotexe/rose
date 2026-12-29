// SPDX-License-Identifier: GPL-3.0-only
import {STAGES} from "./stages.mjs";
const POS=new Set(["ADJ","ADP","ADV","AUX","CCONJ","DET","INTJ","NOUN","PRON","SCONJ","VERB"]);
const spelling=x=>typeof x==="string"&&/^[a-záéíóúüñ]+$/u.test(x)&&x===x.normalize("NFC");
const integer=x=>typeof x==="string"&&/^(0|[1-9]\d*)$/.test(x)&&Number.isSafeInteger(Number(x));
const split=(text,expected)=>{
 const [head,...lines]=text.trimEnd().split("\n");
 if(head!==expected)throw Error("invalid header");
 return lines.map(x=>x.split("\t"));
};
export function parseExtensions(text,baseline){
 if(baseline.length!==512||new Set(baseline.map(r=>r.id)).size!==512||new Set(baseline.map(r=>r.lemma)).size!==512)throw Error("invalid baseline");
 const seen=new Set(baseline.map(r=>r.lemma));
 const rows=split(text,"id\tlemma\tupos").map((c,i)=>{
  if(c.length!==3)throw Error("bad extension row");
  const [id,lemma,upos]=c,pos=upos.split("|");
  if(id!=="ES-L"+String(i+513).padStart(4,"0")||!spelling(lemma)||seen.has(lemma)||!pos.every(p=>POS.has(p))||new Set(pos).size!==pos.length)throw Error("bad extension "+id);
  seen.add(lemma);return {id,lemma,pos};
 });
 if(rows.length!==263||rows.some((r,i)=>i&&r.lemma<=rows[i-1].lemma))throw Error("extension allocation changed");
 return rows;
}
export function parseConversation(text,baseline,extensions){
 const all=[...baseline,...extensions],byId=new Map(all.map(r=>[r.id,r]));
 if(all.length!==775||byId.size!==775||new Set(all.map(r=>r.lemma)).size!==775)throw Error("identity collision");
 const seen=new Set(),lines=split(text,"id\tconversation_rank\tstage\tblend_rank\tspoken_count\tspoken_rank\twritten_count\twritten_rank\tscore");
 const rows=lines.map((c,i)=>{
  if(c.length!==9)throw Error("bad evidence row");
  const [id,rank,stage,blend,sc,sr,wc,wr,score]=c,root=byId.get(id);
  if(!root||seen.has(id)||![rank,stage,blend,sc,wc,score].every(integer)||Number(rank)!==i+1||Number(stage)!==STAGES.find(n=>n>=i+1)||Number(blend)<i+1||Number(blend)>5570)throw Error("bad conversation identity or rank");
  if((Number(sc)===0?sr!=="":!integer(sr)||Number(sr)<1||Number(sr)>930)||
     (Number(wc)===0?wr!=="":!integer(wr)||Number(wr)<1||Number(wr)>5195)||
     Number(sc)>6274||Number(wc)>42173||Number(score)!==7*Number(sc)*42173+3*Number(wc)*6274||Number(score)===0)throw Error("invalid evidence counts");
  if(root.rank!=null&&(root.rank!==Number(wr)||root.count!==Number(wc)))throw Error("written identity mismatch");
  seen.add(id);
  return {id,lemma:root.lemma,pos:root.pos,conversation_rank:Number(rank),conversation_stage:Number(stage),blend_rank:Number(blend),spoken_count:Number(sc),spoken_rank:sr===""?null:Number(sr),written_count:Number(wc),written_rank:wr===""?null:Number(wr),score:Number(score)};
 });
 if(rows.length!==512||extensions.some(r=>!seen.has(r.id)))throw Error("incomplete conversation progression");
 if(rows.some((r,i)=>i&&(r.blend_rank<=rows[i-1].blend_rank||r.score>rows[i-1].score||(r.score===rows[i-1].score&&r.lemma<=rows[i-1].lemma))))throw Error("invalid score order");
 return rows;
}
export function conversationLesson(rows,ceiling){
 if(!STAGES.includes(ceiling))throw Error("unsupported stage");
 return rows.filter(r=>r.conversation_stage<=ceiling);
}
