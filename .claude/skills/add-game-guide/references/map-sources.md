# Map sources

Use this priority list when gathering static area maps for `bun run fetch-maps`. Always prefer direct static image files over interactive web-tile viewers. Never work around Cloudflare challenges, captchas or logins.

## Tier 1: Direct static archives and open CDNs (check first)

- **Fextralife Wikis** (`<game>.wiki.fextralife.com`): strong coverage for Souls-likes, Action RPGs, Soulsvanias and CRPGs. Individual location and map pages usually embed direct static PNG/JPG/WebP maps.
- **Demajen** (`demajen.co.uk`): high-resolution area maps for Metroidvanias and 2D Souls-likes (Hollow Knight, Blasphemous, Bloodstained, Vigil, Ori, Ender Lilies, etc.).
- **VGMaps** (`vgmaps.com`): huge archive of full-resolution static PNG maps for retro, 2D, classic RPGs, Castlevania and older survival horror titles.
- **Steam Community Guides** (`steamcommunity.com/app/<appId>/guides` -> images on `images.steamusercontent.com` / `steamuserimages-a.akamaihd.net`): one of the most reliable sources for modern PC/console games, indies and survival horror; look for "100%", "All Maps" or "Collectibles Map" guides and pull direct CDN image URLs.
- **StrategyWiki** (`strategywiki.org`): open-license walkthroughs and maps; MediaWiki `api.php` serves clean direct URLs (`cdn.wikimg.net`).
- **Independent MediaWiki & Wikidot wikis** (`*.wiki.gg`, `hollowknight.wiki`, `uesp.net`, `*.wikidot.com`, `zeldadungeon.net`): `fetch-maps --list` automatically falls back to MediaWiki `api.php` if an HTML `/wiki/` page returns HTTP 403.

## Tier 2: Genre specialists and editorial walkthroughs

- **Survival horror:**
  - **Silent Hill Memories** (`silenthillmemories.net`): Silent Hill series (including newer entries), clean static area maps.
  - **Evil Resource** (`evilresource.com`): Resident Evil series room layouts and clean in-game map rips.
- **CRPG / JRPG:**
  - **GameBanshee** (`gamebanshee.com`): labeled static dungeon and region maps for classic and modern CRPGs.
- **Editorial walkthrough hubs with static images:**
  - **Game8** (`game8.co` -> `img.game8.co`): annotated area/mini-map images for modern RPGs, action games and survival horror.
  - **PowerPyx** (`powerpyx.com`): collectible guides often include clear static in-game map screenshots.
  - **GamePressure** (`guides.gamepressure.com`): labeled chapter/region maps on AAA and RPG guides.
  - **GamerGuides** (`gamerguides.com`), **GameWith** (`gamewith.net`), **Neoseeker** (`neoseeker.com`), **PSNProfiles** (`psnprofiles.com`).
- **Fandom** (`*.fandom.com` -> `static.wikia.nocookie.net`): HTML pages often return Cloudflare HTTP 403. Let `fetch-maps --list` query MediaWiki `api.php` automatically, or pass direct `static.wikia.nocookie.net/.../revision/latest` image URLs (the script strips `/scale-to-width-down/...` automatically).

## Tier 3: Interactive tile viewers (manual capture only)

- **MapGenie** (`mapgenie.io`), **IGN Interactive Maps**, **Wand**: these render dynamic tile layers with no standalone static PNG export (including MapGenie Pro, which adds progress tracking and custom notes rather than static image downloads).
- Do not pass interactive map viewer URLs to `fetch-maps`. If no Tier 1 or Tier 2 static map exists, set `image: null`, document the areas in `tasks/missing-maps-<slug>.md`, and tell the user they can drop captured PNG/JPG images into a local folder and run:
  ```bash
  bun run fetch-maps --slug <slug> --from-dir <folder>
  ```

## Quick search patterns

Start with focused queries by genre before doing broad searches:

- `"<game>" map site:wiki.fextralife.com OR site:demajen.co.uk OR site:vgmaps.com`
- `"<game>" map guide site:steamcommunity.com/sharedfiles`
- `"<game>" "<area>" map site:game8.co OR site:powerpyx.com OR site:guides.gamepressure.com`
- `"<game>" maps site:wiki.gg OR site:strategywiki.org OR site:silenthillmemories.net OR site:evilresource.com`
