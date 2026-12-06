<div align="center">

<img src="public/icon.svg" width="88" alt="Companion Hub icon" />

# Companion Hub

**Pocket guides for the games you're playing.** Made for a phone propped next to the TV.

English · [Português](README.pt-BR.md)

<img src="docs/images/en/hero.webp" alt="Guide, Trackers and Atlas tabs on a phone" width="900" />

</div>

---

## What it is

Companion Hub turns a JSON file into a game guide you can actually use mid-session: short cards you tick off, clear steps when you need them, trackers for collectibles and an atlas of zoomable maps.

- **No backend.** It builds into static files and runs free on Vercel.
- **Offline.** Add it to your home screen and it keeps working without signal.
- **Your progress stays with you.** Saved in the browser, exportable as JSON.
- **New games in minutes.** An AI agent researches the game, grabs the maps and writes the guide for you.

## Contents

- [Tour](#tour)
- [Quick start](#quick-start)
- [Install on your phone](#install-on-your-phone)
- [Deploy to Vercel](#deploy-to-vercel)
- [Add a new game with an AI agent](#add-a-new-game-with-an-ai-agent)
- [How it works](#how-it-works)
- [Guide format](#guide-format)
- [Project layout](#project-layout)
- [Scripts](#scripts)
- [For AI agents](#for-ai-agents)

## Tour

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/en/guide.webp" alt="Guide tab with an open card" /><br />
      <b>Guide.</b> Cards stay one line when closed. Open one to see where to go, the steps in order and the gotchas. Missables are flagged in red, before the point of no return.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/en/trackers.webp" alt="Trackers tab with missables radar and counters" /><br />
      <b>Trackers.</b> Counters, collectible checklists and strategy notes, all defined in the guide. The missables radar lists everything you can still lose and jumps to its card.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/en/atlas.webp" alt="Atlas tab with areas, highlights and connections" /><br />
      <b>Atlas.</b> Every area with save points, NPCs, items and where it connects. Useful even before a map image exists.
    </td>
  </tr>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/en/map.webp" alt="Full screen map viewer" /><br />
      <b>Map viewer.</b> Pinch, double tap, scroll wheel and drag. Maps are cached for offline use the first time you open them.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/en/sync.webp" alt="Sync JSON dialog" /><br />
      <b>Sync JSON.</b> Copy, download or paste your progress to move it between devices. Paste works even when the JSON sits inside a longer message.
    </td>
    <td width="33%" valign="top">
      <b>Also</b>
      <ul>
        <li>Search ignores accents and matches names in both languages.</li>
        <li>Filters for missables only and hiding finished cards.</li>
        <li>Deep links to any card or area.</li>
        <li>App in English or Portuguese. Each guide follows the language you play the game in, so names match what's on screen.</li>
      </ul>
    </td>
  </tr>
</table>

## Quick start

You need [Bun](https://bun.sh) 1.3 or newer.

```bash
git clone <your-fork-url> companion-hub
cd companion-hub
bun install
bun run dev
```

Open http://localhost:5173 and pick **Crypt Echoes**, the demo guide. To try it on your phone over Wi-Fi, run `bun run dev --host` and open the Network address it prints.

## Install on your phone

Offline mode and the home screen icon need HTTPS, so use a deployed copy.

- **iPhone:** open the site in Safari, tap Share, then **Add to Home Screen**.
- **Android:** open it in Chrome and tap **Install app**.

When a new version ships, the app shows an **Update** button instead of swapping under you mid-game.

## Deploy to Vercel

1. Push the repo to GitHub.
2. In Vercel, choose **Add New Project** and import it.
3. Keep the defaults and deploy.

`vercel.json` already sets Bun, validates every guide before building, and adds the right cache headers. Every push to `main` deploys again.

## Add a new game with an AI agent

The agent does the research, downloads the maps, writes the guide and checks that everything builds.

**Claude Code.** Open the project and ask in plain words:

```text
Add a guide for Hollow Knight. I play it in English.
```

The `add-game-guide` skill asks a few quick questions first: which part of the game, the language you play in, where to get maps and how to split sections. Answer them, or say "use defaults".

**Cursor, Codex and other agents.** They read [`AGENTS.md`](AGENTS.md), which points to the same workflow. Ask the same way.

**When a site blocks map downloads,** the agent never fights the protection. It writes a checklist to `tasks/missing-maps-<game>.md`. Save those images in `public/maps/<game>/` with the listed names, then run `bun run validate-guides`.

## How it works

```mermaid
flowchart LR
  A["src/data/games/*.json"] -->|Zod schema| B["validate-guides"]
  A -->|meta only, at build| C["Game list"]
  A -->|one chunk per guide, on demand| D["Guide · Trackers · Atlas"]
  D <-->|per game and language| E[("localStorage")]
  E <-->|export and import| F["Sync JSON"]
  G["public/maps/<game>/*.webp"] --> D
  H["Service worker"] -.->|caches app, guides and opened maps| D
```

- Guides are plain JSON, validated by one Zod schema used by both the app and the CLI.
- The game list only bundles each guide's `meta`. Full guides load when you open them.
- Progress is saved per game and language under versioned keys, with migrations for future format changes. Removed cards drop out quietly when a guide is updated.
- Routing uses the URL hash, so deep links work on any static host.

## Guide format

One file per game and language: `src/data/games/<game>.<language>.json`, for example `hollow-knight.en.json`.

```jsonc
{
  "meta": { "slug": "hollow-knight", "title": "Hollow Knight", "language": "en", "version": "1.0.0",
            "sectionTerm": "Area", "spoilerPolicy": "zero", "navigationStyle": "relative-2d" },
  "sections": [{ "id": "s1-crossroads", "order": 1, "title": "Forgotten Crossroads", "cards": [
    { "id": "c-first-bench", "title": "Rest at the first bench", "areaLabel": "Dirtmouth",
      "summary": "Head right into the well and rest.", "missable": false,
      "details": { "whereToGo": "...", "steps": ["..."], "tips": ["..."] } }
  ] }],
  "trackers": [{ "id": "t-mask-shards", "type": "counter", "title": "Mask Shards", "target": 16 }],
  "atlas": [{ "id": "dirtmouth", "name": "Dirtmouth", "image": "dirtmouth.webp", "highlights": [] }]
}
```

- Full schema: [`src/types/guide.schema.ts`](src/types/guide.schema.ts).
- Writing rules for cards that stay readable mid-game: [`guide-style-rules.md`](.claude/skills/add-game-guide/references/guide-style-rules.md).
- A complete example: [`example-demo.en.json`](src/data/games/example-demo.en.json).

> **Never rename an ID once people use a guide.** Progress is saved by ID.

## Project layout

```text
src/
  components/      React UI: tabs, cards, dialogs, map viewer
  data/games/      Guide JSON files, picked up automatically
  hooks/           useGameProgress: saved progress with debounced writes
  i18n/            UI strings in English and Portuguese
  lib/             Pure logic with tests: storage, filters, routing, pan and zoom
  types/           Zod schemas for guides and saved progress
public/maps/       Map images per game
scripts/           validate-guides, fetch-maps, generate-icons
.claude/skills/    add-game-guide workflow and style rules
```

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

## For AI agents

Start with [`AGENTS.md`](AGENTS.md). It has the commands, conventions and the rules that protect saved progress. To add or update a guide, follow [`SKILL.md`](.claude/skills/add-game-guide/SKILL.md) step by step. A change is done when `bun run validate-guides`, `bun run test`, `bun run lint` and `bun run build` all pass.
