# ROSE-ES-005 · compound clauses and provisional semantic constraints
DEV proposal 0.5.0 · 2026-12-29 · continuation of draft PR #7.

## Identity and scope

No new lexical or canonical morphological IDs. ROSE-ES-001/002's 775
registered identities, 937 existing form records, both U512 progressions
and their hashes are unchanged. The new layer consumes the earlier
createSentenceEngine; single-clause clients may continue to use that API.
The core gains additive subject/object token indices and object_lemma_id
plus explicit parser modes for embedded indicative/subjunctive and selected
clausal-complement gaps. Default core mode remains indicative with no gap.
All feature annotations are provisional teaching metadata, not independent
vocabulary. Existing source and corpus licensing remains as documented.

The compound parser supports one or two finite clauses, at most 24 words
and 360 characters (each underlying clause retains its 12-word limit).
A single comma may delimit an initial adjunct or appear before a postposed
coordination/adjunct connective. Relative clauses are restrictive and
comma-free. No nested clause trees, arbitrary chains or embedded/compound
questions. An analysis cap of 256 candidates yields unsupported (never a
partial verdict). Only known forms and bounded frames pass.

## Constructions

| Kind | Connectives | Examples |
| --- | --- | --- |
| Coordination | y, o, pero, ni | Es él y es ella; Como o trabajo; No como ni trabajo |
| Adverbial subordinate | porque, aunque, cuando, mientras, si | Como porque trabajo; Si vienes, como; Cuando vengas, como |
| Content complement | que after decir, saber, ver; querer + que | Digo que viene; Quiero que vengas |
| Embedded polar complement | si after saber, preguntar | Sé si vienes |
| Restrictive relative | que; a quien/quienes (personal object) | El libro que compra el niño es nuevo; El niño a quien ve la mujer trabaja |

All connectives refer to the existing lexical IDs. Que as complementizer
and relative pronoun has the same ID but distinct grammatical roles.
Unaccented quien and its curated plural quienes share quien; interrogative
quién remains a different existing ID. Personal-a relatives use a + quien,
not a fused new word. Personal-a relatives are limited to curated human
antecedents and direct objects of ver, querer and llevar. Relative que
tests both subject-gap and direct-object-gap readings against the existing
parser and explicit antecedent NP. It must be an overt contiguous
determiner/noun (optional adjective) in a matrix subject/object position.
For gap validation the antecedent is temporarily supplied to the dependent
parser; emitted tokens contain the antecedent only at its actual surface
position, with a relative_gap reference and virtual_subject/virtual_object
flag. This preserves agreement, role and stage evidence without inventing
a second word. Relative object clitic doubling is deferred.

Ni is restricted to first-clause explicit negation followed by an unnegated
surface clause; effective_negative marks the inherited polarity of the
second clause. The parser doesn't add a synthetic no lemma.
Indicative complements of decir/saber/ver and subjunctive complements of
querer are an explicit bounded mood rule; directive decir, non-factive
exceptions, reported/indirect questions other than selected si, and full
sequence of tenses are not modeled. Cuando and aunque allow supported
indicative or present-subjunctive forms; si condition rejects future and
conditional morphology (not a rule for embedded polar si). No general
tense consistency or temporal inference is asserted.

## Semantic policy and contextual resolution

Three selectable modes:
- off: grammatical candidates only.
- rank (default): attach inspectable provisional findings and sort by
  number of findings. Do not silently remove any in-view grammatical reading;
  multiple readings remain ambiguous.
- strict: exclude in-view analyses with a finding, retain these in
  semantic_excluded, and return semantic-conflict if none remain. This is a
  CELS exercise policy, not a universal statement of grammaticality.

Current findings: inanimate-agent (selected agentive verbs with a known
inanimate nominal subject); nonfood-object (comer + curated nonfood/human
nominal object). Unknown referents and unmodelled verbs get no penalty;
no inferred subject or complement is invented. Personification,
metaphorical readings, coercion and world knowledge are not modeled.
These are manually curated, narrow hypotheses, not a validated ontology or
corpus-derived sense classification. Semantic findings retain clause label,
role, existing lemma ID and verb lemma ID. Every finding costs one point,
not a probability. Ties remain ambiguous. Semantic selection never changes
lexical membership or morphology.

Example: El libro que compra el niño es nuevo is structurally ambiguous:
book as buyer vs child as buyer. rank retains both and prefers the latter;
strict excludes the inanimate-agent reading while preserving the exclusion
for inspection. Compra el libro el niño y trabajo similarly retains
competing VSO/VOS readings. User-supplied context.subject_lemma_id or
context.word_order can constrain an actual matrix subject, and
dependent_context permits separate context for the dependent clause.
All six nominal orders are inherited; OVS/OSV/SOV require the resumptive
clitic rule of ROSE-ES-004. No general free permutation.

## Interface

```js
import {createClauseEngine} from './clauses.mjs';
const engine = createClauseEngine({baseline,extensions,conversation});
engine.analyze('Es él y es ella',{view:'conversation',ceiling:8});
engine.analyze('Quiero que vengas',{ceiling:64});
engine.analyze('El libro que compra el niño es nuevo',{semantic:'strict'});
```

Schema rose-es/clauses/1, options view/ceiling as before, semantic,
context (matrix or first conjunct), dependent_context (second conjunct or
subordinate). engine.single exposes the unchanged default single-clause API
and constructor. No schema change to rose-es/sentence/1 other than
additive role metadata; the explicit embedded parser modes are intended for
the compound layer, not standalone grammaticality verdicts.

Each compound analysis reports kind, relation, clause records (label,
role indices, subject metadata, main form ID, mood, order, polarity), real
tokens ordered by original orthographic position (including attached
segments), connector role, relative_gap, distinct lemma IDs/count,
out-of-view evidence and semantic findings/penalty. Clause labels matrix
and dependent also identify the first/second conjunct. For fronted
subordinates tokens remain in original order. Stage exclusion is performed
on the union of real lexical IDs; a dependent's higher ceiling cannot be
hidden by the matrix's lower ceiling. Outside-vocabulary readings are
retained separately, and semantic filtering is applied only to in-view
readings. No hidden level-specific semantic relaxation.

Statuses accepted, ambiguous, rejected, unsupported, outside-vocabulary
plus semantic-conflict. The bounded rejection status is not proof that
a natural Spanish utterance is ungrammatical. No CELS consumer edits or
learner record changes. Human review is required before scoring learner
answers against strict policy.

## Validation

```sh
node rose-es/test.mjs
node rose-es/test-conversation.mjs
node rose-es/test-sentence.mjs
node rose-es/test-sentence-004.mjs
node rose-es/test-clauses.mjs
```

68 new fixtures × 2 views × 7 U8–U512 ceilings = 952 cross-view/stage
evaluations, plus default runs and 84 additional strict-context order
evaluations (six orders × two views × seven ceilings). Tests cover mood,
connective identity, antecedent agreement, relative gap roles, token
coverage, fused segments, lexical stage exclusion, context, ambiguity,
rank/off/strict policies, negative polarity and malformed/unsupported
input. Previous 52+93 sentence fixtures and source/morphology regression
suites remain in CI. The original datasets and morphology file are
unchanged. Independent linguistic/semantic review and physical browser/
CELS acceptance remain pending. No merge or deployment.
