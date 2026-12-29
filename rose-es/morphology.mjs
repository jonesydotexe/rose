// SPDX-License-Identifier: GPL-3.0-only
// Explicit DEV allowlist, not a general conjugator. Original indicative IDs are stable.
export const SLOTS=Object.freeze(["1sg","2sg","3sg","1pl","2pl","3pl"]);
export const TENSES=Object.freeze(["present","preterite","imperfect","future","conditional"]);
const regular={
 ar:["o as a amos áis an","é aste ó amos asteis aron","aba abas aba ábamos abais aban","e es e emos éis en","ando","ado"],
 er:["o es e emos éis en","í iste ió imos isteis ieron","ía ías ía íamos íais ían","a as a amos áis an","iendo","ido"],
 ir:["o es e imos ís en","í iste ió imos isteis ieron","ía ías ía íamos íais ían","a as a amos áis an","iendo","ido"]
};
const allowed=new Set(["hablar","deber","vivir","comer","trabajar","llevar","gustar","comprar","preguntar"]);
const irregular={
 ser:{pres:"soy eres es somos sois son",pret:"fui fuiste fue fuimos fuisteis fueron",imp:"era eras era éramos erais eran",sub:"sea seas sea seamos seáis sean",ger:"siendo",part:"sido"},
 ir:{pres:"voy vas va vamos vais van",pret:"fui fuiste fue fuimos fuisteis fueron",imp:"iba ibas iba íbamos ibais iban",sub:"vaya vayas vaya vayamos vayáis vayan",ger:"yendo",part:"ido"},
 haber:{pres:"he has ha hemos habéis han",pret:"hube hubiste hubo hubimos hubisteis hubieron",future:"habr",sub:"haya hayas haya hayamos hayáis hayan"},
 estar:{pres:"estoy estás está estamos estáis están",pret:"estuve estuviste estuvo estuvimos estuvisteis estuvieron",sub:"esté estés esté estemos estéis estén"},
 tener:{pres:"tengo tienes tiene tenemos tenéis tienen",pret:"tuve tuviste tuvo tuvimos tuvisteis tuvieron",future:"tendr",sub:"tenga tengas tenga tengamos tengáis tengan"},
 hacer:{pres:"hago haces hace hacemos hacéis hacen",pret:"hice hiciste hizo hicimos hicisteis hicieron",future:"har",sub:"haga hagas haga hagamos hagáis hagan",part:"hecho"},
 decir:{pres:"digo dices dice decimos decís dicen",pret:"dije dijiste dijo dijimos dijisteis dijeron",future:"dir",sub:"diga digas diga digamos digáis digan",ger:"diciendo",part:"dicho"},
 venir:{pres:"vengo vienes viene venimos venís vienen",pret:"vine viniste vino vinimos vinisteis vinieron",future:"vendr",sub:"venga vengas venga vengamos vengáis vengan",ger:"viniendo"},
 poner:{pres:"pongo pones pone ponemos ponéis ponen",pret:"puse pusiste puso pusimos pusisteis pusieron",future:"pondr",sub:"ponga pongas ponga pongamos pongáis pongan",part:"puesto"},
 poder:{pres:"puedo puedes puede podemos podéis pueden",pret:"pude pudiste pudo pudimos pudisteis pudieron",future:"podr",sub:"pueda puedas pueda podamos podáis puedan",ger:"pudiendo"},
 ver:{pres:"veo ves ve vemos veis ven",pret:"vi viste vio vimos visteis vieron",imp:"veía veías veía veíamos veíais veían",sub:"vea veas vea veamos veáis vean",ger:"viendo",part:"visto"},
 saber:{pres:"sé sabes sabe sabemos sabéis saben",pret:"supe supiste supo supimos supisteis supieron",future:"sabr",sub:"sepa sepas sepa sepamos sepáis sepan"},
 querer:{pres:"quiero quieres quiere queremos queréis quieren",pret:"quise quisiste quiso quisimos quisisteis quisieron",future:"querr",sub:"quiera quieras quiera queramos queráis quieran"},
 dar:{pres:"doy das da damos dais dan",pret:"di diste dio dimos disteis dieron",sub:"dé des dé demos deis den"},
 salir:{pres:"salgo sales sale salimos salís salen",future:"saldr",sub:"salga salgas salga salgamos salgáis salgan"}
};
const make=(stem,ending)=>ending.split(" ").map(x=>stem+x);
export function forms(row){
 if(!row||!row.id||!row.pos?.some(p=>p==="VERB"||p==="AUX"))return [];
 const lemma=row.lemma,ex=Object.hasOwn(irregular,lemma)?irregular[lemma]:null;
 if(!ex&&!allowed.has(lemma))return [];
 const stem=lemma.slice(0,-2), reg=regular[lemma.slice(-2)];
 const finite=(mood,tense,values)=>values.map((surface,j)=>({
  lemma_id:row.id,form_id:row.id+":"+(mood==="indicative"?"ind":"sub")+":"+tense+":"+SLOTS[j],
  surface,mood,tense,person:Number(SLOTS[j][0]),number:SLOTS[j].slice(1)==="sg"?"singular":"plural",dialect:"es-ES",status:"proposed"
 }));
 const present=ex?.pres?.split(" ")??make(stem,reg[0]);
 const preterite=ex?.pret?.split(" ")??make(stem,reg[1]);
 const imperfect=ex?.imp?.split(" ")??make(stem,reg[2]);
 const future=ex?.future??lemma;
 const indicative=[present,preterite,imperfect,make(future,"é ás á emos éis án"),make(future,"ía ías ía íamos íais ían")].flatMap((v,i)=>finite("indicative",TENSES[i],v));
 const subjunctive=finite("subjunctive","present",ex?.sub?.split(" ")??make(stem,reg[3]));
 const nonfinite=[["infinitive",lemma],["gerund",ex?.ger??stem+reg[4]],["participle",ex?.part??stem+reg[5]]].map(([verb_form,surface])=>({
  lemma_id:row.id,form_id:row.id+":nonfinite:"+verb_form,surface,mood:null,tense:null,person:null,number:null,verb_form,dialect:"es-ES",status:"proposed"
 }));
 // Impersonal present haber is deliberately a distinct form key, not a new word.
 const existential=lemma==="haber"?[{lemma_id:row.id,form_id:row.id+":ind:present:3sg:existential",surface:"hay",mood:"indicative",tense:"present",person:3,number:"singular",usage:"existential",dialect:"es-ES",status:"proposed"}]:[];
 return [...indicative,...subjunctive,...nonfinite,...existential];
}
export function analyse(surface,rows){
 const key=surface.trim().normalize("NFC").toLowerCase();
 return rows.flatMap(forms).filter(f=>f.surface===key);
}
