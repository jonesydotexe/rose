# ROSE-AR-001 · Modern Standard Arabic

Status: proposed v1 contract. Start with the [offline alphabet](ROSE-AR-Alphabet.html).
This milestone specifies the adapter. It supplies no production vocabulary, scoring engine or migration.

## Boundary

Give Arabic its own versioned pack (rose-ar/1, locale ar, register MSA).
The reader validates the pack, builds local indexes, then offers read-only lesson,
lookup and analysis results to the workbench. Keep progress outside the pack.
No writes to English or Spanish data, ranks, aliases, classifiers or defaults.
Do not require PR #5. If adopted, consume its approved registry through a
read-only bridge. Never insert Arabic rows into the frozen ROSE-002 crosswalk.
An Arabic morphological root is distinct from a ROSE lexical identity.

## Data contract

Each pack carries schema, positive integer revision, source citations, review
status (draft or reviewed), and these collections. IDs are opaque within their
typed namespace. Reserve retired IDs forever. Reject duplicate IDs, broken
references, unknown versions or incompatible revisions before replacing a pack.

| Collection | Required fields and meaning |
| --- | --- |
| roots | id, ordered radicals. Support more than three radicals. |
| lemmas | id, citation, part of speech, nullable rootId, gloss, status |
| forms | id, lemmaId, vocalised surface, feature bundle, optional pattern |
| senses | id, lemmaId, meaning, reviewed links to target language, ID, revision and relation (exact, broader, narrower, contextual). Empty links are valid. |
| teaching | rank, lemmaId. Unique active ranks and unique lemma IDs. |
| exercises | id, track, prerequisites, prompt, accepted form or analysis IDs, marking mode |
| attempts | Separate local log of exercise ID, pack revision, timestamp, raw answer, assessed dimensions and review outcome. No photos by default. |

For finite verbs specify aspect, voice, person, number and gender where
applicable, plus mood for imperfect forms. Distinguish unknown from
inapplicable. Store attested irregular forms explicitly. Never generate a
translation by matching ranks. A candidate English link for أنا is RV-005
under the proposed crosswalk. Both أنتَ and أنتِ require gender context
when linked to English “you”. Spanish links need independent review.

## Teaching sequence

U1, U2, U4, U8, U16, U32, U64, U128, U256 and U512 are cumulative
ceilings on local teaching rank. A complete stage needs every rank through
its ceiling. Count each teaching entry once regardless of inflections.
Track radicals, senses and surface forms separately. Changing rank requires
a reviewed revision. Preserve past attempts by ID and revision.

| Proposed rank | Local ID | Citation | Gloss |
| --- | --- | --- | --- |
| 1 | AR-L001 | أَنَا | I |
| 2 | AR-L002 | أَنْتَ | you, masculine singular |
| 3 | AR-L003 | أَنْتِ | you, feminine singular |
| 4 | AR-L004 | هُوَ | he |
| 5 | AR-L005 | هِيَ | she |
| 6 | AR-L006 | كَتَبَ | write |
| 7 | AR-L007 | قَرَأَ | read |
| 8 | AR-L008 | كِتَاب | book |

Treat the two second-person pronouns as separate teaching headwords.
Verb citations use third-person masculine singular perfect. Noun citations
omit inflectional endings. AR-L006 and AR-L008 share ك ت ب but remain distinct.

## Adapter behaviour

- lesson(stage) returns copies in teaching order or an explicit incomplete-stage error.
- lookup(text, mode) returns all matching form IDs with lemma and features.
  Preserve original input. Use NFC for comparison. Strict mode retains marks.
  Guided mode accepts omitted short vowels but checks supplied marks.
  Bare search ignores vowel marks, tanwin, sukun and shadda for retrieval only.
  Never fold hamza seats, ta marbuta or alif maqsura into other letters.
- analyse(tokens, context) retains alternatives and explains agreement filters.
  With no context تَكْتُبُ permits second-person masculine singular and
  third-person feminine singular active indicative readings. In the simple
  subject–verb exercise أَنْتَ selects the former and هِيَ the latter.
  أَنْتِ requires تَكْتُبِينَ here. Report conflicts without silently correcting.
  Do not assume English word order or force a present-tense copula.
- Render Arabic runs right to left in logical Unicode order. Isolate IDs and
  transliterations. Use ordinary letters, never presentation forms as data.
  Display connectors in the chart are illustrative only.

## Learning and acceptance

AR-S teaches Naskh formation and joining. AR-P pairs sounds with marks.
AR-U introduces headwords. AR-M relates forms to lemmas and roots.
AR-G checks agreement and sentence interpretation. Track recognition,
independent writing and comprehension separately. Advance each skill from
fully marked to partially marked to bare prompts by explicit learner choice.
Handwriting review records shape, dots, joins, baseline and vowel placement
separately. A typed match cannot certify handwriting.

1. AR-002 must cover 28 letters. Isolated, initial, medial and final mean
   neither join, left only, both and right only respectively. ا د ذ ر ز و
   permit only isolated and final. Verify 100 available cells and 12 gaps.
   Test enlargement, wraparound, exit and RTL shaping on a phone and desktop.
2. AR-003 must return eight U8 entries, preserve both readings above, reject
   incorrect agreement and distinguish أَنْتَ from أَنْتِ in strict mode.
   Bare أنت must retrieve both. Reject dangling references and rank reuse.
3. Before integration, compare English and Spanish lesson IDs, order and lookup
   results with Arabic disabled and enabled against identical pinned inputs.
   Block integration if either baseline is missing or changes.
