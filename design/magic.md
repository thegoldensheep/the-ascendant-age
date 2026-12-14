# The Apotheosis

## The player's promise

A congregation begins as a local source of devotion. It becomes the next point of departure for travelers. Choose between a compact shrine network that sustains powerful miracles and a far-flung faith that makes new cities cheap to reach. A small empire can win without founding a second city, producing a single factory item or fielding an army. A secular academy offers a second entry into spellcraft without the obligations of a pantheon.

**First five minutes.** Select Magic. Name the faith, choose one patron and two tenets in distinct traditions, and spend 20 devotion. The starting shrine produces 2 mana and 0.25 essence per minute. A population of 12 plus one congregation generates 2.45 devotion per minute before bonuses. Spend the initial mana on a short blessing or save it for a rite. In Quests, give the founding patron their preferred gift for an immediate favor gain. In Pilgrims, compare the shortest journeys. Build additional shrines to run missions concurrently.

**Long game.** Ages II–VI expand the pantheon, available spell magnitude, automatic spell slots, doctrine and pilgrimage capacity. Higher tiers of research add bonuses and eventually automate the ritual board. At age IV each patron reveals a greater rite. In age VI pursue Magical Ascension, 12 congregations and instability below 75, then fund the public Apotheosis commitment in Victory. The same cities, miracles and faith continue after victory.

## Canonical records

The new faith rules live in `src/magicFaith.ts`. It defines the three holiday schedules, six public controversies, affiliation records and faction effects. The engine uses the ordered arrays in `src/magicLore.ts`. Indexes are permanent save IDs. Preserve order across saves. Each deity has a personal gift, rival, offering commodity, two named ceremonies and a five-quest story. Index pairs six apart are rivals. The same table defines the 40 tenets, 36 research effects, eight spell forms, seven targets, 16 modifiers, 60 quest titles and reward resources. Read `src/magic.ts` for cost formulas, command guards and timing.

| Patron | Domain | Passive | Offering | Lesser rite | Greater rite |
|---|---|---|---|---|---|
| Elyra | Life | Civic output | Food | First Breath | Return of Spring |
| Varkhon | Flame | Factory speed | Wood | Hearthsong | The Living Forge |
| Neris | Tide | Mana | Water | Silver Estuary | Ocean of Stars |
| Orun | Stone | Stability recovery | Stone | Quiet Earth | Sleeping Mountain |
| Vaelis | Storm | Unit power | Iron | Thunder March | Hosts of Heaven |
| Sylvara | Nature | Essence | Food | Root Communion | Forest of Mirrors |
| Aurel | Light | Devotion | Gold | Open Lanterns | Dawn Without End |
| Nymera | Shadow | Pilgrim speed | Wood | Silent Path | Night Caravan |
| Ilyon | Mind | Rite speed | Water | Gathered Thoughts | The Many Minds |
| Chronael | Time | Spell duration | Stone | Long Dusk | Unbroken Hour |
| Morven | Death | Goodwill | Gold | Feast of Ancestors | Council of Ghosts |
| Azhar | Void | Spell strength | Iron | Hollow Moon | Stars Unbound |

### Secular scholarship or a public faith

A secular empire has no automatic religious activity. For optional arcane study select **Arcane academy**, choose a domain and spend eight knowledge. Learn one domain per age in total. Tuition equals 8 × the new number of domains. The academy unlocks the spell composer, automated casting, mana storage and ley control. Its shrines collect mana and essence without devotion, tenets, patron bonuses, divine quests, rituals or congregation credit. Purification uses 5 knowledge and 10 water. The academy can found a faith later and retain its learned domains. It cannot claim Apotheosis without meeting the same tests as any believer.

At founding, expand **Emblem, holy day & divine names**. Mix 12 symbols with 12 colors, rename each patron and select a feast. Under Creed, change this identity at any time. Each feast repeats every nine minutes. First Dawn adds 6 devotion, Lantern Vigil removes 12 tension and Starfall adds 8 mana. Switching dates cannot bring a reward forward. Default names persist unless overridden, and domain IDs stay stable through a rename.

### Institutions and dissent

- Founding sets favor to 40. Invite another permanent patron for 15 devotion per existing patron, up to one seat per age. New patrons start at 25. Favor ranges from −100 to +100 and decreases by 1 per world minute. Nonnegative favor yields 4% plus 0.16 percentage points per favor. Negative favor imposes a 0.1 percentage point penalty per point below zero.
- A gift spends 3 iron or 8 of the listed commodity, increases favor by 20 before bonuses and costs an opposed patron 4 favor. Each patron has an independent one-minute cooldown. Automatic giving triggers on minute boundaries at 35 or below. Unfunded gifts retry next minute.
- At −35 favor or below a patron can start a schism. Shrine flow falls to 65% and recovery halves. Resolve in Creed by spending 10 devotion to restore favor to at least 20 or tolerating a splinter sect for 15 instability and a return to at least zero.
- The ten traditions are Community, Knowledge, Wealth, Creation, Death, Foreign faiths, Government, Industry, Conflict and Ascension. Each has four tenets. Choose at most one per tradition and at most age + 1 total. Reform costs 15 devotion and adds 6 instability, with a three-minute cooldown.
- Every deity offers a quest chain, including those outside the pantheon. Stages require an offering, that deity's lesser rite, a unique achievement, a treasury dedication and the greater rite. Minimum ages are I, I, II, III and IV. Claiming grants 6, 12, 24, 36 or 60 of the deity's reward resource and 10 favor if seated. A claim must match the current deity and stage, preventing a repeated tap from claiming the next reward.

### Ley lines and magic

- A shrine within two hexes of a friendly city or a linked shrine transmits at full strength. Ley Engineering extends range to four. Isolated sites transmit half. Each shrine level supplies 0.25 essence and 20 reservoir capacity at full transmission. Choose one mode per shrine. Conduit adds 2 mana per minute. Distill adds 1.5 essence per minute. Hallow adds 1.5 devotion per minute. Reservoir adds 40 capacity and stores 2 mana per minute in the shared reserve, released on demand. Output scales with shrine level. Capacity loss spills the excess on the next second.
- Every affiliated resident of an owned city adds 0.15 devotion per minute. A congregation, including a foreign one, contributes 0.65 multiplied by (0.5 + conviction / 200) per minute. Skytide multiplies sacred flows by 1.3. Research, industry and heritage may supply other independent yields. A secular start leaves the magic network dormant.
- The 3×3 rite board has a fixed central focus. Tap outer positions to cycle empty, Earth, Wind and Star. Match the displayed pattern or trace it after Runic Writing. Only a valid pattern and full payment start a rite. Lesser rites take 60 base seconds and cost 12 mana, 6 devotion and 3 essence. They grant two effects for four minutes and add 7 instability. Greater rites double these numbers. A seated patron strengthens the primary effect and gains 10 favor on completion. Repeating rites wait until their effect expires, resources and reserve allow payment and projected strain is below 75.
- Spellcraft selects a patron, optional distinct second patron, form, beneficiary, magnitude 1–5 capped by age, duration 30/60/120/300 seconds and modifier. Forms and targets add their own themed effect. A summoning accelerates essence production. Curse improves friendly unit power. These are timed bonuses without separate combat entities.
- Mana cost equals the ceiling of 10 × magnitude^1.4 × form price × target price × (duration / 60)^0.75 × modifier price × 1.3 if dual-domain. Intensity equals 0.06 × magnitude × form strength × target strength × modifier strength × strength bonus factor × (1 + favor × 0.002). Contributions are 100% for the primary domain, 75% for the second, 70% each for form, beneficiary and any modifier effect. Merge duplicate effects within a spell and cap at +200% each. Across active spells and rites use the strongest effect per attribute, then add permanent bonuses.
- Save 24 spell designs. Auto-cast holds one per age, checks every five seconds in insertion order, respects the mana reserve and skips effects that are active or would reach 75 instability. The reserve applies to new automatic spending. Manual orders can consume reserves. At 75 instability pilgrimage speed halves. At 100 all miracles end, instability falls to 80, flow drops to 25% and new casts and rite progress stop for two minutes. Recover 1.5 points per minute before bonuses or spend 10 water and 5 devotion to remove 20.
- Each shrine site supports one active mission, with a total cap of age + 1. A journey takes 50 base seconds for an owned city, 90 for an independent and 150 for a rival, plus 10 seconds per hex from the nearest congregation. Pay 5 food plus distance and one devotion per 20 seconds rounded up. Shrine loss suspends excess missions. Progress persists through pause, resumption and save. Each supplied strategic seat adds 5% speed. Mission time updates when nearer congregations open. A reached city remains a congregation while that city exists.

### Affiliation, conversion and dilemmas

The founding city starts fully affiliated at 100 conviction. A mission spends 60% of its duration traveling and 40% teaching. Teaching gradually converts up to half the local population and builds 65 conviction. The arrival of a congregation adds three tension. The Pilgrims ledger shows adherents, local beliefs and splinter groups. Established congregations keep a core of at least half the city. Each minute conviction normally rises by three. It falls by one under high tension or three during a schism. At 50 conviction or higher, affiliation gains four percentage points per minute. Below 50 it loses two. During a schism, up to 65% of the least committed adherents join the splinter group.

Every reform adds 12 tension. Tension normally drops by one per minute but rises by three at 75 instability or higher. At 50 tension, conviction starts falling. At 75 tension the least favored patron leads a schism. A paid council resets tension to 10. Toleration leaves 30 tension.

The first dilemma arises eight minutes after founding. The prompt stays open until answered. The next arrives nine minutes after a decision. Dilemmas concern shared temples, relief food, translations, workshop holidays, access to water and dissenting chapels. The inclusive choice spends 12 units of the named resource for +12 conviction and −18 tension. The exclusive choice grants 24 of a different resource and incurs −6 conviction and +24 tension. The displayed costs and projected changes come from `dilemmas`. Consume a choice only once.

## Integration and verification

The worker calls `magicTick` once per simulation second. All actions route through `magicCommand` with a `magic/` prefix at the boundary. Example payloads include `found` with `{name:'The First Light',god:0,tenets:[1,12]}`, `pilgrim` with `{x,y}`, `cast` with `{god:0,echo:-1,form:0,target:0,level:1,duration:60,modifier:0}`, and `quest` with `{god:0,stage:0}`. Additional commands include `academy` with a zero-based domain ID, `dilemma` with `{id,choice}` and `identity` with `{emblem,tint,day,names}`. Payload `found` accepts optional `design` in the same shape as `identity`. Older saved congregations without a society record get full conviction and legacy patron names on their first simulation step. The panel previews the same formulas used by the simulation. The numeric fields `s.magic.congregations` and `s.magic.instability` feed victory checks. Civic, military and industry consumers call `magicBonus` for additive fractions.

Run `npm test -- src/magic.test.ts` to verify founding, favor and schisms, research/catalog integrity, paid and repeated commands, overload and recovery, ley transmission, pilgrim suspension, quest uniqueness, save equivalence and a complete scripted pure-magic victory. Balance values are initial tuning targets. The automated match establishes reachability on the default seed. It does not establish human completion rates or comparative balance.
