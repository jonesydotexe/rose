# ROSE-ES-003 · Constrained Spanish sentence engine
DEV proposal 0.3.0 · 2026-12-29 · continuation of draft PR #7.

## Scope and guarantees

A browser-safe, dependency-free engine for a **bounded teaching grammar**, not a general Spanish parser, translator or grammaticality oracle. It consumes the existing parsed baseline, extensions and conversation view. Both news and conversation orders respect their independent U1–U512 ceilings; the target use is U8–U512. The original 512 and 263 extension identities, all 937 established verb-form records, their hashes, ranks and stages are untouched. No new vocabulary identities or verb-form IDs. Inflections, repeated tokens and conjugations do not introduce new words. A token's lemma is counted at most once per analysis; the ceiling applies to **each** lemma's membership/stage, not the number of distinct lemmas alone.

The sentence layer adds an explicit curated **surface-to-existing-lemma** map for nominative personal pronouns, articles, selected nouns, adjectives, adverbs and prepositions. Nominal surface tags are local analysis features, not canonical morphological ID assignments. The UD AnCora r2.19 test annotations independently inspected in this milestone map ella/ellos/ellas to él, nosotros to yo, usted/ustedes to tú, la/los/las (DET) to el, and una/unos/unas (DET) to uno. Pronoun person/number is the surface agreement slot, not inferred from the lemma spelling. Nosotros/nosotras and vosotros/vosotras are curated paradigm variants (not all present in the sample); usted/ustedes take third-person agreement. Distinct lexical senses and homographic noun/verb readings are retained. The tables are proposed teaching annotations, pending independent linguistic review.

## Grammar

One plain declarative clause, maximum 12 words / 240 characters, optional terminal period; NFC/case normalization preserves accents. A single optional initial or final temporal adverb (not automatic tense inference). The declarative subject is optional: pronoun or determiner + noun [+ adjective]. Negation is optional preverbal no. A finite **indicative** verb is drawn from the unchanged morphology engine, not guessed. The predicate uses explicit frame allowlists:

- Intransitive verbs or a limited transitive noun phrase.
- Ser/estar + adjective, ser + nominal predicate, labelled elliptical ser reading.
- Selected motion/location verbs + here/there or a narrow location PP (casa, escuela, ciudad).
- Modal + supported infinitive, haber + supported participle, estar + supported gerund; the nonfinite verb must support an intransitive or transitive frame.
- Impersonal hay + object NP (no explicit/implicit personal subject).
- Gender/number agreement in determiner–noun–postnominal adjective and copular adjective/nominal predicates; verbal person/number agreement with explicit subjects. Implicit person/number comes from the form; gender may remain unknown or be constrained by the predicate/context.
- Bare singular object nouns restricted to curated mass nouns; bare plurals allowed. Location phrases use a narrow set of noun/preposition combinations.

No full semantic selectional restrictions or inference, questions, clitics, contractions, reflexives, coordination/subordination, imperatives, standalone subjunctive, arbitrary adjective placement, general word order variation, proper nouns, complex complements, or all idioms. Some valid real Spanish therefore falls outside the model; rejection is of this grammar only. A noun or adjective known in the corpus but not in the curated surface table is unsupported. Agreement errors are not diagnosed as an exhaustive list of possible corrections. The parser is deliberately bounded, not a statistical model; coverage of seven ceilings is not equivalent to full syntactic coverage of all 512 lemmas.

## Public contract

```js
import {parseLexicon} from './lexicon.mjs';
import {parseExtensions,parseConversation} from './conversation.mjs';
import {createSentenceEngine} from './sentence.mjs';
const baseline = parseLexicon(baselineText);
const extensions = parseExtensions(extensionText,baseline);
const conversation = parseConversation(conversationText,baseline,extensions);
const engine = createSentenceEngine({baseline,extensions,conversation});
engine.analyze('Fui a casa',{view:'conversation',ceiling:64});
engine.analyze('Comía',{context:{subject_slot:'1sg'}});
engine.construct({verb_form_id:'ES-L0018:ind:present:1sg',
  subject:'yo',complement:'dinero',negative:true},{ceiling:256});
```

Status: accepted (one in-view parse), ambiguous (multiple in-view parses), outside-vocabulary (grammar parses but none meet view/stage), rejected (known curated surfaces but no compatible parse in the bounded grammar), unsupported (input shape or unmodelled token/form). Context may constrain subject_slot (1sg,2sg,3sg,1pl,2pl,3pl), gender (m/f), verb_lemma_id, or main finite tense. Explicit evidence is not overridden by context. Context is caller-supplied and never silently guessed. For example:
- Fui → ser (labelled elliptical-copula) or ir (intransitive); Fui a casa → ir; Fui médico → ser (nominal/adjectival alternatives remain).
- Comía → 1sg or 3sg unless context/explicit subject narrows it.
- Vino → venir in an intransitive clause; Tengo vino → noun vino.
- Ella es grande → explicit 3sg, gender f; Ella es médico → rejected by model.
- Es él → conversation U8; news U8 is outside vocabulary because ser enters at U16.
- No tengo dinero → conversation U256, three distinct lemmas; tengo is a form of tener.
- Yo como → news U512 outside vocabulary (comer is an extension absent from that view).

Each analysis returns the frame, subject kind/slot/gender, polarity, existing main verb form ID, ordered tokens (surface, token index, lemma_id, role and any feature/form_id), distinct lemma IDs/count, and outside entries (required_stage null when absent from the selected view). When some alternatives fit the vocabulary and others do not, outside_analyses and excluded_analyses retain the rejected-by-ceiling readings. Punctuation is not vocabulary. No invented subjects contribute learner vocabulary. Elliptical and homographic readings are explicit, not certified complete sentences. construct takes a real finite indicative form ID and optional surface subject/complement/negation, creates the utterance and calls the same analyzer. It reports accepted only if an in-view parse contains the **requested main form**, so homographs cannot substitute another form silently.

CELS can use accepted/ambiguous as educational evidence with explicit human-reviewed expected readings; unsupported and out-of-view remain unassessed, and rejected indicates only this bounded model. No learner records or CELS implementation changed. Do not mark ambiguous as incorrect merely because multiple parses remain. Keep grammar achievement separate from lemma acquisition.

## Verification

```sh
node rose-es/test.mjs
node rose-es/test-conversation.mjs
node rose-es/test-sentence.mjs
```

52 sentence fixtures plus cross-view U8–U512, context, construction, malformed input, source pins, token order, stable form IDs and homograph assertions. Original regression suites exercise 512/775 IDs, all 937 forms and the 150 original form-record digest. SHA-256 for each input TSV pinned in tests. No network after checkout; independent linguistic review, wider grammar coverage, browser consumer acceptance and learner testing remain pending. No merge or deployment.
