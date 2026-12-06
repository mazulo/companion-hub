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
bun run test:coverage       # unit tests with 90% line coverage check on src/core
bun run lint                # Biome lint and format check
bun run typecheck           # TypeScript only
bun run check:size          # enforce 200-line ceiling on source files
bun run check:bundle        # verify main chunk gzip size stays within budget
bun run build               # typecheck plus production build in dist/
bun run e2e                 # Playwright mobile smoke tests against production build
bun run fetch-maps          # download and optimize map images, see the skill below
bun run icons               # rebuild PNG icons from public/icon.svg
```

Before calling any change done, run `bun run validate-guides`, `bun run test:coverage`, `bun run lint`, `bun run check:size`, `bun run build` and `bun run check:bundle`.

## Layout

- `src/data/games/<slug>.<language>.json`: one guide per game and language. Picked up automatically.
- `src/types/guide.schema.ts`: Zod schema for guides (composed from `src/types/guide/*`). The source of truth for the JSON shape.
- `src/types/progress.schema.ts`: saved progress and the Sync JSON export format.
- `src/core/`: pure logic with tests next to it, no React. Progress envelope, repository, store, actions and transfer; guide filters, checkpoints and summary; resume; routes; pan and zoom; clipboard/download helpers.
- `src/hooks/`: `ProgressStoreContext` (`useProgress`, `useProgressStore`) bridging the external store into React.
- `src/ui/`: shared primitives (`cn`, `Button`, `Card`, `Badge`, `Sheet`, `scrollLock`, inline SVG `icons`).
- `src/app/`: app shell, hash routing hook, `useGuide`, `ErrorBoundary`, `AppHeader`, `TabBar`, `UpdatePrompt`.
- `src/features/`: feature-owned UI modules (`catalog`, `guide`, `trackers`, `atlas`, `sync`).
- `src/i18n/`: `LocaleProvider` and feature-grouped dictionaries in `pt-BR.ts` and `en.ts`. Add every new string to both.
- `vite/`: Vite plugins (`guide-metas.ts` with tests, `pwa.ts`).
- `public/maps/<slug>/`: map images, served as `/maps/<slug>/<file>`.
- `scripts/`: Bun scripts for validation, map fetching (`fetch-maps.ts`, `map-pages.ts`), size/bundle gates, skill contract tests and icons.
- `.claude/skills/add-game-guide/`: workflow for adding a guide.

## Skill contract

Agents depend on these paths, commands and flags. Never move or rename them without updating `SKILL.md` in the same commit (`scripts/skill-contract.test.ts` enforces this in CI):

- `src/types/guide.schema.ts`
- `src/data/games/<slug>.<language>.json`
- `public/maps/<slug>/`
- `bun run validate-guides`
- `bun run fetch-maps` with `--slug`, `--manifest`, `--list` and exit codes `0` (saved), `1` (bad args), `2` (missing maps written to `tasks/missing-maps-<slug>.md`)

## Adding or updating a game guide

Follow `.claude/skills/add-game-guide/SKILL.md` step by step, and the rules in `.claude/skills/add-game-guide/references/guide-style-rules.md`. Claude Code loads it as a skill. Other agents should read both files before starting.

## Rules that protect user data

- Guide IDs are permanent. Never rename, reuse or recycle a card, subtask, tracker, checklist item or checkpoint ID in a published guide. Progress is saved by ID.
- When changing the saved progress format, bump `PROGRESS_SCHEMA_VERSION` and add a migration in `src/core/progress/envelope.ts`. Old data must keep loading.

## Conventions

- TypeScript strict (`exactOptionalPropertyTypes`, `noImplicitOverride`, `erasableSyntaxOnly`, `noUncheckedIndexedAccess`). Keep pure logic in `src/core/` with Vitest tests and 90% line coverage.
- Feature boundary: files in `src/features/*` may only import their own sibling files plus `core`, `hooks`, `ui`, `i18n`, `types` and `data`. Never import another feature or `src/app/` (enforced by Biome `noRestrictedImports`). Only `src/app/` wires features together.
- Source files stay at or under 200 lines (`bun run check:size`).
- UI is mobile-first: touch targets at least 44px, dark theme, respect safe areas.
- Commits follow Conventional Commits with a scope, in English, one logical change each: `feat(map): add map viewer`.
