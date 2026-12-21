import {checkVocabulary, ceilings} from './constraints.mjs';
import {teachingClasses} from './teaching-classes.mjs';
import {classify as nativeClassify} from "./analyser.mjs";
// Input boundary: a trusted, registry.validate-approved JSON snapshot and frozen CSV.
const check = (ok, why) => { if (!ok) throw new Error(why); };
const token = s => typeof s === 'string' && /^[a-z][a-z0-9_-]*$/.test(s);
const normal = s => String(s).trim().toLowerCase();
const level = rank => 2 ** Math.ceil(Math.log2(rank));
function freeze(x) {
  if (x && typeof x === 'object' && !Object.isFrozen(x)) {
    Object.values(x).forEach(freeze);
    Object.freeze(x);
  }
  return x;
}

function index(entries, operators = [], provenance = null) {
  entries.sort((a,b) => a.rank - b.rank);
  const ids = new Map(), ranks = new Map(), words = new Map();
  for (const record of entries) {
    const e = freeze(record), w = normal(e.word);
    check(w && !ids.has(e.id) && !ranks.has(e.rank), 'Duplicate identity or rank');
    ids.set(e.id, e);
    ranks.set(e.rank, e);
    if (!words.has(w)) words.set(w, []);
    words.get(w).push(e);
  }
  return freeze({
    size: entries.length, operators, provenance,
    byId: id => ids.get(id) ?? null,
    byRank: rank => ranks.get(rank) ?? null,
    lookup: word => [...(words.get(normal(word)) ?? [])],
    acquisition: stage => entries.filter(e => e.stage <= stage),
    search(prefix='', {stage=Infinity, sector=null, limit=32}={}) {
      check(Number.isSafeInteger(limit) && limit >= 0, 'Invalid limit');
      const p = normal(prefix);
      return entries.filter(e => e.stage <= stage && normal(e.word).startsWith(p) &&
        (!sector || e.primary_sector === sector || e.sector_memberships?.includes(sector)))
        .slice(0, limit);
    }
  });
}

export function createService(snapshot, csv, {classify=nativeClassify}={}) {
  const doc = structuredClone(snapshot);
  check(doc.schema === 'rose-registry/1' && doc.data.schema === 'rose-002/1',
    'Unsupported registry');
  const {records, metadata} = doc.data;
  const [header,...links] = csv.trimEnd().split(/\r?\n/);
  const retired = new Set(doc.retired);
  check(header === 'id,candidate,ucf12' && links.length === 1042 &&
    records.length === links.length && retired.size === doc.retired.length &&
    doc.revision === retired.size + 1, 'Invalid registry dimensions');
  const roots = [], audit = [], earlier = [], words = new Set(), ids = new Set();
  const priorRanks = new Set();
  for (const [i,r] of records.entries()) {
    const {id, source:s, teaching_rank:n, teaching_stage:t, ucf12_rank:u} = r;
    const canonical = id.startsWith('RV-');
    check(links[i] === [id,i+1,u].join(',') && !ids.has(id) &&
      /^[a-z]+$/.test(s.word) && typeof s.word === 'string' && !words.has(s.word) &&
      s.rank === i+1 && s.stage === Math.max(64,level(i+1)) &&
      s.original_stage === t && s.canonical_id === (canonical ? id : null) &&
      (s.extension_id ?? null) === (canonical || id.startsWith('UCF-R002-') ? null : id),
      'Source identity or rank drift');
    ids.add(id);
    words.add(s.word);
    if (u !== null) {
      check(Number.isInteger(u) && u >= 1 && u <= 796 && !priorRanks.has(u), 'UCF drift');
      priorRanks.add(u);
    }
    if (canonical) {
      check(Number.isInteger(n) && n >= 1 && n <= 512 &&
        id === 'RV-' + String(n).padStart(3,'0') && t === level(n) && !retired.has(id),
        'Teaching drift');
      roots.push({...s,id,rank:n,stage:t,candidate_rank:s.rank,candidate_stage:s.stage});
    } else {
      check(n === null && t === null, 'Extension in teaching order');
      if (retired.delete(id)) continue;
    }
    const entry = {...s,id,...(canonical ? {} : {extension_id:id})};
    audit.push(entry);
    if (u !== null) earlier.push({...entry,rank:u,stage:Math.max(64, level(u))});
  }
  check(!retired.size && roots.length === 512 && priorRanks.size === 796, 'Missing identities');
  const canonical = index(roots);
  const candidate = index(audit,metadata.operator_registry,metadata.reconciliation);
  const ucf12 = index(earlier);

  function createLexicon(scope, extensions=[]) {
    check(token(scope) && Array.isArray(extensions), 'Invalid scope or pack');
    const local = index(structuredClone(extensions).map((source,i) => {
      const {id,word} = source;
      check(token(id) && typeof word === 'string' && word && word === word.trim(),
        'Invalid extension');
      return {id:scope+':'+id,extension_id:scope+':'+id,word,rank:i+1,stage:1,source};
    }));
    function search(prefix='', {stage=512, includeExtensions=false}={}) {
      check(ceilings.includes(stage),
        'Unknown teaching stage');
      const result = canonical.search(prefix,{stage,limit:512});
      return includeExtensions ? result.concat(local.search(prefix,{limit:local.size})) : result;
    }
    function analyse(text) {
      check(typeof classify === 'function', 'Classifier required');
      const tokens = classify === nativeClassify
        ? classify(text, word => teachingClasses(canonical.lookup(word)[0]?.id))
        : classify(text);
      return tokens.map(item => ({...item,roots:canonical.lookup(item.word),
        extensions:local.lookup(item.word)}));
    }
    const constrain = (text, ceiling) =>
      checkVocabulary(text, ceiling, canonical, candidate, local);
    return freeze({scope,canonical,candidate,ucf12,extensions:local,search,analyse,
      ceilings,constrain});
  }

  function bindMatrix(taxonomy, packs={}) {
    const routes = new Map(), apps = new Set(), domains = new Set();
    function five(xs) {
      check(Array.isArray(xs) && xs.length === 5, 'Invalid matrix dimension');
      return xs;
    }
    function unique(set,key) {
      check(token(key) && !set.has(key), 'Invalid or duplicate matrix name');
      set.add(key);
    }
    for (const d of five(taxonomy.domains)) {
      unique(domains,d.name);
      for (const a of five(d.categories)) {
        unique(apps,a.name);
        const service = createLexicon(a.name,Object.hasOwn(packs,a.name) ? packs[a.name] : []);
        for (const op of five(a.operations)) {
          check(token(op) && !routes.has(op), 'Invalid or duplicate operation');
          routes.set(op,service);
        }
      }
    }
    check(Object.keys(packs).every(key => apps.has(key)), 'Unknown application');
    return (app,op) => {
      const service = routes.get(op);
      check(service && service.scope === app, 'Unknown route');
      return service;
    };
  }
  return freeze({createLexicon,bindMatrix,forThink:pack=>createLexicon('think',pack),
    forCELS:pack=>createLexicon('cels',pack),forMytho:pack=>createLexicon('mytho',pack)});
}
