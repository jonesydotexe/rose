# ROSE-004 · Offline lexical service

Import createService from core/lexical/service.mjs in an ES module with
structuredClone support. Pass a trusted JSON snapshot validated by ROSE-003
and the UTF-8 text of tools/rose-002.csv. Validate compatibility against
the last accepted snapshot before updating. The module checks joins and
rank consistency but does not authenticate or verify the two inputs.
No vocabulary is bundled. Callers control loading and storage.

```js
const service = createService(snapshot, csv, {classify})
const think = service.forThink()
const lesson = think.search('', {stage:8})
const matches = think.candidate.lookup('work')
const tokens = think.analyse('I work')
const route = service.bindMatrix(taxonomy, packs)
```

ROSE-005 supplies the default classifier. Pass Think classify to override it. With explicit null,
analyse throws and lookup still works. The service appends roots and
extension matches without altering the classifier's decisions.
The candidate index retains Think's byRank, byId, lookup, acquisition,
sector and prefix search, operators and provenance. Its acquisition uses
audit stages. Use the scope's search for teaching or ucf12 for earlier
ranks. Teaching rows use candidate sector annotations. Visual glyph fields
from the Phase 4 CSV are outside this registry and are not inferred.

Unlike the archived Phase 4 factories, supply the registry once per service.
forThink, forCELS and forMytho each accept an optional array of scoped
{id,word} records with JSON metadata. Same-word matches remain distinct.
Scope search includes them only with includeExtensions enabled.
Matrix binding rejects duplicate operations globally. It checks naming
and dimensions only. Infrastructure owns the authoritative taxonomy.
No consumer or Pages changes are included.

Run python3 -B tools/service_fixture.py | node tools/test_service.mjs
from the repository root. For private replay supply a fresh, unretired
registry v1 snapshot on stdin to the same Node test.
