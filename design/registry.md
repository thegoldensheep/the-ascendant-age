# The Ascendant Age content registry

Read [manifest.json](data/manifest.json) first. Load the JSON families relevant to the task. Each file identifies the version, family, TypeScript sources and its own data. The manifest includes the SHA-256 digest of each UTF-8 file. Version 1 describes the export format.

The running game reads TypeScript content definitions. Change those sources and run `npx tsx qa/registry.ts --test` to regenerate these documents. Omit `--test` for content validation only. Generated files overwrite previous exports.

## Validation

Passed. The exporter checks identifiers, technology prerequisites, production reachability, construction costs, unit and formation references, presets, magical effects and recipes, quest names, seasonal costs, realm connections to objectives and victory prerequisites. Passing these structural checks leaves economic balance and human playtime to playtesting.

Vitest passed 92 of 92 tests across 11 files during this export. This run covers the simulation and content logic. Browser and device checks are separate.

## Reading the data

- Treasury resources use lower-case keys. Factory stocks use item names. Each item’s exchange rate converts one lot into the listed treasury amount. A production recipe uses all listed inputs and requires all listed technologies. Basic production has an empty method code in the simulation.
- IDs follow the running simulation. Numeric references are zero-based indexes within the relevant family. Ages start at 1. Technologies are referenced by name. The Founding marker means no research is needed.
- Durations use simulation seconds unless a property specifies another unit. The world file records the standard seed and starting cities. Other seeds vary city locations. The world and realms use different grids.
- The spell file contains generated examples, separate from authored content. Use the indexed forms, targets, patrons and modifiers in faith.json to interpret the weave fields. Ritual gifts reflect the base effect without patronage.
- Formation templates resolve actual unit IDs separately for each age. Seasonal events expand the underlying scenario families by season. Site actions, devices, wonders and realm structures are different categories.
- Costs and action effects that depend on current game state still require the simulation code. For instance, the colony cost in a realm scales with level, while city needs depend on workers, household counts and policies. These exports contain data and reference cases, with no executable callbacks.

## Data families

- [technologies.json](data/technologies.json)
- [items.json](data/items.json)
- [recipes.json](data/recipes.json)
- [buildings.json](data/buildings.json)
- [units.json](data/units.json)
- [policies.json](data/policies.json)
- [civilization.json](data/civilization.json)
- [faith.json](data/faith.json)
- [spell-examples.json](data/spell-examples.json)
- [victory.json](data/victory.json)
- [realms.json](data/realms.json)
- [world.json](data/world.json)
- [events.json](data/events.json)

## Record counts

| Category | Count |
| --- | ---: |
| Ages | 6 |
| World hexes | 1536 |
| Treasury resources | 10 |
| Factory items | 228 |
| Production recipes | 350 |
| Alternate recipes | 122 |
| Strategic build actions (including new settlement) | 12 |
| Factory devices | 17 |
| Regional vehicles | 4 |
| Factory blueprints | 7 |
| Automation signals | 12 |
| Technologies | 192 |
| Hybrid projects | 36 |
| Cohorts | 72 |
| Promotions | 60 |
| Formation templates per age | 20 |
| Government types | 12 |
| Policies | 40 |
| Political blocs | 4 |
| Masterpieces | 6 |
| Civilization presets | 12 |
| Ancestries | 8 |
| Homelands | 10 |
| Traditions | 16 |
| Wonders | 30 |
| Great people | 16 |
| Patrons | 12 |
| Doctrines | 40 |
| Divine commissions | 60 |
| Rituals | 24 |
| Spell forms | 8 |
| Spell modifiers | 16 |
| Generated spell examples | 108 |
| Dilemmas | 6 |
| Event scenarios | 27 |
| Seasonal event variants | 108 |
| Victory paths | 6 |
| Realm templates | 12 |
| Realm buildings | 6 |
| Endless advancements | 20 |
| Megastructures | 15 |
