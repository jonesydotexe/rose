# ROSE-ES-007 — bounded discourse resolution (DEV)

An additive, stateless discourse engine above the existing clause and semantic engines. No change to lexical ranking, morphology, sentence/compound grammar, or semantic evidence. Both U512 vocabulary views retain exactly 512 lemma identities; the union remains 775, with 937 linked verb forms (zero extra words).

## API and limits

`createDiscourseEngine(snapshot).analyze(sentences, {view='conversation', ceiling=512, policy='rank'})`

- Supply an array of one to six already-segmented sentences in order, in a single fixed-speaker conversational context. Each is validated independently by the existing clause engine. No automatic correction, punctuation guessing, or text segmentation.
- A rejected, unsupported or outside-vocabulary sentence blocks discourse resolution, with indexed diagnostics for every blocked sentence. No out-of-view or rejected reading can introduce a referent. `sentences` preserves the original parser results and their diagnostics; no new grammar is silently accepted.
- A discourse path selects an existing analysis index per sentence. It records reference links, antecedent lemma IDs, source token/segment indices, evidence, score delta and any deferred constructions. Each path has its own referent ledger, containing mention IDs and origin sentence/token coordinates or speech-participant IDs. Mention IDs are scoped to the request/path; they are not lexical identities. Different mentions of the same noun are not silently merged.
- No persistent learner data or cross-call context; no global mutations. Three-sentence lookback eligibility (last reference, not just first mention), with all origin records kept for audit. Maximum 256 paths; if exceeded, return unsupported with no partial ranked verdict. No silent beam pruning.
- `policy='off'` returns grammar diagnostics only. No strict semantic exclusion option. Rank mode keeps all bounded alternatives, including unresolved/external references, and retains ties.

## Supported resolution

| Feature | Behaviour |
|---|---|
| Explicit nominal subject/object | Introduce a mention with actual token index and existing lemma ID |
| Third-person subject pronoun | Match prior nominal gender/number when known; use recency and soft semantic preferences |
| Implicit subject | Match finite agreement and any known predicate gender, prefer subject continuity |
| First/second person | Fixed speaker/addressee participants; plural groups distinct; usted/ustedes formal address kept separate, not identified with a named third person |
| Direct and dative clitics | Compatible prior referents, role continuity, direct object preference; ordinary nonreflexive clitics cannot bind the same known subject |
| Reflexive clitic | Local subject binding; unresolved if the subject is unresolved |
| Pronominal clitic | Nonreferential, no invented antecedent |
| Resumptive clitic | Bind actual overt object topic, not a second lexical word or separate entity |
| Enclitic | Keep segment index; resolve the pronoun where possible, defer full nonfinite argument structure |
| Multiple grammar readings | Retain paths for competing person, tense, word-order and clitic analyses |

Zero scored external/unresolved alternatives are retained for third-person references; a preference is not proof of reference. No new lexical IDs are minted for inferred subjects, participants or pronoun referents. A pronoun surface retains its own existing lemma ID (e.g. él); an antecedent link to niño does **not** rewrite it to niño. An implicit subject has no token/lemma surface; vocabulary counts remain those of the original parsed tokens.

## Explainable scoring

For eligible prior references: recency contributes `4 - age` (age 1–3); implicit subject continuity adds 3, and same object/dative role adds 2. Known incompatible agreement is excluded; unknown gender is compatible, not positive proof. Provisional literal selection conflicts subtract 4 per finding for inferred subject/object; existing clause findings subtract 2 per finding per analysis. Deictic references are anchored by person, with a continuity bonus for recent implicit subjects. No corpus valency count is interpreted as a probability or universal rule. No scoring from unmodelled nonfinite predicate selection.

Path scores are additive, and tied best paths remain ambiguous. `confidence` exposes best score, runner-up margin (null when no competing path), number of best paths and a labelled preference: tied, unresolved, no-competing-path, weak (margin 1–2), strong (margin >=3). These are designed heuristic thresholds, **not calibrated probabilities**, correctness estimates, or permission to discard other paths. A unique preferred path may still be wrong; uncertain earlier links can reinforce later links. The status is unresolved if the sole best path includes an unresolved reference or deferred construction; otherwise preferred. Ambiguous status takes precedence when multiple paths tie.

## Deliberate limitations

Compound analyses are preserved but only the matrix clause contributes references; dependent references (including relative gaps) are explicitly deferred, not treated as resolved. Questions do not establish asserted mentions; existential pivots, copular predicate pronouns and full nonfinite argument structures are deferred. No dialogue turn/speaker switching, cataphora, event/propositional antecedents, possessives, full nominal coreference, quoted discourse, multiple distinct senses per lemma, or unrestricted Spanish grammar. Explicit mentions of identical nouns may denote the same person in reality but this model does not assume they do. No gender is assigned to participants from identity or appearance. Agreement and semantic labels remain limited to inherited grammar and earlier provisional literal classifications.

## Validation and CELS boundary

Designed fixture suite: 44 sequences × 2 views × 7 ceilings × 2 policies, plus six order-continuation fixtures × 2 views × 7 ceilings = 1,316 evaluations. Tests include successful pronoun/implicit links, plural and gender mismatch, unresolved references, same-gender ties, first/third-person homography, direct/dative/reflexive/resumptive/enclitic cases, negation, metonymic semantic alternatives, repeated mentions, expiry, questions, deferred clauses, invalid grammar and bounded overflow. Every in-view path is checked against the unchanged underlying parser, token/form IDs, antecedent origins and confidence metrics. Lower ceilings often correctly block material using later-stage vocabulary; those are gating checks, not successful anaphora resolutions. Fixtures are controlled synthetic examples, not independent linguistic validation.

For CELS, use existing per-sentence lemma counts for progression; use discourse links as optional explanatory feedback and permit learner selection of alternative readings. Do not mark a learner wrong based on a score margin alone. Keep unresolved/deferred/blocked distinct from incorrect grammar. No CELS consumer, canonical dataset, or deployment changes in this phase.
