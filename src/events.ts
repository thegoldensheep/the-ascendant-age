import { distance, own, note, spend, type City, type Game } from './shared'

// Seasons are six minutes long. Each new warning arrives at midseason.
export const seasons = [
  {
    name: 'Spring melt',
    hazard: 'Floodwater is rising through the low streets.',
    atRisk: 'wood',
    helper: 'well',
    gift: 'food',
    aid: 'stone',
  },
  {
    name: 'High summer',
    hazard: 'The streams are shrinking to shallow pools.',
    atRisk: 'water',
    helper: 'farm',
    gift: 'gold',
    aid: 'wood',
  },
  {
    name: 'Autumn gales',
    hazard: 'High winds are tearing at roofs and loading cranes.',
    atRisk: 'stone',
    helper: 'workshop',
    gift: 'wood',
    aid: 'iron',
  },
  {
    name: 'Deep winter',
    hazard: 'Ice has sealed the passes and delayed the next convoy.',
    atRisk: 'food',
    helper: 'market',
    gift: 'knowledge',
    aid: 'gold',
  },
] as const

type Service =
  | 'farm'
  | 'lumber'
  | 'mine'
  | 'gallery'
  | 'well'
  | 'fort'
  | 'market'
  | 'workshop'
  | 'school'
  | 'house'
  | 'shrine'
  | 'industry'
  | 'pact'
  | 'seat'
  | 'pilgrim'
  | 'arts'
  | 'explore'
type Good = 'food' | 'water' | 'gold' | 'wood' | 'stone' | 'iron' | 'culture' | 'knowledge'
type Scenario = {
  names: [string, string, string, string]
  threat: boolean
  situation: string
  action: string
  cost: Good
  reward: Good
  service: Service
  response: string
}
function scenario(
  names: Scenario['names'],
  threat: boolean,
  situation: string,
  action: string,
  cost: Good,
  reward: Good,
  service: Service,
  response: string,
): Scenario {
  return { names, threat, situation, action, cost, reward, service, response }
}
export const scenarios = [
  scenario(
    ['Orchards adrift', 'The bitter harvest', 'Fallen fruit', 'Frozen roots'],
    true,
    'A growers’ cooperative must move its nursery before the last healthy saplings perish.',
    'Lease a new orchard',
    'gold',
    'food',
    'farm',
    'Graft the surviving trees',
  ),
  scenario(
    ['The silty spring', 'Dust in the cistern', 'A shattered aqueduct', 'Pipes under ice'],
    true,
    'Only one district still has safe drinking water. Long queues have brought the city center to a halt.',
    'Bring in spring water',
    'water',
    'knowledge',
    'well',
    'Open reserve cisterns',
  ),
  scenario(
    ['River lanterns', 'Midsummer theater', 'The kite festival', 'Festival of embers'],
    false,
    'Traveling artists offer an outdoor performance if the city supplies the stage.',
    'Build the stage',
    'wood',
    'culture',
    'gallery',
    'Host a public exhibition',
  ),
  scenario(
    ['The drifting mill', 'A spark in the yard', 'The fallen mast', 'Splintered wheels'],
    true,
    'The sawyers are evacuating their mill. The timber yard needs a second way out.',
    'Hire a salvage crew',
    'gold',
    'wood',
    'lumber',
    'Use the mill tramway',
  ),
  scenario(
    ['A flooded shaft', 'The silent quarry', 'Landslide at dusk', 'The cracking ridge'],
    true,
    'A work crew is stranded on a high ledge. The miners’ families are organizing a rescue.',
    'Send a relief party',
    'food',
    'iron',
    'mine',
    'Open a maintenance tunnel',
  ),
  scenario(
    ['Sapphires in silt', 'The mirage trail', 'The amber road', 'A glacial cache'],
    false,
    'A prospecting company will share its finds with anyone who can supply its last expedition.',
    'Provision the survey',
    'food',
    'gold',
    'explore',
    'Share the survey maps',
  ),
  scenario(
    ['Washed out wharf', 'A stranded fleet', 'The missing barge', 'Harbor in ice'],
    true,
    'Cargo is piling up at the old docks. The merchants need a temporary road around the harbor.',
    'Build a bypass',
    'stone',
    'gold',
    'market',
    'Charter a merchant relay',
  ),
  scenario(
    ['Mold in the archive', 'The fading scrolls', 'Pages on the wind', 'A leaking roof'],
    true,
    'The first copies of the realm’s founding records need to be moved and preserved.',
    'Rent a safe archive',
    'gold',
    'culture',
    'school',
    'Copy the oldest records',
  ),
  scenario(
    ['The wandering library', 'A scholar’s caravan', 'The field notebooks', 'The winter lecture'],
    false,
    'A scholar will leave a complete set of field notes in exchange for lodging and supplies.',
    'Sponsor the lectures',
    'food',
    'knowledge',
    'house',
    'Host the scholars',
  ),
  scenario(
    ['The broken bell', 'Vigil in the heat', 'Silent beacon', 'A snowbound sentry'],
    true,
    'The local watch has lost contact with the farms beyond the town boundary. Families are waiting for news.',
    'Send messengers',
    'gold',
    'food',
    'fort',
    'Dispatch the watch',
  ),
  scenario(
    ['A gate under water', 'The sunken road', 'Caravan in peril', 'Footprints in snow'],
    true,
    'A caravan carrying medicine has lost its guides near a disputed crossing.',
    'Pay for a new guide',
    'gold',
    'knowledge',
    'seat',
    'Secure the crossing',
  ),
  scenario(
    ['A floating embassy', 'Garden of treaties', 'The autumn summit', 'A winter truce'],
    false,
    'Foreign delegates propose a fair where merchants from every nation can sell their goods.',
    'Sponsor the fair',
    'wood',
    'gold',
    'pact',
    'Invite treaty partners',
  ),
  scenario(
    ['Wandering roof tiles', 'Crowded courtyards', 'The broken tenements', 'Cold hearths'],
    true,
    'Several households have lost their homes. An empty warehouse can shelter them if it is made habitable.',
    'Fit out the warehouse',
    'wood',
    'culture',
    'house',
    'Open the guest houses',
  ),
  scenario(
    ['Drifting gears', 'The seized spindle', 'A toppled lift', 'Brittle iron'],
    true,
    'The freight lift is stuck between two floors. The city cannot reach its repair stores.',
    'Order replacement parts',
    'iron',
    'wood',
    'workshop',
    'Rebuild the lift',
  ),
  scenario(
    ['The waterwheel race', 'A clockwork fair', 'The guild contest', 'Clockmakers’ night'],
    false,
    'Local inventors are competing to make a machine small enough for a household.',
    'Fund a demonstration',
    'iron',
    'knowledge',
    'industry',
    'Automate a trial run',
  ),
  scenario(
    ['An overflowing canal', 'The dry wheel', 'The twisted flume', 'Millpond in ice'],
    true,
    'The communal mill is idle. The bakers need help getting grain to the next village.',
    'Hire grain carts',
    'gold',
    'food',
    'industry',
    'Use the factory line',
  ),
  scenario(
    ['The drowned chapel', 'A parched sanctuary', 'The shattered dome', 'Vigil in the snow'],
    true,
    'The sanctuary has become unsafe. The congregation is asking for help to save its mosaics.',
    'Stabilize the walls',
    'stone',
    'culture',
    'shrine',
    'Call the shrine keepers',
  ),
  scenario(
    ['Pilgrims at the ford', 'Procession at noon', 'The wandering choir', 'The longest vigil'],
    false,
    'A choir of pilgrims would like to share its songs and oral histories.',
    'Provide a communal meal',
    'food',
    'culture',
    'pilgrim',
    'Host a gathering of faiths',
  ),
  scenario(
    ['A broken levee', 'The empty reservoir', 'The failing sea wall', 'Frost in the dam'],
    true,
    'A retaining wall is failing above the warehouse quarter. The engineers need material for a second barrier.',
    'Reinforce the barrier',
    'stone',
    'water',
    'mine',
    'Deliver quarry blocks',
  ),
  scenario(
    ['A shifting river', 'The vanishing path', 'Lost among the pines', 'Whiteout in the hills'],
    true,
    'An expedition has missed its rendezvous. The guild asks for a search party.',
    'Equip a search party',
    'food',
    'knowledge',
    'explore',
    'Retrace the mapped trail',
  ),
  scenario(
    ['The potter’s clay', 'Sun glass', 'The copper leaves', 'The frost sculptor'],
    false,
    'A sculptor has found a rare material and offers the first completed piece to the city.',
    'Endow a studio',
    'gold',
    'culture',
    'arts',
    'Invite a master artist',
  ),
  scenario(
    ['The stranded herds', 'Grassland embers', 'A scattered flock', 'The last haybarn'],
    true,
    'Herders have reached the gates with their animals. They need water and temporary pasture.',
    'Water the herds',
    'water',
    'food',
    'farm',
    'Open a fallow field',
  ),
  scenario(
    ['The rising ford', 'A contested spring', 'Toll road unrest', 'The closed pass'],
    true,
    'Two neighboring towns are arguing over who should maintain a busy road. Trade has stopped.',
    'Pay both road crews',
    'gold',
    'stone',
    'pact',
    'Arrange arbitration',
  ),
  scenario(
    ['The reed markets', 'A silk caravan', 'The spice auction', 'The wool exchange'],
    false,
    'A caravan of traders wants a temporary exchange on the town square.',
    'Build market stalls',
    'wood',
    'gold',
    'market',
    'Waive market dues',
  ),
  scenario(
    ['A wet granary', 'The blighted stores', 'Grain on the road', 'Last of the stores'],
    true,
    'Part of the public grain reserve is spoiled. The council wants a second storage site.',
    'Build a raised storehouse',
    'wood',
    'food',
    'fort',
    'Release garrison stores',
  ),
  scenario(
    ['The sunken mosaics', 'The scorched fresco', 'Torn tapestries', 'Cracked porcelain'],
    true,
    'The city’s oldest collection is exposed to the elements. Curators must move the surviving pieces.',
    'Supply protective cases',
    'wood',
    'culture',
    'gallery',
    'Mobilize the curators',
  ),
  scenario(
    ['The spring observatory', 'A solar halo', 'The meteor shower', 'Aurora over the city'],
    false,
    'Astronomers seek a clear view above the city to record a rare celestial event.',
    'Raise a viewing tower',
    'stone',
    'knowledge',
    'school',
    'Open the observatory',
  ),
]
export type EventSpec = Omit<Scenario, 'names'> & { season: number; family: number }
export const events: [string, EventSpec][] = seasons.flatMap((_, season) =>
  scenarios.map(({ names, ...spec }, family): [string, EventSpec] => [
    names[season],
    { ...spec, season, family },
  ]),
)

type Incident = { city: string; age: number; phase: 'warning' | 'recovery'; withheld: number }
type Dividend = { title: string; good: string; amount: number; at: number; left: number }
type EventAtlas = Game['atlas'] & { incident?: Incident; dividends?: Dividend[] }
const state = (s: Game): EventAtlas => s.atlas
const coord = (city: City) => city.x + ',' + city.y
export const decisionWindow = 180
export function eventIndex(seed: number, index: number) {
  const season = index % seasons.length
  const family = (Math.abs(seed) + index * 5) % scenarios.length
  return season * scenarios.length + family
}
const names: Record<string, string> = {
  well: 'well',
  farm: 'farm',
  workshop: 'workshop',
  market: 'market',
  fort: 'watch fort',
  mine: 'quarry',
  school: 'library',
  house: 'homes',
  lumber: 'sawmill',
  gallery: 'gallery',
  shrine: 'shrine',
}
function localLevel(s: Game, city: City, kind: string) {
  const cities = own(s)
  return s.sites
    .filter(
      (site) =>
        site.kind === kind &&
        cities.reduce((a, b) => (distance(site, b) < distance(site, a) ? b : a)) === city,
    )
    .reduce((n, t) => n + t.level, 0)
}
type Condition = { label: string; current: number; target: number; panel: string; tab?: string }
function service(s: Game, city: City, kind: Service, age: number): Condition {
  const level = Math.ceil(age / 2)
  switch (kind) {
    case 'industry':
      return { label: 'Factory output', current: s.industry.produced, target: 100 * age, panel: 'industry' }
    case 'pact':
      return {
        label: 'Active treaties',
        current: Object.values(s.civic.relations as Record<string, { treaty: number }>).filter(
          (r) => r.treaty > s.sec,
        ).length,
        target: 1,
        panel: 'civic',
        tab: 'Diplomacy',
      }
    case 'seat':
      return { label: 'Supplied seats', current: s.army.seats, target: 1, panel: 'army' }
    case 'pilgrim':
      return { label: 'Congregations', current: s.magic.congregations, target: level, panel: 'magic' }
    case 'arts':
      return {
        label: 'Masterpieces',
        current: s.civic.masterpieces,
        target: level,
        panel: 'civic',
        tab: 'Culture',
      }
    case 'explore':
      return { label: 'Surveys', current: s.atlas.seen.length, target: age * 2, panel: 'help' }
    default:
      return {
        label: 'Local ' + names[kind] + ' levels',
        current: localLevel(s, city, kind),
        target: level,
        panel: 'build',
      }
  }
}
type Bundle = Record<string, number>
function bundle(...entries: [string, number][]): Bundle {
  const out: Bundle = {}
  for (const [k, n] of entries) out[k] = (out[k] || 0) + n
  return out
}
function snapshot(s: Game, index: number): Incident {
  const cities = own(s)
  const city = cities[(Math.abs(s.seed) + index) % cities.length]
  return { city: coord(city), age: s.age, phase: 'warning', withheld: 0 }
}
export function eventView(s: Game) {
  const a = state(s)
  const [title, spec] = events[a.event]
  const season = seasons[spec.season]
  const incident = a.incident ?? snapshot(s, Math.floor(a.started / 360))
  const { age, phase, withheld } = incident
  const city = s.cities.find((c) => coord(c) === incident.city) ?? s.cities[0]
  const condition = service(s, city, spec.service, age)
  const eligible = condition.current >= condition.target
  const ready = localLevel(s, city, season.helper) > 0
  const relief = bundle([spec.cost, 6 + age * 3], [season.aid, 2 + age])
  const rescue = bundle([season.aid, 3 + age])
  const refund = Math.ceil(withheld / 2)
  const risk = Math.min(12 + age * 8, Math.floor(s.res[season.atRisk] * (ready ? 0.12 : 0.24)))
  const seconds = a.started + decisionWindow * (phase === 'warning' ? 1 : 2) - s.sec
  const amount = 12 + age * 7
  const dividend = 2 + age
  return {
    title,
    spec,
    season,
    city,
    condition,
    eligible,
    ready,
    aidSite: names[season.helper],
    age,
    phase,
    risk,
    refund,
    withheld,
    relief,
    rescue,
    seconds,
    amount,
    dividend,
  }
}
const grant = (s: Game, good: string, n: number) => {
  s.res[good] = (s.res[good] || 0) + n
}
function close(s: Game, message: string, won = false) {
  const a = state(s)
  note(s, events[a.event][0] + ' · ' + message)
  if (won) a.eventsWon++
  a.event = -1
  delete a.incident
}
function automatic(s: Game) {
  const a = state(s)
  const v = eventView(s)
  if (v.phase === 'recovery') {
    grant(s, v.season.atRisk, v.refund)
    close(s, 'Volunteers recovered ' + v.refund + ' of ' + v.withheld + ' ' + v.season.atRisk)
  } else if (!v.spec.threat) {
    grant(s, 'gold', 5)
    close(s, 'Visitors departed. Collected 5 gold')
  } else if (v.risk === 0) {
    close(s, 'No exposed stock was lost')
  } else {
    s.res[v.season.atRisk] -= v.risk
    const inc = a.incident ?? snapshot(s, Math.floor(a.started / 360))
    a.incident = { ...inc, phase: 'recovery', withheld: v.risk }
    note(
      s,
      v.title +
        ' · ' +
        v.risk +
        ' ' +
        v.season.atRisk +
        ' stranded in ' +
        v.city.name +
        '. Recover it within 3 minutes.',
    )
  }
}
export function eventsTick(s: Game) {
  const a = state(s)
  if (a.dividends?.length) {
    a.dividends = a.dividends.filter((d) => {
      if (d.at > s.sec) return true
      grant(s, d.good, d.amount)
      d.left--
      d.at += 60
      if (!d.left) note(s, d.title + ' · Received the last ' + d.amount + ' ' + d.good)
      return d.left > 0
    })
  }
  if (a.event >= 0) {
    const left = a.started + decisionWindow * (a.incident?.phase === 'recovery' ? 2 : 1) - s.sec
    if (left <= 0) automatic(s)
    else if (left === 30)
      note(
        s,
        events[a.event][0] +
          ' · 30 seconds left for ' +
          (a.incident?.phase === 'recovery' ? 'recovery' : 'a response'),
      )
  }
  if (a.event === -1 && s.sec % 360 === 180) {
    const index = Math.floor(s.sec / 360)
    a.event = eventIndex(s.seed, index)
    a.incident = snapshot(s, index)
    a.started = s.sec
    const v = eventView(s)
    note(
      s,
      v.title +
        ' · ' +
        v.city.name +
        ' · ' +
        (v.spec.threat ? 'Supplies at risk' : 'Opportunity') +
        ' · Respond within 3 minutes',
    )
  }
}
export function eventsCommand(s: Game, a: string, p: any): string {
  const atlas = state(s)
  if (atlas.event < 0 || p?.event !== atlas.event || p?.started !== atlas.started)
    return 'That incident has ended'
  const v = eventView(s)
  if (p.phase !== v.phase || v.seconds <= 0) return 'The situation has changed'
  if (a === 'dismiss') {
    if (v.phase === 'warning' && v.spec.threat) return 'This region still needs help'
    automatic(s)
    return v.phase === 'recovery' ? 'Volunteers recovered half the supplies' : 'Collected 5 gold'
  }
  if (v.phase === 'recovery') {
    if (a !== 'recover' && a !== 'local') return 'Choose a recovery plan'
    if (a === 'local' && !v.eligible) return 'Local services are unavailable'
    if (a === 'recover' && !spend(s, v.rescue)) return 'Gather the recovery supplies'
    grant(s, v.season.atRisk, v.withheld)
    close(s, 'Recovered all ' + v.withheld + ' ' + v.season.atRisk, true)
    return 'All stranded goods recovered'
  }
  if (a !== 'aid' && a !== 'local') return 'Choose a response'
  if (a === 'local' && !v.eligible) return 'Local services are unavailable'
  if (a === 'aid' && !spend(s, v.relief)) return 'Gather the indicated supplies'
  const amount = v.amount + (a === 'local' ? v.age * 2 : 0)
  grant(s, v.spec.reward, amount)
  atlas.dividends ??= []
  atlas.dividends.push({ title: v.title, good: v.season.gift, amount: v.dividend, left: 3, at: s.sec + 60 })
  close(
    s,
    'Received ' +
      amount +
      ' ' +
      v.spec.reward +
      ' and ' +
      v.dividend +
      ' ' +
      v.season.gift +
      ' per minute for 3 minutes',
    true,
  )
  return 'Council response accepted'
}
