# ROSE-ES-001 · Spanish lemma progression and morphology
**DEV proposal, version 0.1.0; not adopted.** 2026-12-29.

## Repository audit

* [ROSE main](https://github.com/jonesydotexe/rose/tree/3224dc29f47edcfdd957f65f488d9721c92fdc27) and [dev](https://github.com/jonesydotexe/rose/tree/0353e887f6879faa37de4f0fe0a61dbabb24f301) contain eight tracked files each; the only vocabulary is the English illustrative U8 in demo/index.html. Neither branch has a Spanish implementation or full canonical Spanish pack. main is protected.
* [Draft PR #5](https://github.com/jonesydotexe/rose/pull/5), head 510ca446085149e8faf0a4d60f28ce97fa9ae74a, contains ROSE-002–007, stable RV/UCF identities, English-specific ASCII spelling and a scoped forCELS lexical service. Its English teaching order, candidate and historical ranks are distinct. No Spanish pack was present in its tree. Do not change or import its datasets without review.
* [Draft PR #6](https://github.com/jonesydotexe/rose/pull/6), head 7d464f2075619d3539ea7100c829e523045c0ddc, is the separate Arabic workbench. Its language-prefixed milestone convention is followed here. Neither PR is a dependency of this branch.
* [CELS feature branch](https://github.com/jonesydotexe/cels/tree/58973385e4f53e804b2d1b31b3f1d2fbcd53cfc0) contains proposals/cels013/rose.js and README.md: English U1–U8 practice, canonical_id keyed history, assisted/independent/failed outcomes, optional persistence and a shared review schedule. temporal/review.toml pins the review intervals. No change to CELS is made here.
* Existing Pages archive is explicitly restricted to index.html and demo/index.html. Neither file nor the deployment workflow is changed. The new workflow only tests this directory.

Historic project labels ROSE-U-ES, ES-E, ES-Z and ES-X were not located in the inspected repository trees; their meaning and historical mappings are unresolved, not redefined. No claim is made about private archives or unpublished materials.

## Naming and identity decision

| Term | Proposed meaning |
| --- | --- |
| ROSE-ES | Spanish-language DEV workstream, following ROSE-AR naming |
| ROSE-ES-001 | This first audit / corpus / contract milestone |
| es | BCP 47 language tag; es-ES provisional paradigm locale |
| rose-es/ | Lowercase implementation directory |
| ES-L0001–ES-L0512 | Frozen Spanish lemma identities for proposal 0.1; not universal RV or UCF IDs |
| U1…U512 | Cumulative distinct lemma ceiling, not a tense/form count or competency level |

Initial identities are assigned once in this dataset's measured order. Once accepted, preserve the id-to-lemma mapping across all later frequency releases. Rank is metadata, not the permanent ID; never regenerate existing IDs or reuse retired ones. No cross-language equivalence is presumed. Future crosswalks reference both independent IDs and a sense; no implicit one-to-one translation. The earlier English U8 (be, not, to, or, i, you, it, is) is unchanged. This Spanish U8 measures frequency, not an English root translation.

## Evidence and reproducibility

Use the **test split** of UD Spanish AnCora r2.19. News genre, converted manual lemmas; not a balanced Spanish population or a learner-optimized order. Source and licence: [treebank](https://universaldependencies.org/treebanks/es_ancora/index.html), [source](https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/es_ancora-ud-test.conllu), [licence](https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/LICENSE.txt). Attribution: Taulé, M., M.A. Martí, M. Recasens (2008), *AnCora: Multilevel Annotated Corpora for Catalan and Spanish*, LREC, Marrakesh; UD contributors Héctor Martínez Alonso and Daniel Zeman. Derived counts and lemmas in data/ancora-r2.19-test.tsv are CC BY 4.0, separate from GPL-3.0 code. Only aggregate lemma counts/POS annotations are redistributed, not corpus sentences. The source content was fetched from GitHub; UTF-8 Git blob SHA-1 independently matched e9ddfb7156f98e178eb7034cce3811d3acf08f76.

Method: integer-ID CoNLL-U rows only (skip comments, empty nodes and multiword wrapper rows); count NFC lowercase lemma spelling, preserving accents and ñ. Admit ADJ, ADP, ADV, AUX, CCONJ, DET, INTJ, NOUN, PRON, SCONJ, VERB; exclude proper nouns, numerals, punctuation, symbols, unknown POS, non-single-word/non-Spanish-alphabet spellings. Use lemma spelling as acquisition identity, retaining all attested POS without inflating the word count. Aux/verb uses of the same lemma share a count. Homographic senses share a headword at this stage but will need sense IDs. Lexicalised derivations with an independent corpus lemma can be separate; inflected forms of the same lemma are not. Annotation errors and tokenisation remain limitations. Sort descending count, then ascending Unicode code-point spelling for ties. First 512 become frozen proposal IDs.

| Metric | Measured |
| --- | ---: |
| Integer-ID rows | 53,622 |
| Eligible tokens | 42,173 |
| Excluded rows | 11,449 |
| Distinct eligible lemmas | 5,195 |
| U512 eligible token occurrences | 32,073 (76.05%) |

| Ceiling | Cumulative eligible token count |
| --- | ---: |
| U1 | 5,960 |
| U2 | 9,719 |
| U4 | 12,680 |
| U8 | 17,147 |
| U16 | 20,600 |
| U32 | 22,619 |
| U64 | 24,618 |
| U128 | 26,731 |
| U256 | 29,148 |
| U512 | 32,073 |

U8: el, de, que, en, a, y, él, uno. The article forms la/los/las, for example, share el in the source. Do not confuse el with él. Values are corpus-token counts, not percentages of Spanish understood or numbers of forms learned.

Bias check: independently counted the [UD Spanish COSER r2.19 test split](https://github.com/UniversalDependencies/UD_Spanish-COSER/blob/r2.19/es_coser-ud-test.conllu) (rural spoken Spanish; CC BY-SA 4.0; Bonilla, J. E.; Fernández-Ordóñez, I., ed., COSER). Blob verified: 142567692fa5254a988164056c5139172c16c1b5. Same filter yielded 6,274 eligible tokens, 930 distinct lemmas and only 162 shared headwords in the two respective top-512 lists. No COSER text or list is redistributed. This is a register/sample divergence warning, not a validated ranking for conversation. A separate balanced conversation-first progression is a later proposal.

Replay with Node 20+ and an independently downloaded original file from the pinned source:
```sh
node rose-es/build.mjs /path/to/es_ancora-ud-test.conllu > /tmp/es-lemmas.tsv
cmp /tmp/es-lemmas.tsv rose-es/data/ancora-r2.19-test.tsv
node rose-es/test.mjs
```
The builder rejects a mismatched Git blob, checks source counts, and writes a deterministic TSV. It is an initial importer; future releases need a migration rather than silently regenerating identities. This run counted the actual fetched source using the same rank function and independently checked its blob hash. The local Node test checks all 512 resulting records and synthetic CoNLL-U, not the upstream input download. CI is network-independent after checkout and does not deploy.

## Morphology

One lemma, many forms. The morphology contract attaches inflectional features to the lemma ID: person, number, tense, mood, voice (when relevant), gender, agreement, clitics and variant locale. No generated surface form may allocate a lemma or increase a U ceiling. E.g. hablo, hablé, hablaba, hablaré, hablaría all resolve to hablar (ES-L0198); fui yields ser and ir (and potential person/context ambiguities are retained). Compound tenses are constructions referencing the auxiliary and main-verb lemmas, not new lexical identities. Derivationally distinct lexical entries require independent evidence and review.

Implemented sample: five explicit indicative tenses (present, preterite, imperfect, future, conditional) × six person/number slots × five verbs (hablar, deber, vivir, ser, ir) = 150 linked form records, **zero additional words**. es-ES uses tú/vosotros slots; usted/ustedes map to third-person agreement, voseo remains unimplemented. The sample is proposed and needs independent linguistic review. Unsupported verbs return no forms; never guess an irregular paradigm. Subsequent phases cover irregular and stem changes, orthographic alternations, nonfinite forms, subjunctive, imperatives, compounds, clitics, nominal gender/number and dialect variants. Form IDs use lemma ID + feature signature; future compatible additions preserve existing keys. Context disambiguation is an explicit analysis task, not a rank change.

## DEV gates
- Independent linguistic review and treatment of homographs, lexicalised participles and lemmatisation errors.
- Balanced, larger and independently licensed corpus comparisons; freeze agreed learner order separately from corpus rank.
- Verify historical naming and canonical Spanish datasets if supplied; no migration without reviewed crosswalk.
- Complete benchmarked morphology and CELS adapter; no automatic adoption.
- Preserve main, dev, draft workstreams and public Pages routes until explicit approval.

## ROSE-ES-002 (DEV continuation)
See [conversation progression](conversation.md) and [CELS conversation contract](cels-conversation-contract.md). The ROSE-ES-001 baseline and original form keys remain frozen; the separate 0.2 conversation view and expanded morphology are proposed additions.

## ROSE-ES-003 (DEV continuation)
See [constrained sentence engine](sentence.md) for bounded analysis and construction using unchanged lexical and morphology IDs.

## ROSE-ES-004 (DEV continuation)
See [interrogatives, clitics and constituent order](sentence-004.md). The original grammar and morphology identities remain stable; the bounded sentence grammar is extended.

## ROSE-ES-005 (DEV continuation)
See [compound clauses and provisional semantics](clauses.md). The new compound layer preserves the default single-clause API; all lexical and form IDs remain unchanged.

## ROSE-ES-006 (DEV continuation)
See [semantic registry and six-order benchmark](semantics.md). Corpus-observed dependency counts are distinct from provisional semantic properties. Both U512 views and original morphology identities remain frozen.

## ROSE-ES-007 (DEV continuation)
See [bounded discourse resolution](discourse.md). Contextual links preserve surface lemma and morphology identities; confidence is heuristic and alternatives remain visible.

## ROSE-ES-008 (DEV continuation)
See [constrained dialogue](dialogue.md) and [CELS dialogue assessment contract](cels-dialogue-contract.md). Speaker switching, licensed response fragments and compound reference links are additive; reconstructed words never affect lemma counts.
