// SPDX-License-Identifier: GPL-3.0-only
import {STAGES} from "./stages.mjs";
export function parseLexicon(text){
 const [header,...lines]=text.trimEnd().split("\n");
 if(header!=="id\trank\tstage\tlemma\tcount\tupos")throw Error("bad heading");
 const rows=lines.map(line=>{
  const cols=line.split("\t");
  if(cols.length!==6)throw Error("bad row");
  const [id,rank,stage,lemma,count,upos]=cols;
  return {id,rank:Number(rank),stage:Number(stage),lemma,count:Number(count),pos:upos.split("|")};
 });
 const ids=new Set(),lemmas=new Set();
 if(rows.length!==512)throw Error("expected 512 rows");
 for(const [i,r] of rows.entries()){
  if(!/^ES-L\d{4}$/.test(r.id)||ids.has(r.id)||lemmas.has(r.lemma)||r.rank!==i+1||
     r.stage!==STAGES.find(s=>s>=r.rank)||!Number.isSafeInteger(r.count)||r.count<1||
     !/^[a-záéíóúüñ]+$/u.test(r.lemma)||r.lemma.normalize("NFC")!==r.lemma||
     !r.pos.every(p=>["ADJ","ADP","ADV","AUX","CCONJ","DET","INTJ","NOUN","PRON","SCONJ","VERB"].includes(p)))
    throw Error("invalid or duplicate row "+(i+1));
  if(i && (r.count>rows[i-1].count || (r.count===rows[i-1].count && r.lemma<=rows[i-1].lemma)))throw Error("invalid ranking");
  ids.add(r.id);lemmas.add(r.lemma);
 }
 return rows;
}
export function lesson(rows,ceiling){
 if(!STAGES.includes(ceiling))throw Error("unsupported stage");
 return rows.filter(r=>r.stage<=ceiling);
}
export function checkAnswer(typed,accepted,{accentSensitive=true}={}){
 const norm=x=>x.trim().normalize("NFC").toLowerCase();
 const actual=norm(typed), targets=accepted.map(norm);
 if(targets.includes(actual))return "independent";
 // Accent relaxation affects only acute vowels, not ñ or ü, and is assisted.
 const fold=x=>x.replace(/[áéíóú]/g,c=>({á:"a",é:"e",í:"i",ó:"o",ú:"u"}[c]));
 if(!accentSensitive&&targets.some(x=>fold(x)===fold(actual)))return "assisted";
 return "failed";
}
