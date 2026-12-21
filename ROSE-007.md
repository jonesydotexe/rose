# ROSE-007 · Offline English workbench

From the repository root use Python 3.11+ and an approved ROSE-003 snapshot.

```sh
python3 -B tools/build_workbench.py < snapshot.json > ROSE-007.html
```

Open the resulting private file in a modern browser with JavaScript enabled.
It embeds the entire supplied registry. Keep it outside version control
and Pages. No server, external assets or persistent editor storage are needed.
The public U8 auditor remains separate. The builder targets the current
four ES modules only. Update the bundle test when changing imports.

Choose a ceiling, type up to 3,000 characters and select any token to
inspect its class, possible alternatives and vocabulary status.
Use the explorer to insert a teaching root at the cursor or replace a
selection. Grammar labels are provisional. A ceiling measures vocabulary
coverage only. Save any writing separately before closing or reloading.

CI runs tools/check_workbench.py with Playwright and a synthetic registry
containing the eight public teaching roots. Browser contexts simulate
mobile touch and offline mode. No real device or public deployment is used.
