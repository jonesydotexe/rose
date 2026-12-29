// SPDX-License-Identifier: GPL-3.0-only
import {readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {gitBlob,SOURCE_BLOB} from './build.mjs';
import {SPOKEN_BLOB} from './build-conversation.mjs';
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions} from './conversation.mjs';
export const fields=['tokens','obj','iobj','nsubj','csubj','obl','ccomp','xcomp','aux'];
export const header=['id','corpus',...fields].join('\t');
// Count incidences per lexical VERB token; AUX is counted separately.
// Basic dependency labels only; subtype suffixes and multiple children collapse.
export function observe(text){
 const totals=new Map();
 for(const sentence of text.split(/\r?\n\r?\n/)){
  const rows=sentence.split(/\r?\n/).filter(l=>/^[1-9]\d*\t/.test(l)).map(l=>l.split('\t'));
  const deps=new Map();
  for(const row of rows){
   if(row.length!==10)throw Error('invalid CoNLL-U row');
   const d=deps.get(row[6])??new Set();d.add(row[7].split(':')[0]);deps.set(row[6],d);
  }
  for(const row of rows){
   if(!['VERB','AUX'].includes(row[3]))continue;
   const lemma=row[2].normalize('NFC').toLowerCase().normalize('NFC');
   const counts=totals.get(lemma)??Array(fields.length).fill(0);
   if(row[3]==='AUX')counts[8]++;
   else {counts[0]++;for(let i=1;i<8;i++)if(deps.get(row[0])?.has(fields[i]))counts[i]++;}
   totals.set(lemma,counts);
  }
 }
 return totals;
}
export function observationTsv(roots,ancora,coser){
 return [header,...roots.flatMap(({id,lemma})=>[['ancora',ancora],['coser',coser]].filter(([,map])=>map.has(lemma)).map(([name,map])=>[id,name,...map.get(lemma)].join('\t')))].join('\n')+'\n';
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 if(process.argv.length!==4)throw Error('usage: node rose-es/build-semantics.mjs ancora.conllu coser.conllu');
 const [a,c]=process.argv.slice(2).map(p=>readFileSync(p));
 if(gitBlob(a)!==SOURCE_BLOB||gitBlob(c)!==SPOKEN_BLOB)throw Error('corpus pin mismatch');
 const read=p=>readFileSync(new URL(p,import.meta.url),'utf8');
 const b=parseLexicon(read('./data/ancora-r2.19-test.tsv')),x=parseExtensions(read('./conversation-data/extensions.tsv'),b);
 process.stdout.write(observationTsv([...b,...x],observe(a.toString('utf8')),observe(c.toString('utf8'))));
}
