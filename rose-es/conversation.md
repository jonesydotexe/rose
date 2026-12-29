# ROSE-ES-002 · Conversation-oriented progression
DEV proposal 0.2.0 · 2026-12-29 · continuation of draft PR #7.

## Identity governance
The 512 AnCora identities, their original corpus ranks and stages and every byte of the ROSE-ES-001 TSV remain unchanged (Git blob abc919a0889ead1991ae7d7b10e23224bda85901; SHA-256 6608b2665f9da6ba343b1e33f4d903121301e4c3d4d379b28a697b6e7331fc3a). The conversation progression is a separate view. It selects 249 existing lemmas and 263 genuinely new corpus-annotated lemma spellings. The initial proposed extension allocation is ES-L0513–ES-L0775 in ascending code point spelling order, frozen in extensions.tsv. Future ranking revisions must reuse those IDs, never reassign or recycle them. The combined registry has 775 identities; neither learning view has more than 512 targets. No prior ID is retired or displaced from its original view. No English RV/UCF or Arabic data is touched.

## Corpus evidence and provenance

| Field | Spoken | Written |
| --- | --- | --- |
| Corpus | UD Spanish-COSER r2.19 test | UD Spanish-AnCora r2.19 test |
| Genre | Rural spoken interviews/transcription | News |
| Git blob | 142567692fa5254a988164056c5139172c16c1b5 | e9ddfb7156f98e178eb7034cce3811d3acf08f76 |
| Integer-ID rows | 8,073 | 53,622 |
| Eligible tokens | 6,274 | 42,173 |
| Excluded rows | 1,799 | 11,449 |
| Distinct eligible lemmas | 930 | 5,195 |
| Licence | CC BY-SA 4.0 | CC BY 4.0 |

Sources: [COSER treebank](https://universaldependencies.org/treebanks/es_coser/index.html), [pinned corpus](https://github.com/UniversalDependencies/UD_Spanish-COSER/blob/r2.19/es_coser-ud-test.conllu), [licence](https://github.com/UniversalDependencies/UD_Spanish-COSER/blob/r2.19/LICENSE.txt); [AnCora treebank](https://universaldependencies.org/treebanks/es_ancora/index.html), [pinned corpus](https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/es_ancora-ud-test.conllu), [licence](https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/LICENSE.txt).
Attribution: Johnatan E. Bonilla, COSER-UD, Daniel Zeman guidelines consulting; Fernández-Ordóñez, I. (ed.), Corpus Oral y Sonoro del Español Rural (2005–present); Taulé, M., M.A. Martí, M. Recasens (2008), *AnCora: Multilevel Annotated Corpora for Catalan and Spanish*, LREC, Marrakesh; UD contributors Héctor Martínez Alonso and Daniel Zeman. Combined derived TSVs are CC BY-SA 4.0; code remains GPL-3.0. No original sentences redistributed.

Both source files were retrieved through GitHub, and their UTF-8 Git blob hashes independently matched the pins. The same ROSE-ES-001 filter counts integer-ID rows (not fused wrappers/empty nodes), preserves accents and ñ, groups by NFC lowercase lemma, restricts to the existing eligible POS and alphabet, and aggregates POS without inflating identity counts. The union is 5,570 eligible spellings. Each corpus rank is its own descending count with spelling tie-break, including ranks beyond 512; missing count=0 and rank blank. Zero denotes absent among eligible rows in this sample, not absent from Spanish.

## Ranking policy
For each lemma, score = 0.7 × spoken_count/6274 + 0.3 × written_count/42173. Store the exact integer numerator 7 × spoken_count × 42173 + 3 × written_count × 6274, avoiding rounding. The denominator is 10 × 6274 × 42173. Sort descending score, then ascending Unicode code point spelling. Keep the full raw blend rank distinct from the conversation lesson rank. The weights are a **provisional design decision**, not a learned or validated educational optimum; normalization prevents the larger news split overwhelming the smaller spoken sample. Raw U512 sensitivity: 440 of the 70/30 top 512 also occur with 50/50, and 472 with 90/10 (before holds).

Eight explicit holds in HOLD (build-conversation.mjs): brum, mm (transcription sounds); dicer, enrazao (unreviewed variants); vaya, salve (homographic inflected/interjection distinction); apretado, enterrado (participial adjective lexicalisation). No source counts are reassigned or pooled. The raw blend ranks remain inspectable in the derived file; a hold creates a gap, not a modified frequency. Select first 512 non-held lemmas. Genuine lexical noun/adjective homographs (e.g. vino as a noun vs venir's preterite, or ganado as livestock vs ganar participle) may retain independently attested lexical identities; generated conjugations never allocate IDs. Such senses need explicit CELS prompts. Existing historical headwords are not rewritten. Hold list is editorial and needs review. This is a corpus-driven conversation **candidate**; rural topics, disfluencies, and small-sample effects remain. No claim of universal spoken frequency or optimized acquisition order.

## Measured coverage
The table is in-sample eligible token coverage, not a held-out learner comprehension measure.

| Ceiling | Spoken occurrences | Written occurrences |
| --- | ---: | ---: |
| U1 | 425 | 5960 |
| U2 | 646 | 9719 |
| U4 | 1309 | 11905 |
| U8 | 2048 | 16347 |
| U16 | 2832 | 19609 |
| U32 | 3721 | 21634 |
| U64 | 4446 | 23525 |
| U128 | 4986 | 24930 |
| U256 | 5413 | 26919 |
| U512 | 5795 | 29419 |

Original news-first U512: 4,816 / 6,274 spoken (76.76%), 32,073 / 42,173 written (76.05%). Conversation U512: 5,795 / 6,274 spoken (92.37%), 29,419 / 42,173 written (69.76%). Spoken coverage increases by 15.60 percentage points while written coverage decreases by 6.29 points. U8 is el, de, él, y, que, a, uno, ser; U32 now includes yo, tener, ir, tú, pues, estar, aquí, decir and sí.

## Morphology
Supported: 24 allowlisted verbs, including haber, hacer, tener, estar, decir, venir, poner, poder, ver, saber, querer, dar, salir and regular conversation verbs. Each supports five simple indicative tenses × six person/number slots (720 forms), present subjunctive × six (144), infinitive/gerund/participle (72) and one impersonal existential hay under haber (1), across 937 form records. All 150 ROSE-ES-001 form records were compared against the remote prior implementation and are byte-equivalent in JSON; CI pins their projection digest. Multiple surface matches stay explicit (fui → ser / ir); lexical noun homographs are separate from verbal analyses. Nonfinite morphology has null mood, tense, person and number, with verb_form. No participial agreement, compound tenses, imperfect subjunctive, imperatives, voseo or general irregular inference yet. Unsupported verbs return no forms. No new words arise from generating forms.

## Replay and checks
Download pinned raw corpus files separately (not in the worktree). From the repository root:
```sh
node rose-es/build-conversation.mjs /path/to/es_coser-ud-test.conllu /path/to/es_ancora-ud-test.conllu extensions > /tmp/es-ext.tsv
node rose-es/build-conversation.mjs /path/to/es_coser-ud-test.conllu /path/to/es_ancora-ud-test.conllu progression > /tmp/es-progression.tsv
cmp /tmp/es-ext.tsv rose-es/conversation-data/extensions.tsv
cmp /tmp/es-progression.tsv rose-es/conversation-data/progression.tsv
node rose-es/test.mjs
node rose-es/test-conversation.mjs
```
This importer is pinned to the initial allocation; later editions require reviewed migrations. This run verified source hashes and counted the actual retrieved CoNLL-U bytes in the tool environment. Local Node replay from those aggregate rows produced byte-identical baseline, extensions and conversation TSVs. The offline CI tests validate packaged datasets, synthetic normalization and tie cases, identity/stage/rank consistency, held records, malformed input, ambiguity, morphological keys and old-record regression. It does not fetch either corpus.

Snapshot SHA-256:
- extensions.tsv: 661c881f97b14deac9e2aa48504f193681244b5c1343018f52af1ff5fc5cf144
- progression.tsv: b5d9f86354b4e377d2d1b8337338bcf66acc980969df2536c0b7503c8cae5913

## Gates
Independent linguistic review of paradigms, dialects, lexicalised homographs, POS and hold list; larger representative contemporary urban/Latin American conversational corpora with redistribution rights and held-out comparison; CELS learner validation. This proposal does not adopt anything or modify CELS, English/Arabic, MAIN, DEV or Pages.
