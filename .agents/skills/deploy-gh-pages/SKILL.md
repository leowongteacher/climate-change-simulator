---
name: deploy-gh-pages
description: >-
  Verify GitHub Pages deployment readiness (case-sensitive paths, zero leading-slash
  absolute URLs, missing assets/MP3s, .nojekyll, payload size) and safely push updates
  only when requested by the user.
---

# Deploy GitHub Pages

Use this skill when the user asks to check deployment readiness, prepare for GitHub Pages, audit asset paths, or push updates to GitHub.

## Steps

1. **Run the deployment audit script**:
   ```powershell
   node .agents/skills/deploy-gh-pages/scripts/deploy-check.mjs
   ```
2. **Verify all gates**:
   - `Missing / case-mismatched: 0` (critical: Linux GitHub Pages is case-sensitive).
   - `Absolute leading-slash paths: 0` (subpath `https://<user>.github.io/<repo>/` requires relative paths).
   - `.nojekyll exists: true`.
   - `.gitignore` excludes `assets_backup/` and `.vscode/`.
   - Review largest files; if any new active image exceeds ~500 KB, run the `compress-assets` skill first.
3. **Optional git commit & push (ONLY when explicitly requested by the user)**:
   - Run `git status` and ensure `assets_backup/` and `.vscode/` are not staged.
   - Commit locally in sandbox (`git add ...; git commit -m "..."`).
   - Run `git push origin main` outside sandbox (`BypassSandbox: true`).
   - Remind the user GitHub Pages updates within ~1–2 minutes.
