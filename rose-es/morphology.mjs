// SPDX-License-Identifier: GPL-3.0-only
// Explicitly reviewed-in-DEV sample paradigms, not a general conjugator.
export const SLOTS=Object.freeze(["1sg","2sg","3sg","1pl","2pl","3pl"]);
export const TENSES=Object.freeze(["present","preterite","imperfect","future","conditional"]);
const regular={
 ar:["o as a amos áis an","é aste ó amos asteis aron","aba abas aba ábamos abais aban"],
 er:["o es e emos éis en","í iste ió imos isteis ieron","ía ías ía íamos íais ían"],
 ir:["o es e imos ís en","í iste ió imos isteis ieron","ía ías ía íamos íais ían"]
};
const allowed=new Set(["hablar","deber","vivir"]);
const irregular={
 ser:["soy eres es somos sois son","fui fuiste fue fuimos fuisteis fueron","era eras era éramos erais eran","seré serás será seremos seréis serán","sería serías sería seríamos seríais serían"],
 ir:["voy vas va vamos vais van","fui fuiste fue fuimos fuisteis fueron","iba ibas iba íbamos ibais iban","iré irás irá iremos iréis irán","iría irías iría iríamos iríais irían"]
};
export function forms(row){
 if(!row||!row.id||!row.pos?.some(p=>p==="VERB"||p==="AUX"))return [];
 const lemma=row.lemma;
 let table;
 if(Object.hasOwn(irregular,lemma))table=irregular[lemma].map(x=>x.split(" "));
 else if(allowed.has(lemma)){
  const suffix=lemma.slice(-2), stem=lemma.slice(0,-2);
  table=[...regular[suffix].map(x=>x.split(" ").map(v=>stem+v)),
   ...["é ás á emos éis án","ía ías ía íamos íais ían"].map(x=>x.split(" ").map(v=>lemma+v))];
 }else return [];
 return table.flatMap((values,i)=>values.map((surface,j)=>({
  lemma_id:row.id,form_id:row.id+":ind:"+TENSES[i]+":"+SLOTS[j],
  surface, mood:"indicative",tense:TENSES[i],person:Number(SLOTS[j][0]),
  number:SLOTS[j].slice(1)==="sg"?"singular":"plural",dialect:"es-ES",status:"proposed"
 })));
}
export function analyse(surface,rows){
 const key=surface.trim().normalize("NFC").toLowerCase();
 return rows.flatMap(forms).filter(f=>f.surface===key);
}
