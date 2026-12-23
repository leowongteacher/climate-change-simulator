---
name: bilingual-font-sync
description: >-
  Audit self-hosted fonts (Fredoka, Nunito Sans, Chiron GoRound TC), prevent
  hardcoded legacy font stacks, check CJK subset coverage, and verify Canvas
  PNG exports wait for document.fonts.ready with full CJK student-name fallback.
---

# Bilingual Font Sync

Use this skill when adding significant Traditional Chinese copy, tweaking typography weights, or editing Canvas PNG export code (e.g., Student Report Card).

## Steps

1. **Check for hardcoded legacy fonts** in `src/styles.css`:
   ```powershell
   Select-String -Path src\styles.css -Pattern "font-family:" | Where-Object { $_.Line -notmatch "--font-(display|body)|inherit|Fredoka|Nunito Sans|Chiron GoRound TC" }
   ```
   Every component rule must use `var(--font-display)` or `var(--font-body)`.
2. **Respect native font weight bounds**:
   - `Fredoka` and `Nunito Sans` variable `.woff2` files cover `400–700`.
   - `Chiron GoRound TC` `.woff2` subsets cover `500` and `700` (553 chars from `src/`).
   - Avoid Canvas `800`/`900` weights that cause blurry faux-bold on CJK fallback glyphs.
3. **Verify PNG export protection**:
   - Ensure `waitForFontsReady()` awaits `document.fonts.ready` (with ~900–1000ms timeout) before drawing and downloading.
   - Ensure user-entered Chinese names (e.g., Report Card `info.name`) detect CJK chars and use a uniform system CJK stack (`PingFang TC`, `Hiragino Sans CNS`, `Microsoft JhengHei UI`, `Microsoft JhengHei`, `Noto Sans CJK TC`, `Heiti TC`) so glyphs outside the 553-char subset render consistently.
4. **Verify**: run `node scripts/build.mjs; node tests/run-tests.mjs; node scripts/safety-check.mjs`.
