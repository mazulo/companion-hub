# Guide style rules

These rules decide whether a guide is usable mid-game, on a phone, at night. Follow all of them.

## Language and names

- Write the whole guide in `meta.language`, the language the player has the game set to.
- Use item, area, NPC, boss and menu names exactly as the game shows them in that language. If the player runs the game in English, write "Dirtmouth", never a translated name.
- Put the same name in the other language in `aliases` or `originalName`, so search works both ways.
- Quote dialogue options exactly as they appear on screen.

## Spoilers

With `spoilerPolicy: "zero"`, the default:

- No plot, lore, twists, character fates, endings or boss identities beyond their on-screen name.
- Describe what to do, not why it matters to the story. "Talk to the merchant twice" is fine. "The merchant is secretly the king" is not.
- Name a boss only when the player is about to fight it.
- Rewards are fine when they drive a decision: "gives the dash ability".

`minimal` allows naming upcoming areas and bosses. `full` allows story context.

## Directions and continuity (no teleporting)

- `navigationStyle: "relative-2d"` for side-scrollers and Metroidvanias: left, right, up, down, plus visible landmarks. Never north, south, east or west.
- `"cardinal"` only when the game has a compass or a map with cardinal labels.
- `"landmarks"` for 3D games without a compass: "past the broken bridge, toward the red tower".
- **Card-to-card bridge:** every card's `whereToGo` must explicitly connect from where the previous card ended (exact fast-travel point, bench/save, or exit sequence to reach this card's start). Never leave the player wondering how to get from Card A's end to Card B's start.
- **Step-to-step bridge (no teleporting):** never jump from landmark A in one step to area B in the next without stating the physical route between them. If entering the next zone requires climbing from a specific bench, taking an upper-left exit, breaking a hidden wall, or using a specific ability, state it explicitly in both `steps` and `walkthrough`.

## Cards

- **Granularity:** keep one major area, sub-zone, dungeon or questline per card. Never compress 2–3 distinct full zones (for example an exploration zone + a maze + a dungeon + a boss) into one crammed card — split them so each card can cover real landmarks, transitions and pickups instead of hand-waving "explore the area".
- **title:** short imperative, under 40 characters. "Get the Dash Cloak".
- **summary:** one line, under 140 characters. What to do, not how.
- **whereToGo:** start point (bridged from the previous card) and route in one or two sentences, with concrete landmarks and exits.
- **steps:** one action per step, in exact order, 2 to 6 steps. Short sentences. Include required dialogue choices and exact physical transitions (exits, hidden walls, elevators) between landmarks.
- **tips:** only real gotchas. Gold or item requirements, things that only appear later, enemies that respawn, softlocks. Leave it out instead of writing filler.
- **walkthrough:** optional long-form, self-contained walkthrough opened in the reader modal/sheet when the player wants full detail or gets stuck. Add it on every multi-area quest, dungeon, puzzle, boss encounter, or tricky route. **Never paraphrase `whereToGo` + `steps` into 1–2 short paragraphs** — if a player gets the same information from the summary bullets, the walkthrough failed. Write comprehensive IGN/GameFAQs-grade prose (typically 250–600 words, or longer for multi-area cards) broken into `### Subheading` sections per area, leg or phase, using blank lines (`\n\n`) between paragraphs, `**bold**` for landmarks/items/NPCs, and `- ` bullet lists where helpful. Cover all four layers:
  1. **Approach and entry:** exact starting bench/save/room from the previous card and every turn, exit, hidden wall or hazard to reach the target zone (never skip travel from the prior area).
  2. **Room-by-room route and pickups:** concrete visual landmarks, benches/saves, shortcuts, locked doors, hidden walls, NPCs, merchants, tools/charms/gear and collectibles along the path (never leave notable zone pickups unmentioned).
  3. **Mechanics, puzzles and combat:** exact puzzle solutions/inputs, boss attack telegraphs and safe punish windows, dialogue choices, and gear/prep advice.
  4. **Exit and aftermath:** exact exit/transition out of the zone, what unlocks, where it connects next, and what to check before leaving.
  Must still obey `spoilerPolicy` and `navigationStyle`.
- Split a card that needs more than 6 steps or spans multiple full zones.
- Write in your own words. Never paste paragraphs directly from a wiki.

## Missables

- Anything that can be locked out by progress gets `missable: true` and a `missableWarning`.
- The warning names the point of no return: "The merchant leaves once the elevator goes down."
- Put the missable card **before** the card that crosses the point of no return, in the same section or earlier.
- The point-of-no-return card says so in its summary: "Point of no return. Check missables first."

## Subtasks

Use `subtasks` for dense places: hubs, towns, shops, dungeons with several pickups, NPCs that need several visits. One subtask per concrete thing to collect or do (exact item, tool, charm, key, bench, NPC, or quest trigger), short label, optional `note` with cost, location hint or `"Optional"`. Never write vague catch-all subtasks like "Explore <area>" — name the actual items, NPCs and unlocks inside that area so nothing notable gets missed.

## Trackers

Add a tracker for each recurring mechanic:

- `counter` for anything counted toward a goal: shards, keys, NPC visits. Use `note` for the condition that matters, like "Have 4 before the second boss".
- `checklist` for global collectibles with a one-line location `hint`.
- `notes` for build advice, upgrade priority, economy tips. No spoilers.

The missables radar is built from the cards automatically. Never add it as a tracker.

## Atlas

- One area per in-game map region the player navigates.
- `highlights` use the kinds `save`, `npc`, `item`, `boss`, `shop`, `other`, each with a short label and optional note.
- `connections` list neighbor area names per direction, using the same direction style as the guide.
- An area without a map image still needs highlights and connections. Text alone has to be enough to navigate.

## Checkpoints

Checkpoints let a player who is already hours in mark everything up to where they are in one step.

- 5 to 15 per guide, at milestones a player remembers: a boss beaten, an ability gained, a region reached, a point of no return crossed.
- **title:** past tense, in-game names, recognizable on its own. "Beat Mantis Lords", "Got the Mantis Claw".
- **hint:** optional, one short line that helps the player confirm, like "You can climb walls". Nothing about what comes next.
- **doneSections** for sections fully covered by then, **doneCards** for cards done outside those sections. List what a typical player has done by that point, not every optional extra.
- Each checkpoint includes everything from the one before. For games with parallel routes, a checkpoint on another route sets `branch: true`.
- Missable cards can be listed. The app always asks the player whether they actually did them.

## Optional cards

Set `optional: true` on side content a player may skip without blocking progress: extra chests, side quests, collectibles. "Continue here" in the app skips optional cards so they never pin the player to the past. Missables are never optional; flag them as missable instead.

## IDs

- IDs are lowercase with hyphens: `c-dash-cloak`, `st-market-key`, `t-mask-shards`.
- Prefix by type: `s-` sections, `c-` cards, `st-` subtasks, `t-` trackers, `ci-` checklist items, `cp-` checkpoints. Atlas IDs are the area name in kebab case.
- Never rename, reuse or recycle an ID once a guide is published. Saved progress is keyed by ID.
- A second language for the same game reuses the same IDs for the same content.
