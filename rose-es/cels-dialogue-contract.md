# CELS conversational assessment contract · DEV

Extends [the lexical conversation contract](cels-conversation-contract.md) without modifying a CELS repository or learner data.

## Request and provenance

CELS owns the exercise, translations, learner session, consent, assessment decision, scheduling and remediation. Load a trusted pinned ROSE snapshot and record the existing order profile, U ceiling, lexical/morphology revision and dialogue schema. Call `createDialogueEngine(snapshot).analyze(turns,{view,ceiling})` with opaque exercise-local speaker/addressee IDs; do not include real personal identifiers. Set explicit address mode when a prompt requires formal Spanish. No network, persistence or learner record writes are performed by ROSE.

## Feedback

`assessDialogue(result, turnIndex)` returns `cels/rose-es-dialogue-feedback/1`:

| Field | Meaning |
|---|---|
| turn_index | Actual response turn |
| grammar | In-context turn status |
| standalone_grammar | Underlying clause parser status, which may be rejected for a licensed fragment |
| assessment | review-required or unassessed; never pass/fail or mastery |
| reason | Heuristic-context-not-a-grade or blocked/unsupported status |
| alternatives | Deduplicated analysis index, construction type, real lemma IDs, response relation and unresolved-reference flag per admissible path |
| lemma_ids | Diagnostic union of real visible lemma IDs; no automatic acquisition credit |

For blocked/unsupported dialogue, feedback is unassessed with no grade or credited lemma IDs, even if an earlier turn parsed. CELS can separately assess prior complete turns using the normal sentence contract. A licensed fragment must not be treated as an independent full-sentence error just because standalone grammar rejects it. Preserve grammar, stage, dialogue relevance and reference ambiguity as separate axes.

### Grading contract

A human-reviewed exercise specifies expected response role, allowable lemma IDs/feature structures, speaker perspective and acceptable alternatives. Check actual surface IDs against those rules, not a virtual reconstructed verb, relative gap or antecedent ID. A tense or conjugation is a form of an established lemma, never an extra learned word. Count distinct actual visible stable lemma IDs per chosen reading; the union across alternatives is diagnostic only. Preserve same identity across news/conversation views. Do not infer CEFR level or acquisition from heuristic scores.

Responses labelled predicate-compatible, polar-ellipsis or wh-ellipsis are compatibility evidence only, not certified correct. A not-established or polarity-unresolved relation may merit clarification or an alternative valid response. A tied path or unresolved reference must not automatically be a learner error. If grammar is outside-vocabulary/unsupported, record unassessed rather than incorrectly lowering competency or scheduling a failed review. CELS may show the visible response, selected lemma/form features and a plain explanation; separate optional context prompts from grading.

No migration, record writing, deployment or CELS consumer changes in ES-008. Review provenance, accessibility, language/dialect coverage, privacy and independent linguistic acceptance before consumer integration.
