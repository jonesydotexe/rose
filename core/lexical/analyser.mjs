export const colours = Object.freeze({
  "X": "#a0bdcf",
  "Y": "#c2afd6",
  "Z": "#e1b68c",
  "V": "#e6a38c",
  "T": "#83c5be",
  "P": "#ef9999",
  "Q": "#a8ce91",
  "M": "#d4a4ce",
  "N": "#d4d49a",
  "E": "#dedede",
  "C": "#8da8e8",
  "D": "#d6a078"
});
const groups = Object.freeze({
  "X": "to from with without in on under between of for",
  "Y": "who what where when why how which whose",
  "Z": "i you he she it we they me him her us them",
  "V": "be am is are was were do does did have has had learn wait go come know think understand",
  "T": "today tomorrow yesterday now then always never",
  "P": "not",
  "Q": "good bad new old big small important different",
  "M": "can could may might must should will would",
  "N": "the a an this that these those some many few all my your our their",
  "E": "experience knowledge ideas questions book person",
  "C": "and or but because if although unless",
  "D": "very too quite extremely rather almost"
});
const alternatives = Object.freeze({
  "work": [
    "V",
    "E"
  ],
  "before": [
    "X",
    "T",
    "C"
  ],
  "after": [
    "X",
    "T",
    "C"
  ],
  "since": [
    "X",
    "T",
    "C"
  ],
  "that": [
    "N",
    "C"
  ],
  "can": [
    "M",
    "E",
    "V"
  ],
  "well": [
    "Q",
    "D",
    "E"
  ],
  "more": [
    "D",
    "N"
  ],
  "her": [
    "Z",
    "N"
  ],
  "to": [
    "X",
    "V"
  ]
});

export const labels = Object.freeze({
  X: 'Relation', Y: '5W1H', Z: 'Pronoun', V: 'Verb', T: 'Time',
  P: 'Logic/Punctuation', Q: 'Quality', M: 'Modality', N: 'Determination',
  E: 'Entity', C: 'Connection', D: 'Degree'
});

const lexicon = new Map();
for (const [code, words] of Object.entries(groups)) {
  for (const word of words.split(' ')) lexicon.set(word, [code]);
}
for (const [word, codes] of Object.entries(alternatives)) lexicon.set(word, codes);

const subjects = new Set('i you we they he she it'.split(' '));
const determiners = new Set('the a an this that my our your their'.split(' '));
const has = (word, code) => lexicon.get(word)?.includes(code);

// Neighbour rules only. Preserve competing readings for inspection.
function context(w, left, right) {
  if (w === 'work') {
    if (determiners.has(left)) return ['E', 'preceding determiner'];
    if (subjects.has(left) || has(left, 'M') || left === 'to')
      return ['V', 'preceding subject, modal or infinitive marker'];
  }
  if (w === 'can') {
    if (determiners.has(left)) return ['E', 'preceding determiner'];
    if (subjects.has(right) || (subjects.has(left) && has(right, 'V')))
      return ['M', 'subject and modal construction'];
  }
  if (w === 'her' && has(right, 'E')) return ['N', 'possessive before entity'];
  if (w === 'that') {
    if (subjects.has(right) && has(left, 'V')) return ['C', 'introduces a subject clause'];
    if (has(right, 'E') && !has(right, 'V')) return ['N', 'demonstrative before entity'];
  }
  if (w === 'to' && right) return ['X', 'ROSE relation convention'];
  if (['before', 'after', 'since'].includes(w)) {
    if (subjects.has(right)) return ['C', 'introduces a subject clause'];
    if (determiners.has(right) || has(right, 'E')) return ['X', 'introduces a noun phrase'];
  }
  if (w === 'more' && has(right, 'Q')) return ['D', 'modifies a quality'];
  if (w === 'more' && has(right, 'E') && !has(right, 'V'))
    return ['N', 'quantity before entity'];
  return null;
}

const pattern = /\p{L}[\p{L}\p{M}]*(?:['’]\p{L}[\p{L}\p{M}]*)*|\p{N}+|[^\s]/gu;

export function tokenize(text) {
  if (typeof text !== 'string') throw new TypeError('Expected text');
  return Array.from(text.matchAll(pattern), m => ({
    word:m[0], offset:m.index, end:m.index+m[0].length,
    key:m[0].normalize('NFC').toLowerCase()
  }));
}

export function classify(text, resolve = () => []) {
  const tokens = tokenize(text);
  function neighbour(a,b) {
    return a && b && !/[\r\n\u2028\u2029]/u.test(text.slice(a.end,b.offset));
  }
  return tokens.map(({word, offset, end, key}, i) => {
    const punctuation = /^(?:\p{P}|[=+×÷¬∧∨≠<>])$/u.test(word);
    const listed = lexicon.get(key);
    const candidates = punctuation ? ['P'] : [...(listed ?? resolve(key))];
    const left = neighbour(tokens[i-1],tokens[i]) ? tokens[i-1].key : '';
    const right = neighbour(tokens[i],tokens[i+1]) ? tokens[i+1].key : '';
    const decision = candidates.length > 1 ? context(key,left,right) : null;
    const code = candidates.length === 1 ? candidates[0] : decision?.[0] ?? null;
    const status = !candidates.length ? 'unknown' : !code ? 'ambiguous' :
      decision ? 'contextual' : 'lexical';
    const reason = punctuation ? 'punctuation or operator' : decision?.[1] ??
      (code ? (listed ? 'single listed class' : 'provisional teaching class') : candidates.length ? 'insufficient context' : 'unlisted token');
    const provisional = !listed && !punctuation && candidates.length > 0;
    return {word,offset,end,provisional,class:code,colour:colours[code] ?? null,
      label:labels[code] ?? status,candidates,status,reason};
  });
}
