import {tokenize} from './analyser.mjs';

export const ceilings = Object.freeze([1,2,4,8,16,32,64,128,256,512]);

// Always use the native token boundaries. An optional grammar adapter cannot
// omit unknown words or turn a lexical item such as "not" into punctuation.
export function checkVocabulary(text, ceiling, canonical, candidate, local) {
  if (!ceilings.includes(ceiling)) throw new RangeError('Unknown teaching stage');
  const counts = {allowed:0, above:0, extension:0, unknown:0, symbol:0};
  let canonicalMinimum = null;
  const tokens = tokenize(text).map(({word,offset,end,key}) => {
    const root = canonical.lookup(key)[0];
    const stage = root?.stage ?? null;
    const extensionIds = local.lookup(key).map(e => e.id);
    let status, label;
    if (root) {
      canonicalMinimum = Math.max(canonicalMinimum ?? 0,stage);
      status = stage <= ceiling ? 'allowed' : 'above';
      label = status === 'allowed' ? 'Allowed at U'+stage : 'Requires U'+stage;
    } else if (/^(?:\p{P}|[=+×÷¬∧∨≠<>])$/u.test(word)) {
      status = 'symbol';
      label = 'Punctuation or operator';
    } else {
      for (const entry of candidate.lookup(key)) extensionIds.push(entry.id);
      status = extensionIds.length ? 'extension' : 'unknown';
      label = extensionIds.length ? 'Outside teaching vocabulary' : 'Unknown token';
    }
    counts[status]++;
    return {word,offset,end,status,label,stage,id:root?.id ?? null,extensionIds};
  });
  const findings = tokens.filter(t => ['above','extension','unknown'].includes(t.status));
  const minimum = counts.extension || counts.unknown ? null : canonicalMinimum;
  return {text,ceiling,minimum,canonicalMinimum,counts,tokens,findings,
    passes:findings.length === 0};
}

// Preserve exact whitespace and source spans. Never build HTML from input.
export function highlight(container, report) {
  const {text} = report;
  const doc = container.ownerDocument;
  const fragment = doc.createDocumentFragment();
  let cursor = 0;
  for (const {word,offset,end,status,label} of report.findings) {
    if (offset < cursor || text.slice(offset,end) !== word)
      throw new Error('Stale vocabulary offsets');
    fragment.append(text.slice(cursor,offset));
    const mark = doc.createElement('mark');
    mark.dataset.status = status;
    mark.title = label;
    mark.setAttribute('aria-label',word+' — '+label);
    mark.textContent = word;
    fragment.append(mark);
    cursor = end;
  }
  fragment.append(text.slice(cursor));
  container.replaceChildren(fragment);
}
