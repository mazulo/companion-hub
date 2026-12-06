---
name: add-game-guide
description: Add a new game guide to Companion Hub, or a new language or update for an existing one. Researches the game, downloads and optimizes maps, writes the guide JSON following strict UX rules, then validates and builds. Use when the user asks to add, create, generate, update or translate a guide for a game.
---

# Add a game guide

Produces `src/data/games/<slug>.<language>.json` plus maps in `public/maps/<slug>/`, validated and building.
Read `references/guide-style-rules.md` before writing any guide content. The schema is `src/types/guide.schema.ts`.

## 1. Intake

Ask these in one message, each with its default. If the user already answered some, only ask the rest. If they say "use defaults" or this is a non-interactive run, skip asking, use the defaults and list them as assumptions in the final summary. Only the game name is required.

1. **Game and scope.** Default: the whole base game. Alternatives: one act, chapter, region or DLC.
2. **Language the player runs the game in.** Default: the user's language if the game has an official translation for it, otherwise English. Guide text and every in-game name follow this language exactly.
3. **Map sources.** Default: you search the web. Alternative: URLs the user gives you.
4. **Structure.** Default: you propose the game's natural split and the `sectionTerm`, such as Act, Chapter, Region or Day.
5. **Spoilers and directions.** Default: `spoilerPolicy: "zero"`. `navigationStyle` follows the game type: `relative-2d` for 2D games, `cardinal` when the game has a compass, `landmarks` otherwise.
6. **Where the player is.** "Starting fresh, already playing, or coming back after a break?" Default: starting fresh. Don't ask for details yet; step 6 handles it once the checkpoints exist.

Pick the slug: lowercase with hyphens, from the game's English title, like `hollow-knight`. Check `src/data/games/` first. If the game already exists, reuse its slug and IDs.

## 2. Research

1. Find progression guides, recommended area or boss order, missable quests and items, points of no return, and the localized names of areas, items and NPCs.
2. Prefer game wikis, official sources and well-rated Steam guides. Keep every URL you use: list them in `meta.sources`, and in `sections[].sources` when a section leans on one page.
3. When sources disagree or a detail rests on a single weak source, keep the card and set `needsVerification: true`. Never invent steps.

## 3. Maps

1. Find pages with maps per area. To see the images on a page:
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
4. Exit code 2 means some maps failed. Try another open source for those first. Never work around Cloudflare, captchas or logins. Whatever is still missing stays listed in `tasks/missing-maps-<slug>.md`; set those atlas `image` fields to `null` and give the user that checklist. Once they drop the files in, set `image` back to the file name.
5. Delete `tasks/maps-<slug>.json` when done. It is a working file.

## 4. Write the guide

1. Create `src/data/games/<slug>.<language>.json`. Copy the shape of `src/data/games/example-demo.en.json`.
2. Fill `meta`: `version` starts at `1.0.0`. Leave `isDemo` out.
3. Follow `references/guide-style-rules.md` for every card, tracker, atlas area and checkpoint.
4. Always add `checkpoints`, 5 to 15 per guide, even when the player starts fresh. Mark side content with `optional: true`.
5. Updating an existing guide: bump the patch number of `meta.version` for fixes and the minor number for new content. Keep every existing ID and only add new ones. Removing a card is fine; its saved progress is dropped on the next load. Checkpoint IDs never change either, and a removed card must also be removed from every checkpoint that lists it.

## 5. Verify

The task is done only when all of these pass:

```bash
bun run validate-guides
bun run test
bun run build
```

`validate-guides` checks the schema, unique IDs, card to atlas links, missable warnings, checkpoint references, the file name, and that every atlas image exists. Fix every error and run again. Warnings about `needsVerification` or `null` images are fine but must appear in your summary. Fix checkpoint growth warnings, or set `branch: true` when a checkpoint really is a parallel route.

## 6. Where the player is

Skip this when the player is starting fresh.

1. List the checkpoint titles in order, numbered, and ask which is the latest one they have passed. Never guess from a free-text description, and never show checkpoints past the one they pick in more detail than the title.
2. If they are unsure between two, take the earlier one and say so.
3. Tell them what to pick in the app: the first time they open the guide, it asks "Starting fresh or already playing?". They choose "Already playing" and the checkpoint you agreed on, then confirm the missables they actually did.

## 7. Report

Tell the user, briefly:

1. Sections, cards, trackers, atlas areas, checkpoints and maps created.
2. Maps still missing, with the path to the checklist.
3. Cards flagged `needsVerification`.
4. Assumptions you made in intake.
5. The checkpoint to pick in the app, when they are not starting fresh.
6. How to see it: `bun run dev`, then pick the game. Deploy by pushing to the branch Vercel watches.
