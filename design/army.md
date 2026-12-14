# Command · Field guide and simulation notes

## First campaign

Open **Command → Recruit** and train a Tribal Guard. At normal speed the first company takes 20 seconds. Choose **Send to seat → Northwatch**. The time on each destination is the travel forecast for the selected company, including terrain. Stay for six five-second control checks to raise your banner over an open seat. A supplied company must remain there for victory credit.

**Manage** lets you assign a posture, march to a selected hex, order a round-trip patrol, add waypoints, recall a company to its nearest depot, or pause at its current position. A march can include eight sequential destinations. Drills suspend seat control for 45 seconds. You can cancel a drill with another order, but the training fee is spent.

To recruit a full company at once, use **Plans**. Each preset picks available cohorts in the current age. A custom plan retains its original members and posture. Raise a copy by paying its training costs again. Modernization preserves earned experience.

To win **The Sovereign Banner**, research Military Ascension, hold four supplied seats and start a public commitment after minute 90. Maintain reserves of food and coin for both the commitment and supply convoys.

## Rules and data

The authoritative definitions are the exports of `src/army.ts`. IDs 0–71 are stable. Each age adds twelve cohorts. Each role has six selectable promotions whose values depend on the company's founding role. A company gains a promotion at each 100 XP step up to Legendary. Up to twelve companies may operate, each with up to eight cohorts. Each Watch Fort level adds three command points and shortens training. Exceeding command capacity lowers both movement speed and power.

Training deducts the full cost once and reserves command capacity. The cost includes four minutes of initial provisions. Every company independently requests a convoy at or below two minutes remaining, checked every ten seconds. Convoys cost the company's current food and coin rates multiplied by the missing reserve duration. Travel takes five seconds plus four seconds per hex from the nearest fort or town. A company without supplies releases its objective, falls back to a depot and recovers once supplies arrive. The timer can be managed manually.

Every five seconds a contested seat compares aggregate projected power and applies simultaneous pressure to rival resistance and the stationed companies. Morale, health and cohesion recover outside contests. A poor result can force withdrawal. Rivals announce a new challenge 180 seconds in advance. A civic pact with the claimant resolves the challenge peacefully. A company can spend 25 renown to recover morale and cohesion. A held seat builds cultural credit. Magic can raise power and iron supports a temporary equipment bonus.

## Foreign campaigns

Open **Command → Campaigns** after training a company. Choose one of three objectives in a rival settlement, inspect the forecast and confirm the declaration. This commitment draws the company off its current assignment. Other companies can join. The city keeps its population, culture and government. The separate influence system tracks the campaign and peace terms by map coordinates in `army.diplomacy`. Earlier saves without that field default to peace.

A valid pact protects all towns of a rival. Starting a campaign costs 15 favor in the target city. While active, rival trade is suspended and each suspended relation loses 10 trust through the civic system. Existing cargo remains accounted for. The operation costs 3 food and 2 coin every minute beyond the initial commitment.

| Objective | Upfront cost | Continuous hold target | Matched terms | Bonus |
|---|---|---|---|---|
| Border settlement | 8 food + 6 coin | 45s | Local autonomy | 30 culture |
| Open passage | 14 food + 10 coin | 60s | Joint council | 30 knowledge |
| Tributary charter | 20 food + 15 coin | 90s | Tribute | 30 coin |

Only stationed, supplied companies count toward city power. The threshold is fixed on declaration using the city's population and current age, so a Turning never changes the contracted target. Falling short costs half a second of progress per second and drains cohesion and support. Running out of time forces a ceasefire. The initial time budget is the travel estimate plus six minutes.

Once the objective is met, a three-minute provisional occupation begins. Missing upkeep or leaving the city unattended reduces civilian support by 3 every five seconds. Spending 8 food and 4 coin on relief adds 25 support and removes 3 exhaustion on a 30-second cooldown. War exhaustion rises by roughly 4 points per minute en route and 12 per minute in the city. Every point reduces company power by 0.3%. Peace restores 6 points per minute. At 70 exhaustion no new campaign may begin. At 100 exhaustion or zero support a ceasefire becomes compulsory.

| Peace term | Minimum support | Consequences |
|---|---|---|
| Local autonomy | 35 | 3 culture/min for 5 minutes, 20 favor, 10 trust, 10 exhaustion relieved |
| Joint council | 75 | 4 knowledge and 2 culture/min for 10 minutes, 10 favor, 25 trust |
| Tribute | 50 | 8 coin/min for up to 5 minutes, 20 favor and 15 trust lost, support falls by 8 each payment and the council halts collection below 20 |

Any qualifying settlement can be chosen. Signing grants a peace treaty, company experience and 10 renown. Matching the initial objective doubles renown and awards the listed bonus. Releasing an agreement voluntarily stops the yield, restores 5 favor and preserves peace. Withdrawal at any stage grants a two-minute ceasefire with no charter or objective rewards. A separately negotiated civic pact also ends the operation. Supplied companies occupying the city and those on active campaign orders return to their closest depot when peace is signed.

## Implementation scope

The current build models contests for seven strategic seats and one foreign campaign at a time. Occupation is provisional and the resulting sphere of influence consists of timed charters. There is no permanent annexation, editable chain of command above companies or vehicle-by-vehicle cargo simulation. Sea and sky cohorts share the hex map and affect travel through terrain affinity. Convoys use the civic inventory and delivery timers independently of factory belts. The player can stay entirely outside Command.

## Verification

Run `npm test -- src/army.test.ts src/progressRuns.test.ts`. The military tests cover registry validity, unaffordable or invalid inputs, deterministic travel and save continuity, supplies and recovery, promotions and upgrades, rival warning windows, pacts, terrain forecasts, patrol cancellation prior save compatibility, campaign costs, civilian support, relief, all three peace terms, automatic ceasefires and a complete pure military win through the public command API.

The pure military test pauses the starting plank yard, queues Military Ascension, leaves the civilian economy running, and at minute 76 trains four companies of two Aether Legions and one Sky Frigate each. They move to seats 1–4 at 79:10, commit at 90:00 and complete at 98:00 on the default map. This demonstrates feasibility for that seed and opening. It is not a measured human completion time or a claim of competitive balance.
