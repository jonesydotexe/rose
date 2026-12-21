# ROSE-AR-003 · Arabic U8

Open [Read & write](ROSE-AR-003.html) locally with JavaScript enabled. No server,
network, account or stored answers are needed. English labels are glosses.
No English or Spanish registry entries are allocated or modified.

## One 20-minute cycle

1. Spend four minutes reading the eight entries under Words. Cover the glosses.
2. Spend six minutes comparing present and past under Verbs. Copy the two
   second-person forms for each verb. Circle the hamza in تَقْرَئِينَ.
3. Spend three minutes opening Roots and finding the noun related to “write”.
4. Spend seven minutes on Practice. After each error copy the correct form,
   hide it and write it again. Record any errors before restarting.

Practice presents eight shuffled headwords, then eight mixed questions.
Each verb contributes a present and a past agreement prompt with a random
subject, a subject ambiguity prompt and a family prompt. One attempt per
question. Restart or reload clears the round. The score measures recognition
only. Handwriting and pronunciation remain separate.

## Implementation boundary

The standalone script uses local teaching IDs AR-L001 through AR-L008.
The paradigms are explicit lookup tables for two verbs only.
No productive inference for new roots, plural, dual, passive or other moods.
All forms are singular active. Present labels imperfect indicative here.
Past labels perfect. The five subject slots yield 20 analyses and 18 distinct
fully marked verb spellings. Derived forms do not change U8 membership.

- conjugate('AR-L006','AR-L002','present') returns تَكْتُبُ. Unsupported
  subjects, verbs or tenses raise RangeError.
- analyse('تَكْتُبُ') retains second-person masculine and third-person feminine.
  Pass AR-L002 or AR-L005 as the second argument to select one reading.
  AR-L003 produces a conflict. Its correct form is تَكْتُبِينَ.
- lookup defaults to strict NFC comparison with outer spaces trimmed.
  Guided lookup permits omitted short vowels and sukūn but checks marks
  supplied. Bare lookup strips U+064B through U+0652 only, preserving hamza.
  Bare أنت finds both second-person pronouns. Use bare mode for retrieval.
- family('ك ت ب') includes write and book. The root ق ر ء has only read at U8.
  Roots are explicit lexical links. They do not represent all possible derivatives.

This is a teaching prototype, not a production registry import. No dialect,
translation equivalence or independent human validation is implied.

## Checks

Run python tools/test_ar.py with the repository browser lock and Playwright
Chromium and WebKit installed. The Arabic workflow exercises all three
offline materials at 393×851, 320×640 and 851×393, including a full round,
reset, agreement conflicts, root membership and all 20 verb slots.
