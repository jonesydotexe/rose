# ROSE-006 · Vocabulary ceilings

Use lexicon.ceilings for the ten selectable numeric stages and call
lexicon.constrain(text, ceiling). The returned report retains text, counts,
all tokens and ordered findings with UTF-16 offsets and accessible labels.
Import highlight from core/lexical/constraints.mjs and call
highlight(container, report) to replace a dedicated preview's contents.
Use white-space pre-wrap and display the findings list alongside it.

A canonical spelling always uses its teaching stage, even if a scoped
extension shares the spelling. Active candidate-only and scoped terms
are recognised extensions. They and unknown tokens fail every ceiling.
No stemming or multiword matching is inferred. Punctuation and supported
operators are neutral. Numbers and unsupported symbols are checked as
tokens. Empty or punctuation-only input passes with no required stage.

minimum is the lowest ceiling covering the whole input, or null when
there are no canonical words or when any token lacks a teaching stage.
canonicalMinimum covers just the canonical subset. For example, at U2
"to be or not to be" has three above-stage occurrences and needs U4.
Grammar decisions never change membership. Recheck when input changes.

CI runs synthetic registry tests across all roots and stages and checks
DOM rendering in Chromium and WebKit. No new Pages routes are published.
