# Adversarial review

Run a skeptical, independent review on every new or updated guide before finalizing, reporting or deploying. The reviewer's job is to break the guide: catch wrong facts, impossible routing, vague directions, missed missables, spoiler leaks and awkward prose.

## Cross-model rule (mandatory)

The adversarial reviewer MUST run on a **different model** than the active main thread so the drafting model does not grade its own work:

- **Claude Code:** alternate model tier (main on Sonnet -> spawn reviewer on Opus; main on Opus -> spawn reviewer on Sonnet).
- **Cursor:** use a strong, cost-effective model different from the active main model (for example `DeepSeek-V4.1-Flash-1017`, `DeepSeek-V4-Pro-0813`, `GLM 5.3`).
- **Gemini / Antigravity:** use a capable model tier different from the active main model (for example main on Pro/High -> spawn subagent with `Model: "flash"`, or vice-versa; never `inherit`).
- **Other harnesses:** pick any capable model different from the active main model. If the harness cannot select a different model for subagents, warn the user explicitly in the final report instead of silently using the same model.

## Reviewer isolation

Spawn a fresh read-only subagent with web search enabled. Give it only:

1. The guide path `src/data/games/<slug>.<language>.json`.
2. `references/guide-style-rules.md`.
3. The game title, scope, platform/difficulty (if any), and `spoilerPolicy`.

Do not pass the drafting conversation or explanations of why choices were made.

## What the reviewer must challenge

1. **Factual and progression accuracy.** Cross-check boss order, area transitions, quest prerequisites, puzzle solutions, and exact localized vs original names against a **second independent source** (not just the URLs already in `meta.sources`). Flag any card that assumes an item, key or ability obtained later.
2. **Missables and points of no return.** Verify every missable card sits *before* its point of no return, no missable carries `optional: true`, and no well-known missable quest, trophy or item was left out.
3. **Stuck-player and walkthrough depth test.** Read each card's `whereToGo`, `steps`, `subtasks` and `walkthrough` as a blind player with no wiki open. Flag vague directions (such as "find the NPC across 3 areas" without exact spots/triggers), steps that contradict subtasks, dense cards missing a `walkthrough`, or **thin walkthroughs** that merely paraphrase `steps` in 1–2 short paragraphs, skip how to travel between areas (e.g. jumping straight to the second zone of a multi-area card), or omit concrete landmarks, puzzle inputs or boss tactics.
4. **Spoilers and writing quality.** Check titles, summaries, checkpoints, hints and `walkthrough` prose against `meta.spoilerPolicy`. Flag leaked twists, lore or early boss names, literal translations ("translationese"), and direction terms that violate `navigationStyle`.
5. **Atlas and checkpoint consistency.** Verify `card.areaId` matches the actual area, `atlas.connections` do not contradict each other, and `checkpoints` grow monotonically without skipping required cards or duplicating branches.

## Output format and resolution gate

Ask the reviewer to return findings grouped by severity, with exact card/section/area/checkpoint IDs and source URLs for any factual disagreement:

- **CRITICAL:** factual error, broken progression order, wrong puzzle solution, missed or misplaced missable.
- **MAJOR:** thin/incomplete `walkthrough` (just rewording `steps` or skipping legs of the route), vague or unfollowable steps, spoiler leak, wrong in-game name, checklist/step mismatch, atlas/checkpoint inconsistency.
- **MINOR:** phrasing improvements, clarity polish.

Before calling the guide done:

1. Fix every **CRITICAL** and **MAJOR** finding directly in the guide JSON (or set `needsVerification: true` if sources genuinely disagree after checking).
2. Apply worthwhile **MINOR** writing improvements.
3. Re-run `bun run validate-guides`, `bun run test` and `bun run build`.
4. Include the reviewer model used and a brief summary of findings fixed in the final report.
