# ROSE-ES-006 — semantic registry (DEV)

Additive, experimental layer; no canonical lexical or morphological migration. U512 refers to either existing 512-lemma view, not 775 words in a lesson. The union has 775 stable IDs; 937 morphology forms remain linked to 24 verb lemmas and count as zero additional words.

## Evidence and annotation

`createSemanticRegistry(snapshot, evidenceText?)` constructs one record for every established ID with both view stages (null means absent). Semantic properties are separate objects with `value`, `status` and `source`. Unknown is null, never a negative classification or constraint. Editorial labels are provisional default literal senses, not universal claims. The initial curated set includes 78 animacy/agency entries, 21 verb role profiles (24 morphology-supported predicates have an explicit profile, three have no assigned role) and 17 predicates with selectional preferences. Other entries remain explicitly unknown. A polysemous lemma may require sense-level annotation later.

`transitivity` reports corpus-observed **syntactic** valency, not a verified definition of transitivity or agency. 201 identities have lexical VERB evidence; AUX-only observations are retained independently without claiming lexical valency. The committed observation file contains 313 lemma/source rows. Data ingestion validates IDs, field ranges, source labels and uniqueness; the committed file's SHA-256 is pinned in the test. External callers must verify the source/file provenance before trusting supplied observations; passing arbitrary TSV is not an authentication mechanism. If no TSV is supplied, observations remain unknown, including when the clause engine uses the editorial registry.

| Field | Interpretation |
|---|---|
| animacy, entity_class | Typical literal animate/inanimate, human/animal/inanimate |
| agency | Potential agent or normally nonagentive; not a claim about actual event participants |
| transitivity | Per-source counts of lexical VERB tokens and tokens with direct obj; no obj does not prove intransitive lexical valency |
| roles | Proposed typical subject, direct object and indirect object roles (agent, patient, theme, experiencer, stimulus, possessor, content, recipient); not automatically assigned to every construction |
| selection | Defeasible animate subject / food object preferences; no hard inference from unknowns |

## Corpus provenance and reproducibility

Both exact r2.19 test files were retrieved through GitHub and their returned blob IDs matched earlier source pins:

- Written: [AnCora test](https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/es_ancora-ud-test.conllu), blob `e9ddfb7156f98e178eb7034cce3811d3acf08f76`, CC BY 4.0.
- Spoken: [COSER test](https://github.com/UniversalDependencies/UD_Spanish-COSER/blob/r2.19/es_coser-ud-test.conllu), blob `142567692fa5254a988164056c5139172c16c1b5`, CC BY-SA 4.0.

Aggregate integer-ID rows only; normalize lemma NFC/lowercase; match stable lemma strings; count VERB and AUX separately. For each VERB count a relation at most once if an immediate dependent has the basic UD relation obj, iobj, nsubj, csubj, obl, ccomp or xcomp (subtypes collapsed). Counts can overlap; absent explicit object may be omission, ellipsis, an annotation consequence or an intransitive sense. No semantic roles inferred from syntactic relations. No source sentences stored. Observation rows omit unobserved lemma/source pairs. SHA-256: `ab80aab1c6c982c8b17e6d814e8c7bba45f0c9d55b7ba685226a4277ff70764f`.

Rebuild with original files:
```sh
node rose-es/build-semantics.mjs ancora.conllu coser.conllu > /tmp/observations.tsv
cmp /tmp/observations.tsv rose-es/semantic-data/observations.tsv
node rose-es/test-semantics.mjs
```

The builder checks both Git blob hashes before processing. Hosted tests are offline, use the pinned aggregate and synthetic CoNLL-U tests, and check count consistency with existing frequency data; hosted CI does not re-download source corpora. Derived aggregate CC BY-SA 4.0; code GPL-3.0-only. See [licence](semantic-data/license.md).

## Integration with compound engine

The previous hardcoded semantic sets now delegate to the ID-keyed registry. Existing semantic finding codes and clause API remain compatible; findings include editorial provenance. No rank/ID changes, no inference from contextual pronouns/clitics, unknown referents or implied subjects, no unsupported embedded/modal role assignments. Current scoring uses the finite predicate and the core parser's overt subject/object IDs; no unrestricted sense disambiguation. Personal relatives continue to require a curated human antecedent. The grammar itself remains bounded.

- off: retain all grammatical readings without semantic scores.
- rank (default): retain all readings and order by provisional penalty; tied readings remain ambiguous.
- strict: explicit experimental option; preserve excluded readings and report conflict, not ungrammaticality.

## Controlled six-order benchmark

Four designed scenarios (child / book purchase; child / bread eating; two human participants seeing; metonymic city buying a house), each rendered in SVO, SOV, VSO, VOS, OVS and OSV, with matching clitic for fronted objects. 24 prompts × 2 views × 7 U ceilings × 3 policies = 1,008 evaluations. Gold is the intended subject ID and constituent order, not an assertion that alternate readings are impossible. U-stage gating checked before semantic filtering. Metrics below use conversation U512 only:

| Policy | Gold retained | Unique best gold | Tied best gold | Gold excluded |
|---|---:|---:|---:|---:|
| off | 24/24 | 8 | 16 | 0 |
| rank | 24/24 | 16 | 8 | 0 |
| strict | 18/24 | 14 | 4 | 6 |

Strict excludes all six metonymic statements: a deliberate counterexample to treating literal selectional preferences as grammatical rules. Ranking improves unique best on this designed test without rejecting the intended reading. It is **not** an independent natural-language accuracy estimate. Corpus counts and synthetic prompts are different evidence classes; these same corpus splits informed lexical development. Independent linguistic review, sense-level properties, broader morphology, genuine held-out annotated examples and discourse-level referent handling remain outstanding. CELS can consume the registry by stable ID, but should not grade a student wrong solely because of a semantic penalty; no CELS consumer migration in this phase.
