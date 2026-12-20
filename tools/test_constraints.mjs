import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createService} from '../core/lexical/service.mjs';

const doc = JSON.parse(readFileSync(0,'utf8'));
const csv = readFileSync(new URL('rose-002.csv',import.meta.url),'utf8');
const service = createService(doc,csv,{classify:()=>[]});
const base = service.forCELS();
const roots = base.search();
const words = roots.map(e=>e.word);
const text = words.join(' ');
const known = doc.data.records.find(r=>!r.teaching_rank);
const scope = service.forThink([{id:'alias',word:words[7]},
  {id:'extra',word:'localonly'}, {id:'also',word:known.source.word}]);
assert.deepEqual(scope.ceilings,[1,2,4,8,16,32,64,128,256,512]);
for (const n of scope.ceilings) {
  const all = scope.constrain(text,n);
  assert.equal(all.counts.allowed,n);
  assert.equal(all.counts.above,512-n);
  assert.equal(all.minimum,512);
  assert.equal(all.passes,n===512);
  for (let i=0;i<512;i++) {
    assert.equal(all.tokens[i].status,i<n?'allowed':'above');
    assert.equal(all.tokens[i].stage,2**Math.ceil(Math.log2(i+1)));
  }
  const lesson = scope.constrain(words.slice(0,n).join(' ').toUpperCase(),n);
  assert.equal(lesson.minimum,n);
  assert.ok(lesson.passes);
}
for (const n of [0,-1,3,9,513,1024,NaN,Infinity,null,true,'8',undefined])
  assert.throws(()=>scope.constrain(text,n),RangeError);
assert.throws(()=>scope.constrain(null,8),TypeError);
const mixed = scope.constrain('🙂 '+words[7]+'!\nlocalonly '+known.source.word+' '+words[7],4);
assert.deepEqual(mixed.counts,{allowed:0,above:2,extension:2,unknown:1,symbol:1});
assert.equal(mixed.minimum,null);
assert.equal(mixed.canonicalMinimum,8);
assert.equal(mixed.passes,false);
assert.deepEqual(mixed.tokens[1].extensionIds,['think:alias']);
assert.deepEqual(mixed.tokens[4].extensionIds,['think:also',known.id]);
assert.equal(mixed.tokens[1].label,'Requires U8');
for (const t of mixed.findings) assert.equal(mixed.text.slice(t.offset,t.end),t.word);
assert.equal(base.constrain('localonly',512).counts.unknown,1);
assert.equal(scope.constrain('localonly',512).passes,false);
assert.equal(scope.constrain('can’t 123 未',512).counts.unknown,3);
for (const input of ['', '  ', '.!? + =']) {
  const r = scope.constrain(input,1);
  assert.ok(r.passes);
  assert.equal(r.minimum,null);
}
const retired = createService({...doc,revision:2,retired:[known.id]},csv).forCELS();
assert.equal(retired.constrain(known.source.word,512).counts.unknown,1);
console.log('All 5,120 stage decisions, offsets and extension boundaries passed');
