# ROSE-AR-005 · Offline Arabic workbench

Save ROSE-AR-005.html and open it in a full browser with JavaScript enabled.
The single file contains all four modules. No server, network or installation
is required. Navigation begins at the right. Arabic samples use right-to-left
text and English instructions remain left-to-right.

## One 20-minute session

- Spend five minutes on due cards. Write from memory before showing the answer.
- Spend five minutes comparing letter shapes and working through a Write sheet.
- Spend five minutes practising U8 verb agreement or building U32 sentences.
- Spend five minutes on missed cards. Open lesson brings up the matching
  module. Return to Review and reveal the answer again to grade it.

Switching modules retains in-session work. Reloading restarts the exercises.
The review queue has 28 letters, 16 final-row handwriting prompts, 32 headwords,
20 subject–verb combinations and 12 sentences. Choose a deck to limit the queue.
An incorrect U8 response schedules the related headword or verb combination.
U32 errors schedule the sentence, or the noun for custom pairs outside the 12.
A miss returns the filter to All cards so the item can surface immediately.
Multiple errors on one card produce a single due item. Only self-grading advances it.

## Storage

A successful recall schedules 1, 3, 7, 14, 30, 60 then 120 local calendar days
from the review. Subsequent successes stay at 120. Again resets the step to zero
and schedules tomorrow. Due items precede new items. The clock is read on each
queue update. Use one tab at a time. The browser stores card IDs, step numbers
and due dates under rose.ar.review.v1. No handwriting, names or analytics are
collected. File storage can vary by browser and path. Moving the file or clearing
browser data can lose the schedule. Session only indicates unavailable storage
or an unreadable schedule. Existing unreadable data is left alone.

## Maintenance

Edit the outer HTML outside its embedded sources block. Update original modules
separately. Run python ROSE-AR-005.py from the root to refresh embedded copies.
Only trusted repository modules may run in the same-origin frames. The bridge
uses each module's local functions and IDs. Update it when changing their API.
Run python tools/test_ar.py with the locked Playwright environment. CI verifies
embedded source equality, module switching, offline reload, review scheduling,
incorrect answers and invalid storage. No published route is added.
