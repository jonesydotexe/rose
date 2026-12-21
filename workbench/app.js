const lex = createService(snapshot,csv).forThink();
const el = id => document.getElementById(id);
const editor = el('editor'), stage = el('stage'), tokens = el('tokens');
const detail = el('detail'), query = el('query'), results = el('results');
const node = (tag,text) => {
  const item = document.createElement(tag);
  item.textContent = text;
  return item;
};
for (const n of lex.ceilings) stage.add(new Option('U'+n,n));
stage.value = '8';
for (const [code,label] of Object.entries(labels)) {
  const badge = node('span',code+' · '+label);
  badge.style.background = colours[code];
  el('legend').append(badge);
}

function render() {
  const text = editor.value;
  const report = lex.constrain(text,Number(stage.value));
  const parsed = lex.analyse(text);
  const {allowed,above,extension,unknown} = report.counts;
  el('summary').className = report.passes ? '' : 'warn';
  el('summary').textContent = report.minimum
    ? (report.passes ? 'Within ceiling' : 'Above ceiling')+' · Minimum U'+report.minimum
    : extension+unknown ? 'Outside U512'+(report.canonicalMinimum ?
      ' · Known roots need U'+report.canonicalMinimum : '') : 'Enter words to check';
  el('counts').textContent = [allowed+' allowed',above+' above',extension+' extensions',
    unknown+' unknown'].join(' · ');
  tokens.replaceChildren();
  detail.textContent = 'Select a word to see its possible readings.';
  let active = null;
  function inspect(i) {
    const t = parsed[i], r = report.tokens[i];
    active?.setAttribute('aria-pressed','false');
    active = tokens.children[i];
    active.setAttribute('aria-pressed','true');
    detail.replaceChildren(node('b',t.word+' · '+t.label),
      node('p',[r.id,...r.extensionIds,r.label].filter(Boolean).join(' · ')),
      node('p',t.reason+(t.provisional ? ' · provisional' : '')));
    if (t.candidates.length > 1)
      detail.append(node('p','Possible readings · '+t.candidates.map(c=>labels[c]).join(' / ')));
  }
  parsed.forEach((t,i)=>{
    const r = report.tokens[i];
    const flag = !['symbol','allowed'].includes(r.status);
    const btn = node('button',t.word);
    const suffix = r.stage ? 'U'+r.stage : r.status === 'symbol' ? '' : r.status;
    btn.append(node('span',[t.class ?? '?',flag?'!':'',suffix].filter(Boolean).join(' ')));
    btn.setAttribute('aria-pressed','false');
    btn.setAttribute('aria-label',[t.word,t.label,r.label,flag?'outside ceiling':''].join(' '));
    if (flag) btn.className = 'flag';
    if (t.colour) {
      btn.style.setProperty('--chip',t.colour);
      btn.style.setProperty('--fg','#201b30');
    }
    btn.onclick = ()=>inspect(i);
    tokens.append(btn);
  });
  if (parsed.length) inspect(0);
}

function insert(word) {
  const {selectionStart:start,selectionEnd:end,value} = editor;
  const left = /[\p{L}\p{N}]/u.test(value[start-1] ?? '') ? ' ' : '';
  const right = /[\p{L}\p{N}]/u.test(value[end] ?? '') ? ' ' : '';
  const addition = left+word+right;
  if (value.length+addition.length-(end-start)>editor.maxLength) {
    el('summary').textContent='Insertion exceeds the 3,000 character limit.';
    return;
  }
  editor.setRangeText(addition,start,end,'end');
  editor.focus();
  render();
}

function explore() {
  const q = query.value.trim().toLowerCase();
  const limit = el('only').checked ? Number(stage.value) : 512;
  const rows = lex.search('',{stage:limit}).filter(r=>
    r.word.includes(q) || r.id.toLowerCase().includes(q));
  el('total').textContent = rows.length+' / 512';
  results.replaceChildren();
  results.scrollTop = 0;
  if (!rows.length) results.append(node('p','No matching teaching roots.'));
  for (const r of rows) {
    const btn = node('button',r.word);
    btn.append(node('small',r.id+' · U'+r.stage));
    btn.onclick = ()=>insert(r.word);
    results.append(btn);
  }
}
el('theme').onclick = () => {
  const dark = document.body.classList.toggle('dark');
  el('theme').setAttribute('aria-pressed',String(dark));
};
editor.oninput = render;
stage.onchange = ()=>{render(); explore();};
query.oninput = explore;
el('only').onchange = explore;
el('clear').onclick = ()=>{editor.value=''; render(); editor.focus();};
render();
explore();
