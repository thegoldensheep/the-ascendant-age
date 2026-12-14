# Regional events and seasonal recovery

The Chronicle presents a decision at minute 3 and every six minutes thereafter. The twenty opportunities to intervene in a standard two-hour game continue in endless play. The first 108 incidents each have a different name. The catalog combines 27 scenarios with four seasonal variants, yielding 72 threats and 36 opportunities. The season changes the resource at risk, preventive construction, cost of aid and recurring reward. A scenario determines the local story, service requirement, second payment and immediate reward.

## Calendar

| Season | Exposed stock | Mitigation | Seasonal aid | Three recurring payments |
| --- | --- | --- | --- | --- |
| Spring melt | Timber | Well | Stone | Food |
| High summer | Water | Farm | Timber | Gold |
| Autumn gales | Stone | Workshop | Iron | Timber |
| Deep winter | Food | Market | Gold | Knowledge |

The seasonal cycle is independent of Skytide. For incident number N starting at zero, season is N modulo 4. Scenario is (absolute seed + 5 × N) modulo 27. The region is owned city number (absolute seed + N) modulo the current number of owned cities in founding order. Freeze the issuing city, season and age at warning time. Local buildings count for their nearest owned city, with founding order breaking ties. A new building can change the decision while the deadline runs.

## Council decisions

The Chronicle provides a 180-second response window and logs a reminder with 30 seconds left. Let A be the age at issue.

- **Supply aid.** Pay 6 + 3A units of the scenario resource and 2 + A seasonal aid units. Combine the amounts when both requests use the same resource. Earn 12 + 7A units of the scenario reward immediately.
- **Use local services.** Meet the specified condition at decision time for a free response and 2A extra immediate reward. Building levels, congregations and masterpieces require the ceiling of A divided by 2. Other thresholds are one pact, one supplied seat, 100A factory output or 2A surveyed hexes.
- Both responses also yield 2 + A units of the seasonal reward at 60, 120 and 180 seconds after acceptance. Payments continue after the panel closes, including across a save.
- Declining or missing an opportunity earns 5 gold. Ignoring a threat strands the lesser of 12 + 8A units or 24% of the exposed stock rounded down. The indicated building halves exposure to 12%. No available stock means no recovery phase.
- Recovery lasts another 180 seconds. Meet the original service requirement or supply 3 + A seasonal aid units to recover the entire stranded amount. Recovery grants no extra rewards. Volunteers automatically restore half, rounded up, if the player accepts partial recovery or time runs out. A missed deadline cannot consume more than 12% of the exposed stock permanently.

For example, a spring threat in age I can strand 12 of 50 timber. A local well reduces this to 6. If prevention fails, a response costing 4 stone restores all the stranded timber. With the well and no response, three timber return automatically.

## Integration and verification

The `events` registry contains title and specification pairs. Event commands carry the displayed event index, start second and phase so a tap on an expired warning cannot spend against a replacement decision. Commands recheck stock and local services in the simulation. Aid, local intervention and full recovery each count as one resolved incident in `atlas.eventsWon`. Expired recovery is settled before opening a simultaneous new warning.

Run `npm test -- src/events.test.ts src/progressRuns.test.ts`. The tests cover all catalog entries and the complete schedule, duplicate taps, stale phases, live building effects, save continuity, automatic recovery, missed offers and all six victory paths.
