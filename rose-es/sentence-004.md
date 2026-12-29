# ROSE-ES-004 · interrogatives, clitics and constituent order
DEV proposal 0.4.0 · 2026-12-29 · continuation of draft PR #7.

## Preserved identity contract
No lexical dataset, stage, registry ID or canonical verb-form ID is edited. The
775 existing lemmas and 937 linked forms (24 verbs) remain unchanged. New
surface annotations are local grammatical interpretations, not new canonical
entries. Distinct lemma count continues to count IDs, not inflections or
occurrences; a clitic is an overt token which can refer to an already counted
lemma (Yo me veo: two distinct IDs; yo and me both map to yo). An attached
clitic and infinitive occupy one orthographic token but two lemma-bearing
segments (puedo verlo: poder, ver, él). No inferred subject adds a lemma.

AnCora r2.19 test source was re-read through GitHub at blob
e9ddfb7156f98e178eb7034cce3811d3acf08f76. Observed PRON surface→lemma
counts: me→yo 29, nos→yo 38, te→tú 2, se→él 620, lo→él 201, la→él 22,
los→él 14, las→él 7, le→él 97, les→él 17. Determiner la/los/las remain
separate analyses mapped to el. Os→tú is a curated es-ES paradigm variant,
not an observed count in this sample. All mappings use existing IDs.
Query source: https://github.com/UniversalDependencies/UD_Spanish-AnCora/blob/r2.19/es_ancora-ud-test.conllu.
Attribution and licence remain as in ROSE-ES-001/002.

## Questions
Paired ¿...? required for an interrogative; punctuation adds no vocabulary.
Polar questions allow the same bounded clause patterns. Initial accented
qué, quién/quiénes, cuál/cuáles, dónde, cuándo, cómo, por qué and a
quién/quiénes use existing lemma IDs; unaccented que is not silently treated
as qué. Supported wh-gap patterns: direct object, selected copular predicate,
singular/plural interrogative subject, location, time, manner and reason,
personal-a object on selected verbs, and selected dative questions including
matching le/les. Wh-governed roles and gaps remain explicit, not arbitrary
movement or a semantic answer generator. Some grammatically legitimate
questions are not in the bounded model.

## Clitics and reflexive/pronominal readings
The single proclitic slot follows optional preverbal no; selected two-clitic
clusters place the first dative/reflexive before the third-person accusative
lo/la/los/las. Reject le lo, lo me, misplaced negation, and double attachment.
Personal reflexive agreement checks the finite subject slot: me 1sg, te 2sg,
nos 1pl, os 2pl, se 3sg/3pl (including usted/ustedes). Direct/dative
personal clitics are not silently interpreted as reflexive when person/number
differs. Selected transitive reflexive and reflexive-dative frames and bare
pronominal ir/venir are distinct readings. Se in se lo da may be dative
substitute (recipient number unknown) or reflexive dative, not a new word.
Only selected lexical verb frames; no general implicit/passive se,
reciprocal detection, leísmo variation or unrestricted valency.

Supported climbing: one/two compatible proclitics before a selected finite
modal, perfect haber or progressive estar, validated against the nonfinite
verb's frame. Single attached clitic on an existing modal-complement
infinitive, e.g. puedo verlo, quiero irme. Preserve existing infinitive form
ID and separate pronoun ID; surface components carry shared token_index,
segment_index 0/1 and orthographic_surface. No gerund enclitic accent
synthesis, imperative enclisis, multiple attached clitics, compound
attachment, or full clitic doubling. No morphology table was expanded.

## Constituent order
SVO, VSO and VOS are available for curated transitive structures; nominal
subject/object roles are not inferred from plausibility. Marked OSV, OVS,
SOV require a definite fronted object and matching resumptive accusative
gender/number, e.g. el libro lo compra el niño (OVS). The subject can
follow the main verb or complement in selected non-copular clauses. VSO/VOS
and topic interpretations remain ambiguous if both NPs permit agreement.
No general free permutation; punctuation commas, scrambling outside these
patterns and semantic animacy/selectional constraints remain unmodelled.
word_order describes explicit nominal/topic constituents (not a clitic's
linear position; wh direct object is counted as O). Other orders omit
unexpressed constituents. The engine may accept an implausible but formally
compatible phrase, e.g. el libro compra el niño as SVO. Do not present this
as a semantic fluency score.

## API (additive to rose-es/sentence/1)
Existing createSentenceEngine/analyze/construct signatures remain.
New analysis fields: clause_type, question_role (polar or wh category,
null for declarative), word_order, subject_lemma_id; clitic tokens gain
clitic_reading and clitic_case, substitution may expose recipient_number
null. Attached segments share token_index. Existing tokens are sorted
in surface order. CELS renderers should group tokens by token_index and
display orthographic_surface once. For explicit context, pass
subject_lemma_id (must match an overt subject), word_order, or
clitic_reading (direct, dative, reflexive, pronominal). These filter
candidate readings, never rewrite surface facts. Existing subject_slot,
gender, verb_lemma_id and tense filters still work. Context does not
override grammar or U membership. A caller-supplied reading is not
automatic pragmatic resolution.
construct optionally accepts clitics (0–2 validated surfaces) and question
(boolean) in addition to the previous fields. A constructed utterance is
accepted only if the selected main form ID participates in an in-view parse.
No generated canonical IDs and no CELS consumer changes.

## Validation
Run from repo root:
```sh
node rose-es/test.mjs
node rose-es/test-conversation.mjs
node rose-es/test-sentence.mjs
node rose-es/test-sentence-004.mjs
```
93 new fixtures crossed with both vocabulary views and the seven U8–U512
ceilings (1,302 cross-view/stage evaluations), plus default runs, context
and construction assertions; previous 52 fixtures retained, with the
formerly unsupported ¿Comes? expectation intentionally changed to accepted.
Check IDs/form relations, ambiguity, all six nominal word orders, clitic
segments and exact stage violations. Existing source hashes and original
form-record digest remain pinned by the regression suites.

Independent linguistic review and CELS learner/browser acceptance remain
pending. All constraints are provisional teaching choices; rejected means
no parse in this model, not proof of ungrammatical Spanish. No merge or
deployment.
