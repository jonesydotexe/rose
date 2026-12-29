// SPDX-License-Identifier: GPL-3.0-only
import {createHash} from "node:crypto";
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {STAGES} from "./stages.mjs";
export {STAGES};
export const SOURCE_BLOB="e9ddfb7156f98e178eb7034cce3811d3acf08f76";
export function rank(text){
 const eligible=new Set(["ADJ","ADP","ADV","AUX","CCONJ","DET","INTJ","NOUN","PRON","SCONJ","VERB"]);
 const counts=new Map();let tokens=0,excluded=0;
 for(const line of text.split(/\r?\n/)){
  if(!/^[1-9]\d*\t/.test(line)) continue;
  const cols=line.split("\t");if(cols.length!==10)throw Error("invalid CoNLL-U row");
  const lemma=cols[2].normalize("NFC").toLowerCase().normalize("NFC"),pos=cols[3];
  if(!eligible.has(pos)||!/^[a-záéíóúüñ]+$/u.test(lemma)){excluded++;continue;}
  const row=counts.get(lemma)||{lemma,count:0,pos:new Set()};
  row.count++;row.pos.add(pos);counts.set(lemma,row);tokens++;
 }
 const rows=[...counts.values()].sort((a,b)=>b.count-a.count||(a.lemma<b.lemma?-1:a.lemma>b.lemma?1:0)).map(r=>({...r,pos:[...r.pos].sort()}));
 return {tokens,excluded,rows};
}
export function gitBlob(bytes){
 return createHash("sha1").update("blob "+bytes.length+"\0").update(bytes).digest("hex");
}
export function progression(result){
 if(result.rows.length<512)throw Error("fewer than 512 eligible lemmas");
 return result.rows.slice(0,512).map((r,i)=>({id:"ES-L"+String(i+1).padStart(4,"0"),rank:i+1,stage:STAGES.find(s=>s>=i+1),...r}));
}
export function tsv(rows){
 return "id\trank\tstage\tlemma\tcount\tupos\n"+rows.map(r=>[r.id,r.rank,r.stage,r.lemma,r.count,r.pos.join("|")].join("\t")).join("\n")+"\n";
}
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==3)throw Error("usage: node rose-es/build.mjs es_ancora-ud-test.conllu");
 const source=readFileSync(process.argv[2]);
 if(gitBlob(source)!==SOURCE_BLOB)throw Error("source Git blob pin mismatch");
 const result=rank(source.toString("utf8"));
 if(result.tokens!==42173 || result.excluded!==11449 || result.rows.length!==5195)throw Error("source statistics mismatch");
 process.stdout.write(tsv(progression(result)));
}
