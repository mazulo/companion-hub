# Companion Hub

Pocket guides for the games you're playing, made for a phone propped next to the TV.

Each guide is a JSON file with a checklist split into sections, short cards that open into clear steps, trackers for collectibles, and an atlas of areas with zoomable maps. Progress stays in your browser, works offline, and can be exported as JSON to move between devices.

There's no backend. The whole thing builds into static files and runs on Vercel for free.

## What you get

- **Guide tab:** cards you check off as you play. Each one opens into where to go, step by step, and the gotchas worth knowing. Filter by missables, hide what you finished, search in either language.
- **Trackers tab:** counters, collectible checklists, strategy notes, and a missables radar that lists everything you can still lose.
- **Atlas tab:** areas with save points, NPCs, items and connections. Maps open full screen with pinch, double tap and drag.
- **Offline:** add it to your home screen and it keeps working without signal.
- **Sync JSON:** copy, download or paste your progress. Paste works even if the JSON is buried in a longer message.
- **Two languages:** the app runs in Portuguese or English. Each guide is written in the language you play the game in, so names match what's on screen.

## Run it locally

You need [Bun](https://bun.sh) 1.3 or newer.

```bash
bun install
```

```bash
bun run dev
```

Open http://localhost:5173. To try it on your phone over Wi-Fi, run `bun run dev --host` and open the Network address it prints.

## Deploy to Vercel

1. Push this repo to GitHub.
2. In Vercel, choose **Add New Project** and import the repo.
3. Keep the defaults and deploy. `vercel.json` already sets Bun, the build command and the cache headers.

Every push to `main` deploys again. On iPhone, open the site in Safari, tap Share, then **Add to Home Screen**.

## Add a guide for a new game

An AI coding agent does the research, downloads the maps, writes the JSON and checks that everything builds. The workflow lives in `.claude/skills/add-game-guide/`.

**Claude Code:** open the project and ask for it in plain words:

```text
Add a guide for Hollow Knight. I play it in English.
```

The `add-game-guide` skill asks a few quick questions first: which part of the game, the language you play in, where to get maps, how to split sections. Answer them, or say "use defaults".

**Cursor, Codex and other agents:** they read `AGENTS.md`, which points to the same workflow. Ask the same way. Full support for these is planned for the open source release.

When the agent can't download a map because the site blocks it, it writes a checklist to `tasks/missing-maps-<game>.md`. Save those images in `public/maps/<game>/` with the listed names and run `bun run validate-guides`.

## Writing or editing a guide by hand

Guides live in `src/data/games/<game>.<language>.json`, for example `hollow-knight.en.json`. Start from `example-demo.en.json`. The schema in `src/types/guide.schema.ts` lists every field, and `.claude/skills/add-game-guide/references/guide-style-rules.md` explains how to write cards that stay readable mid-game.

Never rename an ID once people use the guide. Progress is saved by ID.

## Scripts

| Command | What it does |
| --- | --- |
| `bun run dev` | Dev server |
| `bun run build` | Type check and production build |
| `bun run preview` | Serve the production build locally |
| `bun run test` | Unit tests |
| `bun run lint` | Lint and format check |
| `bun run format` | Fix formatting |
| `bun run validate-guides` | Check every guide and its map files |
| `bun run fetch-maps` | Download maps and convert them to WebP |
| `bun run icons` | Rebuild app icons from `public/icon.svg` |
