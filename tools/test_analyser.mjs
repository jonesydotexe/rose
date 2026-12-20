import assert from 'node:assert/strict';
import {classify, colours, labels} from '../core/lexical/analyser.mjs';

const palette = 'a0bdcf c2afd6 e1b68c e6a38c 83c5be ef9999 a8ce91 d4a4ce d4d49a dedede 8da8e8 d6a078'.split(' ');
const codes = 'XYZVTPQMNECD';
const sample = classify('from who I be now not good could the person and very');
assert.equal(sample.map(t=>t.class).join(''), codes);
assert.deepEqual(sample.map(t=>t.colour), palette.map(c=>'#'+c));
assert.equal(new Set(sample.map(t=>t.label)).size, 12);
assert.deepEqual(Object.keys(labels),Object.keys(colours));

for (const [input, expected] of [
  ['I can work.', 'ZMVP'], ['the work', 'NE'], ['the can', 'NE'],
  ['can you work?', 'MZVP'], ['her book', 'NE'], ['to be or not to be','XVCPXV'],
  ['I know that you work','ZVCZV'], ['that book','NE'], ['before I work','CZV'],
  ['after the work','XNE'], ['more important','DQ'], ['more ideas','NE'],
  ['work','?'], ['I. work','ZP?'], ['I\nwork','Z?'], ['I can','Z?'],
  ['well','?'], ['I see her','Z??'], ['≠ + ∧','PPP'], ['','']
]) {
  const tokens = classify(input);
  assert.equal(tokens.map(t=>t.class ?? '?').join(''), expected,input);
  for (const t of tokens) {
    assert.ok(t.reason);
    assert.equal(input.slice(t.offset,t.end),t.word);
    if (t.class) assert.ok(t.candidates.includes(t.class));
    else assert.equal(t.colour,null);
  }
}
const [bare] = classify('work');
assert.equal(bare.status,'ambiguous');
assert.deepEqual(bare.candidates,['V','E']);
bare.candidates.length = 0;
assert.deepEqual(classify('my work')[1].candidates,['V','E']);
assert.equal(classify('my work')[1].status,'contextual');
const unicode = "🙂  can’t e\u0301lan 中文 123";
const unknown = classify(unicode);
assert.deepEqual(unknown.map(t=>t.word),['🙂','can’t','e\u0301lan','中文','123']);
for (const t of unknown) {
  assert.equal(t.status,'unknown');
  assert.equal(unicode.slice(t.offset,t.end),t.word);
}
assert.throws(()=>classify(null),TypeError);
console.log('Twelve classes, context, ambiguity and Unicode passed');

import {teachingClasses} from '../core/lexical/teaching-classes.mjs';
for (let i=1;i<=512;i++) {
  const options = teachingClasses('RV-'+String(i).padStart(3,'0'));
  assert.ok(options.length && options.every(code=>Object.hasOwn(labels,code)));
  assert.equal(options.length,new Set(options).size);
}
assert.deepEqual(teachingClasses('RV-513'),[]);
assert.deepEqual(teachingClasses('UCF-R002-001'),[]);
