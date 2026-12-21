# ROSE-AR-004 · From words to sentences

Open [the U32 workbook](ROSE-AR-004.html) in a browser with JavaScript enabled.
It works offline. Progress lasts until you restart or reload. The original
[U8 verb and recognition workbook](ROSE-AR-003.html) remains independent.

## A 20-minute lesson

1. Spend four minutes in Words. Switch from U8 to U16 and U32. Find book,
   desk, library and writing. Tap a word to compare its full U32 family.
2. Spend five minutes in Articles. Compare the sun and moon with “beautiful”.
   Listen to your own reading. In the sun example the first consonant doubles.
   The moon example retains the sound of lām. The sun is feminine despite
   lacking the common ة ending.
3. Spend eight minutes in Build. Select the subject, then its description.
   If you see a phrase instead of a sentence, undo the adjective and try
   its indefinite form. A correction completes the item without a first-try point.
4. Spend three minutes writing a sentence from memory. Change the subject
   from book to library and check the adjective ending against Articles.

| Meaning | Arabic |
| --- | --- |
| the new book | الْكِتَابُ الْجَدِيدُ |
| The book is new. | الْكِتَابُ جَدِيدٌ |
| The library is new. | الْمَكْتَبَةُ جَدِيدَةٌ |

## Scope

Local teaching ranks 1–8 retain the U8 IDs. Ranks 9–28 introduce nouns and
29–32 introduce four regular adjectives. Gender is stored for each noun.
The road entry uses masculine agreement. Family links are explicit. Earlier
stage filters limit the word list only. The root view always covers U32.

The exercise checks a specific pattern with a definite subject and an
indefinite predicate, both nominative and singular. Article models include
the starting vowel for isolated practice. In connected reading, elide the
article's initial vowel after a preceding vowel. The picker allows 84
grammatical combinations, including unusual meanings. The default round
uses 12 selected prompts. Starting from Articles replaces the first prompt
and begins a fresh round. Tiles are shuffled. No free-text parsing, plural
agreement or automatic vocabulary promotion is implied.

Run python tools/test_ar.py with the repository browser lock and Playwright
Chromium and WebKit installed. Tests include prior offline materials and
exercise the U32 picker, word filters, family navigation, first-try scoring,
correction and reset. Independent linguistic review remains outstanding.
