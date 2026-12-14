# Cities, government, culture and trade

Open an owned city's panel to direct its workforce. Open a foreign city to negotiate. The Ledger gives the empire's recurring civil income. It includes flat research and heritage income but excludes caravan settlements, factory transactions, projects, magic and army upkeep. Stocks are shared by the empire. A city, a diplomatic relationship and a destination are identified by immutable map coordinates, so changing the capital's name preserves orders.

## Population and the economy

Rates are per simulated minute, credited at one sixtieth each second. Each city produces 7 water and 1 gold before workers. A resident consumes 0.5 food and 0.4 water per minute. Production bonuses add together before consumption. Stocks cannot go below zero.

| Job | Base output per resident | Related building and additional output per level |
| --- | --- | --- |
| Farmer | 2 food and 0.6 water | Farm 4 food, well 5 water |
| Forester | 1 timber | Sawmill 4 timber |
| Miner | 2 stone and 1 iron | Quarry 3 stone and 1 iron, workshop 1 iron and 1 timber |
| Trader | 2 gold | Market 4 gold |
| Scholar | 2 knowledge | Library 4 knowledge |
| Artist | 1 culture | Gallery 2 culture |

The six ages multiply scholar and library production by 1, 2, 4, 6, 9 and 12 respectively. Aurelia opens with 12 residents and one farm, sawmill and quarry. Its net civil rates before external bonuses are 4 food, 4 water, 6 timber, 5 stone, 2 iron, 5 gold, 6 knowledge and 1 culture. Balanced growth to 16 residents yields 96 knowledge per minute in age VI.

A city's 16 beds grow by 8 per nearby level of Homes. Assign each house to the nearest city by hex distance, breaking ties in favor of the older settlement. A free bed and shared reserves of 12 food and 10 water permit growth. One resident joins after 90 + 5 × population seconds of work, adjusted for growth bonuses. Shortages retain partial progress. Crowding halts growth. Nobody disappears at zero food.

Balanced, Granary, Foundry, Exchange, Academy and Atelier governors repeat their twelve-person hiring sequences. A manual job transfer disables automatic assignment for that city and subsequent arrivals become farmers. To resettle a household, spend 2 food and reserve one free bed. Departure removes a worker immediately, leaving at least one resident at home. Arrival follows 15 + 2 × distance seconds later. Towns honor reservations even when a house is removed in transit.

## Politics and research

Two governments unlock each age. A change costs 8 culture and blocks the next reform for 180 seconds. Four policy slots choose one of ten age-gated policies each. The exact bonus tables and government preferences live in the `governments` and `policies` registries in `src/civic.ts`.

| Slot | Faction | Bonus at 65 approval |
| --- | --- | --- |
| Economic | Guilds | +5% timber, stone and iron |
| Social | Commons | +15% population growth |
| Strategic | Legions | 5% army supply savings |
| Philosophical | Scholars | +5% knowledge and culture |

Approval starts at 50. The government's favored faction gains 20 and each occupied policy slot grants 15 to its faction. Empty water, empty food and any overcrowding each reduce all approvals by 15. Below 40 the faction's effect reverses. Civil supply savings cap at 65% before military calculations. Each Civilization, Culture or Diplomacy discovery adds one percentage point to gold, culture or favor gains respectively. Magic can improve all civil output and favor gains.

## Art and legacy

One studio works at a time. Pay the full cost once. Each work grants a permanent bonus on completion. Patronage increases studio speed. For the cultural victory path, finish both works in each of the three disciplines and maintain three gallery levels. The shared victory rules also require Cultural Ascension and the final project.

| Commission | Age | Discipline | Cost | Base time | Benefit |
| --- | --- | --- | --- | --- | --- |
| The Glass Arcade | II | Architecture | 20 culture, 35 stone, 20 timber | 2 min | +10% gold |
| Chronicle of Rain | II | Literature | 30 culture, 35 timber, 40 knowledge | 2.5 min | +15% water |
| Anthem of Roads | III | Music | 40 culture, 35 gold, 15 iron | 3 min | +25% caravan speed |
| Library of Tides | IV | Architecture | 60 culture, 65 stone, 50 gold | 3.5 min | +15% knowledge |
| The Unwritten Map | V | Literature | 80 culture, 150 knowledge, 70 timber | 4 min | +20% favor |
| The Sixfold Canon | VI | Music | 100 culture, 80 gold, either 45 mana or 250 knowledge | 4.5 min | +10% civil production |

## Councils, rival courts and caravans

Nine independent councils start at 10 favor. Rivals begin at zero. Earn 60 favor and spend 25 gold plus 12 culture for a council's permanent endorsement. Six different endorsements qualify for the diplomatic victory path alongside Diplomatic Ascension and the final project.

A 12-gold gift earns 15 favor, with a 90-second cooldown per city. Rival agendas evaluate once a minute. Mercantile rulers prefer active trade, traditionalists monarchy, scholars three discoveries per current age, isolationists at most two player cities and devout rulers 50 devotion. Matching an agenda grants 1 favor. Idle unmet relationships lose 1 favor down to −20. Friendly trade and pacts improve ties. Positive gains apply diplomacy bonuses and cap at 100.

At 30 favor, a 20-gold pact lasts 5 minutes. At 40 trust and 30 favor a league costs 35 gold and 5 culture for 15 minutes. Treaties grant 1 favor and 2 trust each global minute, reduce trade margins and resolve the signatory's seat challenges. Challenges otherwise suspend its caravans and cost 10 trust once. A suspended trip can wait, resume when the dispute ends, or recall its exact prepaid cargo once.

Each foreign city supports one caravan. Buy or sell 10 units of food, water, timber, stone or iron. Their base lot prices are 10, 10, 12, 14 and 25 gold. Local specialties multiply the price by 0.8. A rotating five-minute request multiplies the requested good's price by 1.15. Local stocks change by 10 on arrival, within ±40, then move two units toward equilibrium each minute. Multiply prices by one minus stock divided by 100. Add the margin to purchases and subtract it from sales. The margin starts at 20%, falls to 10% under treaty, and falls another percentage point for each 25 trust. Round costs up and proceeds down.

Pay at dispatch and settle once after the ceiling of (30 + 3 × hex distance from capital) divided by the caravan speed multiplier. Each delivery grants 5 favor and 4 trust. Selling a requested good doubles both rewards. Price, cargo and demand eligibility lock at departure. Repeating routes check the new quote after each delivery and close if cargo or funds run out. Stopping a repeat leaves the current delivery intact.

## Verification

Run `npm test -- src/civic.test.ts`. The suite covers opening yields, idle growth, labor conservation, shortage recovery, migration through a save, reform lockouts, all six secular commissions, changing prices, interrupted trade, refunds and distinct endorsements.
