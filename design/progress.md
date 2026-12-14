# Research, victory and continuing play

## Find a path

Open **Victory** and pick a project. **Queue discoveries** schedules a complete research path for that project, including prerequisites. The game studies the next affordable step in simulation time. A future age does not block a different field's ready work. The first ready field has priority for knowledge. Queue up to 12 discoveries. Removing a discovery also removes any later plans that need it. **Study** spends accumulated knowledge immediately even while paused.

Each field has six ages. Research any one technology in a field to unlock the next age of that field when the world reaches it. Every technology pays a resource dividend at the next minute boundary. Spiritual yields require a founded faith. Industry unlocks six recipes per technology and specific factory devices. Military discoveries improve command, movement, recovery and organization. Magic improvements apply to believers. Civilization, Culture and Diplomacy discoveries grant one percentage point to gold, culture and favor respectively.

The **Hybrid exchanges** option in the discipline list contains 36 additional discoveries, six in each age. Each requires a technology in both listed disciplines within that age. Pay knowledge once to establish a standing exchange. Each active exchange checks stock once a minute in activation order and always leaves at least 25 units of its input. Turn exchanges off and on to change their priority.

## Commit to a project

At minute 90, select an eligible route and commit. Only one project can advance at a time. Prepay the listed supplies once per 60 seconds of progress. Interruptions retain unused prepaid time. A missing requirement, suspension or switching to a different route loses one second of progress every two seconds. The first civilization to accumulate 480 seconds wins. Qualifying in the same simulation second shares the outcome. If no project finishes, the highest score at minute 120 wins.

| Project | Required discovery | Additional requirements | Cost per active minute |
| --- | --- | --- | --- |
| The Infinite Engine | Industrial Ascension | 3 cities, 3 workshop levels, 3,000 manufactured goods | 8 iron and 4 timber |
| The Sovereign Banner | Military Ascension | 4 supplied seats | 8 food and 4 gold |
| The Apotheosis | Magical Ascension | 12 congregations, instability under 75 | 10 mana and 4 devotion |
| The Eternal Legacy | Cultural Ascension | 6 masterpieces, 3 gallery levels | 8 culture |
| The Concord of Nations | Diplomatic Ascension | 6 council endorsements | 12 gold |
| The Heart of Aevora | Civil Ascension | 1,200 manufactured goods, 2 supplied seats, 6 congregations, instability under 75 | 4 iron, 6 mana and 6 food |

The **Victory** tab publishes the score breakdown. The three pillars earn up to 300, 100 and 50 points in descending order of completion relative to their goal. A completed wonder counts as two discoveries. Targets and caps are in `scorecard`. The results table freezes as soon as the match ends.

## Rival governments

Each rival starts from its capital and uses a compact simulation of revenue, research, expansion, influence and project funding. Rivals add up to three genuine cities each, on land, respecting starting city spacing. A rival pursuing seats can occupy neutral, vacant locations late in the match. A proposed commitment has a seeded earliest date and a two-minute public warning. A government needs at least 45 discoveries, paying 12 gold per active project minute. Industry additionally requires three cities. Military and hybrid bids check actual control of four or two seats respectively.

The **Rivals** tab shows the current scores, estimated commitment dates and active progress. Spend gold and culture to appeal an active bid. An appeal stalls it for 30 seconds and reverses up to 90 seconds. Each rival may face two appeals. The second costs twice as much.

Rival production and scoring are aggregate models. Rivals do not yet operate their own full factory floors, divine networks or household editors. Their score tracks population, settlements, science, treasury and influence. Player victory uses the six simplified project checks above. In particular, manufacturing is cumulative and omits the proposed requirement for four distinct advanced production chains.

## Realm gates

Any outcome unlocks the **Realms** tab. Resume the clock in the same save. A gate spends gold, stone and knowledge to open a crossing to one of 12 worlds. The seed and order of exploration assign a climate. Each colony imports one material from the home economy in return for a different commodity once per minute, leaving a reserve of 25. Expand a colony to increase both flows. Pause convoys independently. Every 20–40 minutes a new realm request offers six minutes to supply a shipment in return for knowledge and gold.

Discoveries scale in cost by 1.28 per level. Twenty fields improve supplies, calm instability or adjust portal throughput and costs. Fifteen megastructures give permanent benefits. Each crossing opens a separate illustrated 19-island map. Survey neighbors from the central gate, then choose where to establish colonies, works, depots, academies or refuges. A survey costs 8 food and 8 timber on the inner ring, 14 each on the shore, and requires 12 seconds. Each crossing has its own crew. Removing buildings frees space without a refund.

A colony adds a convoy. Works export eight more goods, doubled on ridges. Depots save one unit of imports, three in a grove, to a minimum of one per colony. Academies supply five knowledge or twelve at a spring. A successful delivery adds three strain for each new colony, two for each works and one per academy or depot. Refuges subtract five, or eight at springs. At 70% strain, exports halve. Resting or missing a delivery removes six strain per minute. Complete the local objective and restore the outlying ruins to relieve four strain and raise exports permanently by 50%. Existing saves keep all former colony levels at the central gate, and the map is generated on first use.

These are smaller strategic island networks. Home cities still contain the detailed workshop floors. The 75% savings cap prevents further cost research once reached.

## Validation

The canonical registries are the exports of `src/progress.ts`. Technology names serve as cross-module keys. Stable slug IDs support content export. Use `npm test -- src/progress.test.ts src/progressRuns.test.ts src/progressWorld.test.ts` for dependency, economic, result, persistence and complete-match tests.

The six independent runs all start from the default seed. They issue ordinary commands and advance every simulation step. Nonindustrial runs pause the starter yard at time zero. Each run researches only its chosen discipline, announces a project at minute 96 and reaches victory at minute 104. These demonstrate feasibility for one set of openings. They do not establish strategic balance or estimate human completion time.
