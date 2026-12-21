# ROSE-005 · English grammatical analysis

The default service created in ROSE-004 now includes an offline analyser.
Call service.forThink().analyse(text) for registry-aware analysis. A supplied
classifier still overrides the default. Standalone classify(text) from
core/lexical/analyser.mjs runs only the small English rule dictionary
adapted from AnthroSoftware apps/think/core/rose/rcca.mjs.

Each token retains its original word and half-open UTF-16 offset and end.
Use the class and label alongside colour. Show candidates and reason for
ambiguous tokens. Unknown and ambiguous tokens have null class and colour.
The status values lexical and contextual describe how a selection was made.
Provisional marks fallback readings from the English RV table. Only the
registry-aware path uses that table. Extension names confer no grammar.

The proposed table covers all 512 IDs. A single reading describes the
current inventory and does not establish that no other sense exists.
On the private teaching sequence, 327 isolated roots received a single
reading and 185 remained ambiguous. These counts measure coverage only.
The fallback requires linguistic review before adoption. Rules inspect
immediate neighbours within a line and may misread distant context.
For example, isolated can remains ambiguous, the can suggests an entity,
and I can work suggests modality. No change to EXP-034 or word order policy.

Run node tools/test_analyser.mjs and the ROSE-004 service tests. Keep the
licensed input review separate from the public synthetic fixture.
