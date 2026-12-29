# ROSE-ES-008 — constrained dialogue (DEV)

Additive to the existing sentence, clause and discourse engines. The shared reference kernel supports dialogue mode without changing the ES-007 fixed-speaker public interface. No lexical, morphology, semantic-data or rank changes. Both U512 views remain 512 distinct lemmas, their union 775, with 937 linked verb forms and zero extra words.

## API and operational limits

`createDialogueEngine(snapshot).analyze(turns,{view:'conversation',ceiling:512})`

Turns are objects with explicit stable, opaque participant IDs, e.g.:

```js
[
 {speaker:'a',addressee:'b',text:'¿Qué comes?'},
 {speaker:'b',addressee:'a',text:'Pan'}
]
```

Optional `address:'formal'|'informal'` (default informal). Two participants, one to six pre-segmented turns, three-sentence reference horizon, at most 256 paths. IDs must be lowercase alphanumeric with allowed hyphen/underscore, distinct per turn. No personal information inferred; plural groups are speaker/addressee-relative placeholders, not claims about group membership. Explicit usted is the current addressee, not a separate person. Formal implicit third person has a formal-address alternative alongside ordinary third-person/unknown readings. Reflexive and deictic links use identity across a perspective switch. A path limit returns unsupported with no partial preferred verdict. The engine is stateless across invocations.

The result schema `rose-es/dialogue/1` contains view/ceiling, per-turn standalone grammatical diagnostics, real-token analyses, any out-of-view fragments, ranked paths with clause-labelled steps and referents, response relations, any pending question, excluded context paths, and a noncalibrated score margin. No automatic learner judgment. All complete-sentence readings come from the existing clause parser. Relative connectors preserve their established lemma identity; a gap links to an actual antecedent and contributes no extra lexical identity.

## Conversation and ellipsis

- An immediately following turn from the addressed participant may answer the open question. Full replies check verb lemma, tense, actor, object/topic compatibility and the expected answer slot. A lexical object match is topical evidence, not proof of coreference or truth. Matching negative wh polarity is required. New questions replace the pending question; unrelated full grammatical replies are marked not-established, not made ungrammatical.
- Bare sí/no is licensed by a polar question only. For positive questions, sí/no indicates a positive/negative answer; negative questions retain unresolved particle polarity. Both particles use existing lemma IDs and stage gates (sí is conversation-only in the current snapshots).
- Short, one-to-three-word affirmative wh fragments may fill subject (e.g. El niño or Yo), object/choice (Pan), location (Aquí or En casa) or time (Hoy). A temporary full sentence using the existing verb paradigm and the answerer's perspective must pass the existing grammar. Only actual visible fragment tokens and lemmas are returned/countable. The recovered verb is labelled `virtual_verb:true` with `response.virtual_form_id`; no virtual word is added to vocabulary counts.
- Personal-object, reason/manner, negative wh fragments and complex clitic/nonfinite question reconstruction are not supported. Combined particle-plus-utterance replies are not a new grammatical feature. No arbitrary free-text conversation or factual entailment judgments.
- Invalid grammar, unsupported standalone material without a licensed response or out-of-view vocabulary blocks the turn and the ranked dialogue. Out-of-view fragments remain visible as such; previous incompatible question paths are recorded instead of silently pruned. An unresolved/ambiguous response is not equivalent to incorrect grammar.

## Compound references

Both matrix and dependent clauses are now processed in dialogue mode. Initial adjuncts are processed in surface order; relatives process matrix antecedents first, then bind a subject/object gap using the existing relative-gap record and visible connector. A prior local mention can inform an implicit subordinate subject when agreement permits. Later same-turn nominal mentions are not eligible as ordinary antecedents. Alternative relative roles, subject switches and external references remain possible. This is discourse mention tracking, not assertion of facts: question, conditional and complement mentions need not exist in the real world. Existential pivots, copular predicate pronouns and full nonfinite argument structures remain deferred. Arbitrary nested clauses, cataphora, event anaphora and same-noun entity merging are outside scope.

Confidence is inherited heuristic scoring plus two points for a compatible reply; no probabilities, semantic exclusion or grade. A unique preferred path is not proof of intent. Open questions, incompatible responses, deferred references and unreconciled negative-particle polarity remain visible. Clause and lexical tests remain unchanged.

## Testing

44 designed dialogue scenarios × two views × seven ceilings = 616 matrix evaluations, plus targeted formal-address, stage, fragment identity, clause origin, CELS feedback and malformed input checks. Includes low-ceiling gating, pronoun/deictic switching, direct/clitic references, polar and wh answers, negative and wrong-slot replies, local subordinate and relative references, same-gender ambiguity, and explicit resource limits. Many early ceilings deliberately block later-stage vocabulary; these are gating tests, not successful dialogue resolutions. Synthetic regression fixtures do not establish natural conversational accuracy. Independent linguistic review and held-out evaluation remain required.
