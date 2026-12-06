# Companion Hub

An agent skill that generates a pocket guide for any game the user asks for, plus the app that delivers it.

The core is `.claude/skills/add-game-guide/`: the agent researches the game, fetches maps, writes a guide JSON and validates it. The rest of this repo exists to serve that output: a static, offline-first PWA that renders the guides on a phone. No backend; progress lives in the browser's localStorage.

## Commands

Bun only. Never use npm, yarn or pnpm.

```bash
bun install                 # install dependencies
bun run dev                 # dev server on http://localhost:5173
bun run validate-guides     # check every guide JSON and its map files
bun run test                # unit tests with Vitest
bun run lint                # Biome lint and format check
bun run typecheck           # TypeScript only
bun run build               # typecheck plus production build in dist/
bun run fetch-maps          # download and optimize map images, see the skill below
bun run icons               # rebuild PNG icons from public/icon.svg
```

Before calling any change done, run `bun run validate-guides`, `bun run test`, `bun run lint` and `bun run build`.

## Layout

- `src/data/games/<slug>.<language>.json`: one guide per game and language. Picked up automatically.
- `src/types/guide.schema.ts`: Zod schema for guides. The source of truth for the JSON shape.
- `src/types/progress.schema.ts`: saved progress and the Sync JSON export format.
- `src/core/`: pure logic with tests next to it, no React. Progress envelope, storage, store and transfer; guide filters, checkpoints and summary; resume; routes; pan and zoom.
- `src/components/`: React UI. Tabs are Guide, Trackers and Atlas.
- `src/i18n/strings.ts`: UI strings in `pt-BR` and `en`. Add every new string to both.
- `public/maps/<slug>/`: map images, served as `/maps/<slug>/<file>`.
- `scripts/`: Bun scripts for validation, map fetching and icons.
- `.claude/skills/add-game-guide/`: workflow for adding a guide.

## Adding or updating a game guide

Follow `.claude/skills/add-game-guide/SKILL.md` step by step, and the rules in `.claude/skills/add-game-guide/references/guide-style-rules.md`. Claude Code loads it as a skill. Other agents should read both files before starting.

## Rules that protect user data

- Guide IDs are permanent. Never rename, reuse or recycle a card, subtask, tracker or checklist item ID in a published guide. Progress is saved by ID.
- When changing the saved progress format, bump `PROGRESS_SCHEMA_VERSION` and add a migration in `src/core/progress/envelope.ts`. Old data must keep loading.

## Conventions

- TypeScript strict. Keep logic in `src/core/` with Vitest tests, and keep components thin. `src/core` holds 90% line coverage.
- UI is mobile-first: touch targets at least 44px, dark theme, respect safe areas.
- Commits follow Conventional Commits with a scope, in English, one logical change each: `feat(map): add map viewer`.
