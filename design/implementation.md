# Implementation handoff

## Build status

This is a playable single-player alpha spanning the founding era, the two-hour victory race and post-game realms. A next developer should treat the executable rules and exported data as the reference for the current version. The original design has broader simulation and content targets.

| Area | Implemented | Further work |
| --- | --- | --- |
| World | 48×32 odd-row hex atlas, painted regional and world views, seeded cities, resource surveys and prizes, five rivals, nine councils and seven seats | Generate coastline, terrain art, ruins and landforms per seed. Add visibility memory and enforce it for AI. The current base geography is fixed. |
| Economy | Household groups, city governors, hiring, growth, trade convoys, regional extraction, civic goods, four political blocs | Full household wealth, health and migration histories, dissent across twelve interest groups, additional diplomatic and intelligence operations |
| Industry | 32×32 floor per owned city, recipes, machine queues, directional routing, power, program conditions, reusable blueprints and timed freight | Unique floor on every developed hex, rail blocks, scheduled trains on player-drawn track, physical pressure, dual-lane conveyors, electrical circuits, full environmental system and expanded facilities |
| Magic | Pantheon and arcane schools, tenets, shrines, devotion, instability, gradual conversion, quests, custom spells, recurring rites and shrine reach | Buildable conduit paths, more physical magical ingredients and local institutions, territorial effects for more spell forms |
| Military | Companies, supply timers, occupation agreements, strategic seats, campaigns, promotions, morale and relief | Editable higher formations, front drawing, integrated supply cargo and permanent civilian government changes |
| AI and outcomes | Five AI governments expand, compete for seats, trade and fund public projects. Six independently tested victory routes, score, continuation and new islands | AI uses aggregate budgets. Give AI equivalent production floors and pantheons, and deepen the project requirements. The player can lose the race but cannot be eliminated by city conquest in this version. |
| Presentation | Touch HUD, portrait and landscape arrangements, left-handed control option, optional music, reduced motion, original artwork, local saves, offline build | More art variants, spatial sound and adaptive score, physical iPhone performance and accessibility audits |
| Balance | Deterministic command-only paths, deadline and threshold tests | Matched-seed strategy trials, two-hour human playtests, long-save profiling on device and load tests under heavy network congestion |

Current build-site count is 12 strategic actions plus 17 factory device types and six realm buildings. Upgrading a structure changes its output. The design goal of 200 distinct placeable structures across all systems remains outstanding. Some rules operate at empire scale. In particular, the treasury and warehouse are shared, while machine inputs, cargo and regional route caches retain their own inventory.

## Simulation model

The React UI sends commands to a dedicated worker. Phaser renders the world background and sleeps between camera movements. A canvas supplies borders, grids and service roads. DOM elements provide selectable sites, units and sheets. Rendered state has no authority over the simulation.

Use `newGame(seed, difficulty, workshop)`, `apply(state, operation, payload)` and `advance(state, ticks)` from src/engine.ts for headless work. Ten ticks are one simulation second. Gameplay systems update at whole-second boundaries in the following order.

1. Update tides, age and events, then settle surveys.
2. Advance regional transport, factories, magic and civic services.
3. Update heritage, command, research, rivals and victory.
4. Store a treasury sample every thirty seconds.

Commands run in arrival order, including during pause. Commands normally return a toast string. Consumption and timers are guarded in their respective modules. The worker sends snapshots on commands, transitions and elapsed seconds. It stops at an outcome in the live game. Headless calls can advance into endless play. State uses ordinary JS numbers, with explicit rounding at service boundaries. The clock is integral. Cross-platform fixed-point replay hashes and command-journal recovery remain unimplemented.

The initial match is seed 27451. Every 540 seconds the six-minute ground phase and three-minute sky phase repeat. Every 1,080 seconds another age opens, up to age six. Every 360 seconds an incident can begin. Difficulty changes reserves and the rivals' commitment dates or starting gold. It does not apply hidden bonuses to outcomes. The optional starter production line can be disabled when creating a world.

## Regional supply

Surveying costs three food. Each expedition takes four seconds plus one or two seconds per hex from the closest city. Ruins yield triple the ordinary reward and 15 culture. Unoccupied surveyed hexes can be commissioned for twelve timber, eight stone and five gold. A civilization can staff two outposts per age plus one per city.

A deposit holds 600–1,500 units. Food, timber and mana recover four units per minute. The cache holds 64 units. Stewardship, Balanced and Intensive extract 4, 8 and 16 per minute before technology, with changes to land stress. A stressed crew stands down at 90%. Restoration costs twelve water and five food. Recalling a crew abandons the claim. The hex can still support civic construction.

A full vehicle deducts its fare and removes its cargo from the cache on dispatch. A trip records its destination type at departure. It pays out only once, including across save and load. Switching goods affects the next dispatch. A vehicle or destination change requires an idle carrier. Keep these rules intact when integrating local route placement with rail.

## AI continuation map

Consult [registry.md](registry.md) and [data/manifest.json](data/manifest.json) for the records and source files. Load the relevant subsystem documents before changing a rule.

- [Empire and trade](civic.md)
- [Ancestry, great people and wonders](heritage.md)
- [Production, rules and recipe register](industry.md)
- [Faith, spells and rituals](magic.md)
- [Military organization and campaigns](army.md)
- [Seasonal incidents](events.md)
- [Research, AI, victory and realms](progress.md)

The command-only benchmark in src/progressRuns.test.ts is the quickest way to see how each specialty reaches victory. Those matches use ordinary commands and one fixed seed. A passing benchmark is evidence of reachability, not a measurement of player experience or balance.

Keep version-one item and technology names and the order of index-addressed arrays stable across saves. Update the TypeScript source first, regenerate JSON with npm run verify, then build, retest and archive the distribution. Include a migration test whenever a persisted identifier changes.
