import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createService} from '../core/lexical/service.mjs';
const csv = readFileSync(new URL('rose-002.csv',import.meta.url),'utf8');
const doc = JSON.parse(readFileSync(0,'utf8'));
const service = createService(doc,csv,{classify:word=>[{word,class:'V'}]});
const word = doc.data.records[0].source.word;
const pack = [{id:'local',word,meta:{n:1}}];
const a = service.forThink(pack), b = service.forCELS(pack);
pack[0].meta.n = 9;
assert.equal(a.extensions.byId('think:local').source.meta.n,1);
assert.equal(b.extensions.byId('think:local'),null);
assert.equal(service.forMytho().extensions.size,0);
assert.equal(a.analyse(word)[0].extensions.length,1);
assert.equal(a.analyse(word)[0].roots.length,1);
assert.equal(a.search('',{includeExtensions:true}).length,513);
assert.throws(()=>service.forThink([...pack,...pack]));
assert.throws(()=>a.search('',{stage:3}));
assert.throws(()=>{a.canonical.byRank(1).word='changed';});
for(let n=1;n<=512;n*=2) assert.equal(a.search('',{stage:n}).length,n);
for(const r of doc.data.records) {
  assert.equal(a.candidate.byId(r.id).word,r.source.word);
  assert.equal(a.candidate.lookup(r.source.word.toUpperCase())[0].id,r.id);
  if(r.ucf12_rank) assert.equal(a.ucf12.byRank(r.ucf12_rank).id,r.id);
  if(r.teaching_rank) assert.equal(a.canonical.byRank(r.teaching_rank).id,r.id);
}
const ext = doc.data.records.find(r=>!r.teaching_rank && r.ucf12_rank);
const retired = createService({...doc,revision:2,retired:[ext.id]},csv).forThink();
assert.equal(retired.candidate.byRank(ext.source.rank),null);
assert.equal(retired.ucf12.byId(ext.id),null);
for(const change of [{id:'wrong'},{teaching_stage:64},{ucf12_rank:999}]) {
  const bad = structuredClone(doc);
  Object.assign(bad.data.records[0],change);
  assert.throws(()=>createService(bad,csv));
}
const five = fn=>Array.from({length:5},(_,i)=>fn(i));
const taxonomy = {domains:five(i=>({name:'d'+i,categories:five(j=>({
  name:'app'+i+j,operations:five(k=>'op'+i+j+k)
}))}))};
const route = service.bindMatrix(taxonomy);
for(const d of taxonomy.domains) for(const app of d.categories)
  for(const op of app.operations) assert.equal(route(app.name,op).scope,app.name);
assert.throws(()=>route('app01','op000'));
assert.throws(()=>service.bindMatrix(taxonomy,{unknown:[]}));
taxonomy.domains[4].categories[4].operations[4]='op000';
assert.throws(()=>service.bindMatrix(taxonomy));
console.log('Offline service and 125 routes passed');
const native = createService(doc,csv).forThink([{id:'work',word:'work'}]);
const analysed = native.analyse('I work');
assert.deepEqual(analysed.map(t=>t.class),['Z','V']);
assert.equal(analysed[1].extensions[0].id,'think:work');
assert.deepEqual(analysed[1].roots,native.canonical.lookup('work'));
for (const root of native.search()) {
  const [t] = native.analyse(root.word);
  assert.ok(t.candidates.length);
  if (t.candidates.length > 1) assert.equal(t.status,'ambiguous');
}
assert.equal(native.analyse('unlistedword')[0].status,'unknown');
