# AGENTS.md — Workspace Auto-Loaded Rules

This repository is the **Climate Detective Adventure** offline-first web app (`c:\Projects\climate-change-simulator`).

## Always Follow
1. Read and strictly obey [`AGENT.md`](./AGENT.md) (safety, coding invariants, `必須 / 禁止` rules, and mandatory pre-delivery verification).
2. Consult [`PROJECT_SPEC.md`](./PROJECT_SPEC.md) for repo layout, naming conventions, storage keys, module ownership, and the 17 immutable `CAUSAL_RULES`.
3. Consult [`DESIGN.md`](./DESIGN.md) for visual tokens, self-hosted fonts, iPad `1024×768` / `1180×820` layout, accessibility, and bilingual copy rules.
4. Consult [`FACTOR_NAMES.md`](./FACTOR_NAMES.md) before changing any factor display name or `deckLabel`.

## Mandatory Pre-Delivery Gate
Before handing work back to the user after any code/asset change, **always** run:
```powershell
node scripts/build.mjs; node tests/run-tests.mjs; node scripts/safety-check.mjs
```
Do not deliver with failing checks; fix failures first and report a concise summary of the actual command results.

## Skills (Load On Demand)
- `verify-and-deliver` (`.agents/skills/verify-and-deliver/SKILL.md`)
- `deploy-gh-pages` (`.agents/skills/deploy-gh-pages/SKILL.md`)
- `compress-assets` (`.agents/skills/compress-assets/SKILL.md`)
- `bilingual-font-sync` (`.agents/skills/bilingual-font-sync/SKILL.md`)
