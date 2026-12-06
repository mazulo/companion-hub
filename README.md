<div align="center">

<img src="public/icon.svg" width="88" alt="Companion Hub icon" />

# Companion Hub

**Ask your AI agent for a guide to any game. Get a pocket app for your phone.**

English · [Português](README.pt-BR.md)

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fmazulo%2Fcompanion-hub&project-name=companion-hub&repository-name=companion-hub)
[![Deploy to Netlify](https://www.netlify.com/img/deploy/button.svg)](https://app.netlify.com/start/deploy?repository=https://github.com/mazulo/companion-hub)
[![Deploy to Cloudflare](https://deploy.workers.cloudflare.com/button)](https://deploy.workers.cloudflare.com/?url=https://github.com/mazulo/companion-hub)

<img src="docs/images/en/hero.webp" alt="A generated guide open on a phone: Guide, Trackers and Atlas tabs" width="900" />

</div>

---

## What it is

Companion Hub is an **agent skill** plus everything that skill needs to deliver a finished guide.

You name a game. The `add-game-guide` skill researches the progression, the missable quests and the maps, writes a guide that follows strict play-friendly rules, checks it, and this repo turns it into an offline app you keep on your phone while you play.

- **Any game.** Metroidvania, RPG, soulslike, the DLC you never finished. You choose how much of the game to cover.
- **The research is done for you.** Recommended order, points of no return, dialogue choices, item requirements, maps per area, with every source listed in the guide.
- **Written for playing, not reading.** No spoilers, directions that match the game's camera, missables flagged before you can lose them, names exactly as the game shows them in your language.
- **Yours to keep.** Static files on free hosting, works offline, progress saved on your device.

## Demo

From `git clone` and asking your agent for a guide to using the generated app on a phone:

<p align="center">
  <a href="docs/demo.mp4">
    <img src="docs/demo.gif" alt="Companion Hub walkthrough: git clone, agent skill prompt, checkpoint resume, guide, trackers, crisp map zoom and Sync JSON" width="900" />
  </a>
</p>

<p align="center">
  <sub>Click to open the full 720p 30fps video: <a href="docs/demo.mp4"><code>docs/demo.mp4</code></a></sub>
</p>

## How it works

```mermaid
flowchart LR
  U["You: 'Add a guide for Hollow Knight'"] --> S["Agent runs the add-game-guide skill"]
  S --> R["Researches progression, missables and names"]
  S --> M["fetch-maps downloads and optimizes maps"]
  R --> J["Writes the guide JSON"]
  M --> J
  J --> V["validate-guides, tests and build"]
  V --> P["Offline app on your phone"]
```

1. **Intake.** The skill asks a few quick questions: which part of the game, the language you play in, where to get maps, how to split sections. Or you say "use defaults".
2. **Research.** It reads wikis, official sources and guides, and flags anything it couldn't confirm instead of guessing.
3. **Maps.** `fetch-maps` downloads each area's map and converts it to WebP. If a site blocks it, the skill never fights the protection. It hands you a checklist of what to drop in by hand.
4. **Guide.** It writes `src/data/games/<game>.<language>.json` following the [style rules](.claude/skills/add-game-guide/references/guide-style-rules.md).
5. **Checks.** The task only counts as done when the guide validates, tests pass and the app builds.
6. **Play.** Open the app, pick the game, start ticking things off.

## Quick start

You need [Bun](https://bun.sh) 1.3 or newer and an AI coding agent.

```bash
git clone https://github.com/mazulo/companion-hub.git companion-hub
cd companion-hub
bun install
```

Open the folder in your agent and ask for a guide:

```text
Add a guide for Hollow Knight. I play it in English.
```

Then see it:

```bash
bun run dev
```

Open http://localhost:5173. A demo guide, **Crypt Echoes**, is already there if you want to look around first.

### Supported agents

| Agent | How it picks up the workflow |
| --- | --- |
| Claude Code | Loads `add-game-guide` as a skill automatically |
| Cursor, Codex and others | Read [`AGENTS.md`](AGENTS.md), which points to the same workflow |

Claude Code is the one tested end to end today. Broader support is planned for the open source release.

## The app your guide becomes

<table>
  <tr>
    <td width="33%" valign="top">
      <img src="docs/images/en/guide.webp" alt="Guide tab with an open card" /><br />
      <b>Guide.</b> Cards stay one line when closed. Open one to see where to go, the steps in order and the gotchas. Missables are flagged in red, before the point of no return.
    </td>
    <td width="33%" valign="top">
      <img src="docs/images/en/trackers.webp" alt="Trackers tab with missables radar and counters" /><br />
      <b>Trackers.</b> Counters, collectible checklists and strategy notes the skill created for this game. The missables radar lists everything you can still lose.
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
      <b>Sync JSON.</b> Copy, download or paste your progress to move it between devices.
    </td>
    <td width="33%" valign="top">
      <b>Also</b>
      <ul>
        <li>Search ignores accents and matches names in both languages.</li>
        <li>Filters for missables only and hiding finished cards.</li>
        <li>Deep links to any card or area.</li>
        <li>App interface in English or Portuguese.</li>
      </ul>
    </td>
  </tr>
</table>

## Put it on your phone

Offline mode and the home screen icon need HTTPS, so deploy it first. It's free.

1. Click one of the deploy buttons at the top. Each one copies the repo to your GitHub account and deploys it. Vercel is the main target; Netlify and Cloudflare work from `netlify.toml` and `wrangler.jsonc`.
2. Every build validates the guides first, and the right cache headers are already configured for all three.
3. **iPhone:** open the site in Safari, tap Share, then **Add to Home Screen**. **Android:** open it in Chrome and tap **Install app**.

Every new guide you generate and push shows up on your phone after the next deploy. The app offers an **Update** button instead of swapping under you mid-game.

For step-by-step instructions on one-click buttons, CLI deploys from a local branch and custom domains on Vercel, Netlify and Cloudflare Workers, see the [deployment guide](docs/DEPLOY.md).

## Under the hood

- **Guides are data.** One JSON file per game and language, checked by a single Zod schema shared by the app and the CLI. Schema: [`src/types/guide.schema.ts`](src/types/guide.schema.ts). Full example: [`example-demo.en.json`](src/data/games/example-demo.en.json).
- **Loads only what you open.** The game list bundles each guide's `meta`. A full guide loads when you pick it.
- **Progress is safe across guide updates.** Saved per game and language under versioned keys with migrations. IDs are permanent, so regenerating or extending a guide keeps what you already ticked.
- **Works on any static host.** Hash routing, so deep links need no server rules.
- **Offline by default.** A service worker caches the app and every guide, and keeps each map after its first view.

## Project layout

```text
.claude/skills/add-game-guide/   The skill: workflow and style rules
scripts/                         validate-guides, fetch-maps, map-pages, quality gates, icons
vite/                            Build plugins: guide metadata index, PWA config
src/data/games/                  Generated guides, picked up automatically
public/maps/                     Map images per game
src/
  app/                           App shell, routing hook, error boundary, header, tab bar
  features/                      Feature UI: catalog, guide, trackers, atlas, sync
  core/                          Pure logic with tests: progress store, filters, resume, pan/zoom
  hooks/                         ProgressStoreContext bridging the store into React
  ui/                            Shared primitives (Button, Card, Badge, Sheet, SVG icons)
  i18n/                          UI strings in English and Portuguese, grouped by feature
  types/                         Zod schemas for guides and saved progress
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

Start with [`AGENTS.md`](AGENTS.md): commands, conventions and the rules that protect saved progress. To generate or update a guide, follow [`SKILL.md`](.claude/skills/add-game-guide/SKILL.md) step by step. Done means `bun run validate-guides`, `bun run test`, `bun run lint` and `bun run build` all pass.
