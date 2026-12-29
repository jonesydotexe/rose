// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync} from "node:fs";
import {pathToFileURL} from "node:url";
import {rank,gitBlob,SOURCE_BLOB,progression,tsv} from "./build.mjs";
import {STAGES} from "./stages.mjs";
export const SPOKEN_BLOB="142567692fa5254a988164056c5139172c16c1b5";
export const BASELINE_BLOB="abc919a0889ead1991ae7d7b10e23224bda85901";
export const HOLD=Object.freeze({
  "brum": "nonlexical sound transcription",
  "mm": "nonlexical hesitation",
  "dicer": "unreviewed dialectal/orthographic variant of decir",
  "enrazao": "unreviewed dialectal participial spelling",
  "vaya": "interjection homographic with ir subjunctive; defer lexical distinction",
  "salve": "interjection homographic with salvar subjunctive; defer lexical distinction",
  "apretado": "participial adjective; defer lexicalisation review",
  "enterrado": "participial adjective; defer lexicalisation review"
});
export function mix(spoken,written,weight=7){
 const rows=new Map();
 for(const [key,corpus] of [["spoken",spoken],["written",written]]){
  for(const [i,r] of corpus.rows.entries()){
   const x=rows.get(r.lemma)||{lemma:r.lemma,spoken_count:0,spoken_rank:null,written_count:0,written_rank:null,pos:new Set()};
   x[key+"_count"]=r.count;x[key+"_rank"]=i+1;
   r.pos.forEach(p=>x.pos.add(p));rows.set(r.lemma,x);
  }
 }
 return [...rows.values()].map(r=>({...r,pos:[...r.pos].sort(),score:weight*r.spoken_count*written.tokens+(10-weight)*r.written_count*spoken.tokens})).sort((a,b)=>b.score-a.score||(a.lemma<b.lemma?-1:a.lemma>b.lemma?1:0));
}
export function derive(spoken,written,baseline){
 const ranked=mix(spoken,written), selected=ranked.filter(r=>!Object.hasOwn(HOLD,r.lemma)).slice(0,512);
 if(selected.length!==512)throw Error("insufficient corpus lemmas");
 const ids=new Map(baseline.map(r=>[r.lemma,r.id]));
 if(ids.size!==512)throw Error("invalid frozen baseline");
 const extensions=selected.filter(r=>!ids.has(r.lemma)).sort((a,b)=>a.lemma<b.lemma?-1:a.lemma>b.lemma?1:0)
  .map((r,i)=>({id:"ES-L"+String(i+513).padStart(4,"0"),lemma:r.lemma,pos:r.pos}));
 for(const r of extensions)ids.set(r.lemma,r.id);
 const ranks=new Map(ranked.map((r,i)=>[r.lemma,i+1]));
 const rows=selected.map((r,i)=>({...r,id:ids.get(r.lemma),conversation_rank:i+1,stage:STAGES.find(x=>x>=i+1),blend_rank:ranks.get(r.lemma)}));
 return {extensions,rows};
}
export function extensionTsv(rows){
 return "id\tlemma\tupos\n"+rows.map(r=>[r.id,r.lemma,r.pos.join("|")].join("\t")).join("\n")+"\n";
}
export function conversationTsv(rows){
 return "id\tconversation_rank\tstage\tblend_rank\tspoken_count\tspoken_rank\twritten_count\twritten_rank\tscore\n"+
 rows.map(r=>[r.id,r.conversation_rank,r.stage,r.blend_rank,r.spoken_count,r.spoken_rank??"",r.written_count,r.written_rank??"",r.score].join("\t")).join("\n")+"\n";
}
// Initial pinned allocation only. New sources require explicit migration, never replay with changed pins.
if(process.argv[1] && import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==5||!["extensions","progression"].includes(process.argv[4]))throw Error("usage: node rose-es/build-conversation.mjs coser.conllu ancora.conllu extensions|progression");
 const s=readFileSync(process.argv[2]),w=readFileSync(process.argv[3]);
 const frozen=readFileSync(new URL("./data/ancora-r2.19-test.tsv",import.meta.url));
 if(gitBlob(s)!==SPOKEN_BLOB||gitBlob(w)!==SOURCE_BLOB||gitBlob(frozen)!==BASELINE_BLOB)throw Error("source or frozen baseline pin mismatch");
 const spoken=rank(s.toString("utf8")),written=rank(w.toString("utf8")),baseline=progression(written);
 if(tsv(baseline)!==frozen.toString("utf8"))throw Error("baseline replay differs");
 if(spoken.tokens!==6274||spoken.excluded!==1799||spoken.rows.length!==930||written.tokens!==42173||written.rows.length!==5195||written.excluded!==11449)throw Error("corpus statistics mismatch");
 const result=derive(spoken,written,baseline);
 process.stdout.write(process.argv[4]==="extensions"?extensionTsv(result.extensions):conversationTsv(result.rows));
}
