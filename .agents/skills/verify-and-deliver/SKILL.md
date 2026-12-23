---
name: verify-and-deliver
description: >-
  Run the mandatory build, test, safety-check, and PROGRESS.md handoff workflow
  before delivering any code, asset, or style change in Climate Detective Adventure.
---

# Verify and Deliver

Use this skill after any edit to `src/`, `tests/`, `assets/`, `fonts/`, or `scripts/`, and before reporting completion to the user.

## Steps

1. **Rebuild and verify** from the project root (`c:\Projects\climate-change-simulator`):
   ```powershell
   node scripts/build.mjs; node tests/run-tests.mjs; node scripts/safety-check.mjs
   ```
2. **Gate check**:
   - `build.mjs` must exit `0` and include all 9 ordered modules (`data.js` → `app.js`).
   - `run-tests.mjs` must print `All 19 tests PASSED.` (or higher if new tests were added) and `runSelfTest(): 72/72 checks passed`.
   - `safety-check.mjs` must print `Safety check PASSED (6 checks).`.
   - If any check fails, **fix the root cause and re-run**. If the same check fails twice, stop immediately, log the blocker in `PROGRESS.md`, and report it.
3. **Update `PROGRESS.md`**:
   - Append a concise Session Handoff Log entry with date, what changed, files touched, and exact verification outputs.
4. **Deliver with summary**:
   - Include clickable `file:///` links for modified files.
   - End the reply with a compact verification summary (`index.html` bytes, `run-tests.mjs` result, `safety-check.mjs` result).
   - Do **not** run `git push` unless the user explicitly asks.
