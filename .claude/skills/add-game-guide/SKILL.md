---
name: add-game-guide
description: Add a new game guide to Companion Hub, or a new language or update for an existing one. Researches the game, downloads and optimizes maps, writes the guide JSON following strict UX rules, runs a cross-model adversarial review, then validates and builds. Use when the user asks to add, create, generate, update or translate a guide for a game.
---

# Add a game guide

Produces `src/data/games/<slug>.<language>.json` plus maps in `public/maps/<slug>/`, reviewed, validated and building.
Read `references/guide-style-rules.md` before writing any guide content, `references/map-sources.md` before fetching maps, and `references/adversarial-review.md` before running the review step. The schema is `src/types/guide.schema.ts`.

## 1. Intake

Ask these in one message, each with its default. If the user already answered some, only ask the rest. If they say "use defaults" or this is a non-interactive run, skip asking, use the defaults and list them as assumptions in the final summary. Only the game name is required.

1. **Game and scope.** Default: the whole base game. Alternatives: one act, chapter, region or DLC.
2. **Language the player runs the game in.** Default: the user's language if the game has an official translation for it, otherwise English. Guide text and every in-game name follow this language exactly.
3. **Map sources.** Default: you search the web. Alternative: URLs the user gives you.
4. **Structure.** Default: you propose the game's natural split and the `sectionTerm`, such as Act, Chapter, Region or Day.
5. **Spoilers and directions.** Default: `spoilerPolicy: "zero"`. `navigationStyle` follows the game type: `relative-2d` for 2D games, `cardinal` when the game has a compass, `landmarks` otherwise.
6. **Where the player is.** "Starting fresh, already playing, or coming back after a break?" Default: starting fresh. Don't ask for details yet; step 7 handles it once the checkpoints exist.

Pick the slug: lowercase with hyphens, from the game's English title, like `hollow-knight`. Check `src/data/games/` first. If the game already exists, reuse its slug and IDs.

## 2. Research

1. Find progression guides, recommended area or boss order, area-by-area item/gear/NPC lists (so notable pickups like charms, tools, relics, merchants and side quests are not skipped for the requested scope), exact area transitions and hidden entrances, missable quests and items, points of no return, and the localized names of areas, items and NPCs.
2. Prefer game wikis, official sources and well-rated Steam guides. Keep every URL you use: list them in `meta.sources`, and in `sections[].sources` when a section leans on one page.
3. When sources disagree or a detail rests on a single weak source, keep the card and set `needsVerification: true`. Never invent steps.

## 3. Maps

1. Search static map sources following `references/map-sources.md` (Tier 1 first, then Tier 2; avoid tile-only viewers). To see the images on a page (with automatic MediaWiki `api.php` fallback on `/wiki/` URLs):
   ```bash
   bun run fetch-maps --list <page-url>
   ```
2. Write `tasks/maps-<slug>.json` with direct image URLs and the target file names:
   ```json
   [{ "url": "https://.../Dirtmouth_map.png", "file": "dirtmouth.webp" }]
   ```
3. Download and optimize to WebP, 1600px wide max, quality 82:
   ```bash
   bun run fetch-maps --slug <slug> --manifest tasks/maps-<slug>.json
   ```
   If the user provides local PNG/JPG files instead (for example screenshots from an interactive map), convert them with:
   ```bash
   bun run fetch-maps --slug <slug> --from-dir <folder>
   ```
4. Exit code 2 means some maps failed. Try another open source from `references/map-sources.md` first. Never work around Cloudflare, captchas or logins. Whatever is still missing stays listed in `tasks/missing-maps-<slug>.md`; set those atlas `image` fields to `null` and give the user that checklist. Once they drop the files in, set `image` back to the file name.
5. Delete `tasks/maps-<slug>.json` when done. It is a working file.

## 4. Write the guide

1. Create `src/data/games/<slug>.<language>.json`. Copy the shape of `src/data/games/example-demo.en.json`.
2. Fill `meta`: `version` starts at `1.0.0`. Leave `isDemo` out.
3. Follow `references/guide-style-rules.md` for every card, tracker, atlas area and checkpoint. Never teleport between cards or steps (always state the exact physical exit, hidden wall or fast-travel bridge), avoid cramming multiple full zones into one card or writing vague "Explore <area>" subtasks, and include a truly comprehensive `details.walkthrough` (self-contained, multi-section prose covering exact entry routes, landmarks, room-by-room pickups/NPCs, puzzle inputs and boss tactics — never a short paraphrase of `steps`) on every multi-area quest, dungeon, puzzle, boss fight or tricky route.
4. Always add `checkpoints`, 5 to 15 per guide, even when the player starts fresh. Mark side content with `optional: true`.
5. Updating an existing guide: bump the patch number of `meta.version` for fixes and the minor number for new content. Keep every existing ID and only add new ones. Removing a card is fine; its saved progress is dropped on the next load. Checkpoint IDs never change either, and a removed card must also be removed from every checkpoint that lists it.

## 5. Adversarial review

Before calling the guide done or deploying, run an independent adversarial review following `references/adversarial-review.md`:

1. Spawn a fresh read-only subagent on a **different model** than the active main thread (see the per-harness model rule in `references/adversarial-review.md`; never grade your own draft with the same model).
2. Have it cross-check facts against independent sources, verify missables and progression order, run the stuck-player test on cards and `walkthrough` prose, audit spoilers and tone, and check Atlas/checkpoint consistency.
3. Fix every `CRITICAL` and `MAJOR` finding (or mark genuinely disputed items `needsVerification: true`), apply worthwhile `MINOR` prose fixes, and keep a short summary of the reviewer model and fixes for step 8.

## 6. Verify

The task is done only when all of these pass (re-run after applying adversarial review fixes):

```bash
bun run validate-guides
bun run test
bun run build
```

`validate-guides` checks the schema, unique IDs, card to atlas links, missable warnings, checkpoint references, the file name, and that every atlas image exists. Fix every error and run again. Warnings about `needsVerification` or `null` images are fine but must appear in your summary. Fix checkpoint growth warnings, or set `branch: true` when a checkpoint really is a parallel route.

## 7. Where the player is

Skip this when the player is starting fresh.

1. List the checkpoint titles in order, numbered, and ask which is the latest one they have passed. Never guess from a free-text description, and never show checkpoints past the one they pick in more detail than the title.
2. If they are unsure between two, take the earlier one and say so.
3. Tell them what to pick in the app: the first time they open the guide, it asks "Starting fresh or already playing?". They choose "Already playing" and the checkpoint you agreed on, then confirm the missables they actually did.

## 8. Report

Tell the user, briefly:

1. Sections, cards, trackers, atlas areas, checkpoints and maps created.
2. Adversarial review summary (which model reviewed it and what was caught/fixed).
3. Maps still missing, with the path to the checklist.
4. Cards flagged `needsVerification`.
5. Assumptions you made in intake.
6. The checkpoint to pick in the app, when they are not starting fresh.
7. How to see it: `bun run dev`, then pick the game. Deploy by pushing to the branch your host watches (or `bunx wrangler deploy` for local branches).
