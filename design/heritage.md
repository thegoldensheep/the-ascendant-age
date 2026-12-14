# Heritage and world wonders

A civilization starts with the Hearthborn ancestry, River cradle homeland, Communal Living and Free Thinkers. The player can change its charter once for free before minute 18. Subsequent reforms cost 80 gold plus 20 per age and 25 culture plus 5 per age. The charter editor sends the quoted price with the order. If an age changes before the worker receives that order, no resources are spent.

## Content

The source registries contain eight ancestries, ten homelands, sixteen traditions, twelve preset combinations and thirty wonders. Each civilization uses one ancestry, one homeland and two different traditions. Presets follow the same selection rules. Renaming a capital leaves its coordinates, settlement economy and route identifiers unchanged.

The homeland describes the settlers’ origin. It modifies resource income and does not reroll the map. Trait and wonder descriptions are derived from their income records. Income applies each simulation second at one sixtieth of the displayed rate, with a zero floor on stock. A scaling factor applies up to six times. Mana and devotion require a congregation. Active effects appear in the Heritage ledger.

## Construction races

Each age announces one to three rival finish times for wonders. The deadlines use the world seed, age and wonder index. They remain visible in the Wonders tab throughout the age. Rivals follow scheduled deadlines independently of their treasury or supply network. A player completion on the deadline wins a tie. World wonders can only be completed once. Their city is stored by coordinate and can be located from the completed collection. Each contributes two research equivalents to the final score.

Only one project can be active. A wonder consumes its full budget from the common stock at commissioning. Every second commits one unit of work. Extra crews grant thirty units immediately and stop after two hires. Cancellation returns the unused share of the reserved cost. Losing a race returns 70 percent of that unused share. Each item refund rounds down. Hired crew expenses are final.

## Great people

Sixteen named specialists contribute one-time commissions. A qualifying institution adds thirty seconds of progress at each half-minute checkpoint. If an institution closes while a specialist is ready and waiting, the specialist spends three minutes in a rival court. That court gains 20 gold. Restoring the institution lets the player attract the specialist again. Completed commissions remain in the record and cannot be repeated.

## Verification

Run `npm test -- src/heritage.test.ts`. Scenarios cover the twelve presets, secular income, stale reform prices, specialist commissions and departures, construction costs, save continuity, race outcomes, partial refunds and duplicate orders.
