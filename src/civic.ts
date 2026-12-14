import { distance, note, own, spend } from './shared'
import type { City, Game, Tile } from './shared'
import { magicBonus } from './magic'
import { byName } from './progress'

type Rates = Record<string, number>
type Job = { name: string; makes: Rates }
export const jobs: Job[] = [
  { name: 'Farmers', makes: { food: 2, water: 0.6 } },
  { name: 'Foresters', makes: { wood: 1 } },
  { name: 'Miners', makes: { stone: 2, iron: 1 } },
  { name: 'Traders', makes: { gold: 2 } },
  { name: 'Scholars', makes: { knowledge: 2 } },
  { name: 'Artists', makes: { culture: 1 } },
]
export const yields: Record<string, Rates> = {
  farm: { food: 4 },
  lumber: { wood: 4 },
  mine: { stone: 3, iron: 1 },
  well: { water: 5 },
  market: { gold: 4 },
  school: { knowledge: 4 },
  gallery: { culture: 2 },
  workshop: { wood: 1, iron: 1 },
}
// Each 12-person cohort follows a repeatable hiring order.
export const governors: Record<string, number[]> = {
  Balanced: [0, 4, 2, 3, 0, 1, 4, 5, 0, 3, 1, 4],
  Granary: [0, 3, 0, 4, 0, 1, 0, 2, 0, 3, 0, 5],
  Foundry: [0, 2, 1, 2, 0, 1, 3, 2, 0, 4, 1, 2],
  Exchange: [0, 3, 4, 3, 0, 3, 2, 3, 0, 1, 3, 5],
  Academy: [0, 4, 3, 4, 0, 4, 5, 4, 0, 1, 4, 2],
  Atelier: [0, 5, 4, 5, 0, 5, 2, 5, 0, 3, 5, 1],
}

export const blocs = ['Guilds', 'Commons', 'Legions', 'Scholars']
export const slots = ['Economic', 'Social', 'Strategic', 'Philosophical']
export const labels: Record<string, string> = {
  output: 'all output',
  growth: 'population growth',
  diplomacy: 'favor gain',
  supply: 'army savings',
  patronage: 'art speed',
  travel: 'caravan speed',
}
type Rule = { name: string; age: number; bloc: number; bonus: Rates }
const government = (name: string, age: number, bloc: number, bonus: Rates): Rule => ({
  name,
  age,
  bloc,
  bonus,
})
export const governments = [
  government('Tribal council', 1, 1, { growth: 0.2 }),
  government('Monarchy', 1, 2, { gold: 0.15, stone: 0.15 }),
  government('Merchant republic', 2, 0, { gold: 0.3, travel: 0.4 }),
  government('Imperial bureaucracy', 2, 3, { wood: 0.2, stone: 0.2, knowledge: 0.15 }),
  government('Theocracy', 3, 3, { culture: 0.35, diplomacy: 0.2 }),
  government('Military council', 3, 2, { supply: 0.25, iron: 0.3 }),
  government('Parliamentary republic', 4, 1, { diplomacy: 0.4, growth: 0.4 }),
  government('Technocracy', 4, 3, { knowledge: 0.4, iron: 0.2 }),
  government('Communal federation', 5, 1, { food: 0.5, water: 0.5, output: 0.1 }),
  government('Arcane conclave', 5, 3, { knowledge: 0.3, patronage: 0.5, culture: 0.3 }),
  government('Machine administration', 6, 0, { output: 0.25, travel: 1 }),
  government('Divine sovereignty', 6, 2, { diplomacy: 0.6, supply: 0.2, culture: 0.5 }),
]
const policySet = (slot: number, rows: [string, Rates][]) =>
  rows.map(([name, bonus], index) => government(name, [1, 1, 2, 2, 3, 3, 4, 4, 5, 6][index]!, slot, bonus))
export const policies = [
  ...policySet(0, [
    ['Timber rights', { wood: 0.25 }],
    ['Minted tribute', { gold: 0.2 }],
    ['Quarry charter', { stone: 0.4 }],
    ['Mine leases', { iron: 0.4 }],
    ['Convoy guilds', { travel: 0.6, gold: 0.1 }],
    ['Tool standards', { wood: 0.2, iron: 0.2, stone: 0.2 }],
    ['Market fair', { gold: 0.45 }],
    ['Guild schools', { knowledge: 0.2, gold: 0.2 }],
    ['Public foundries', { iron: 0.6, stone: 0.4 }],
    ['Universal dividend', { output: 0.14 }],
  ]),
  ...policySet(1, [
    ['Seed grants', { food: 0.25 }],
    ['Common wells', { water: 0.3 }],
    ['Family allotments', { growth: 0.4 }],
    ['Patron circles', { culture: 0.25 }],
    ['Cisterns', { water: 0.35, food: 0.2 }],
    ['Open borders', { growth: 0.25, diplomacy: 0.15 }],
    ['Free education', { knowledge: 0.25 }],
    ['Food security', { food: 0.55 }],
    ['Public museums', { culture: 0.45, patronage: 0.2 }],
    ['Civic service', { growth: 0.6, output: 0.1 }],
  ]),
  ...policySet(2, [
    ['Ration books', { supply: 0.12 }],
    ['Surveyors', { stone: 0.2 }],
    ['Road patrols', { travel: 0.5 }],
    ['Smith levies', { iron: 0.3 }],
    ['War bonds', { gold: 0.25, supply: 0.08 }],
    ['Envoy corps', { diplomacy: 0.3 }],
    ['Quartermasters', { supply: 0.28 }],
    ['Bridgeworks', { wood: 0.25, travel: 0.6 }],
    ['Mutual defense', { supply: 0.2, diplomacy: 0.25 }],
    ['Rapid deployment', { supply: 0.35, travel: 1 }],
  ]),
  ...policySet(3, [
    ['Story keepers', { culture: 0.2 }],
    ['Field notes', { knowledge: 0.15 }],
    ['Ceremonial gifts', { diplomacy: 0.2 }],
    ['Symposia', { knowledge: 0.1, culture: 0.2 }],
    ['Royal studios', { patronage: 0.4 }],
    ['Scientific method', { knowledge: 0.3 }],
    ['Grand tour', { culture: 0.3, diplomacy: 0.2 }],
    ['Creative commons', { patronage: 0.5, culture: 0.25 }],
    ['Open archives', { knowledge: 0.4, diplomacy: 0.15 }],
    ['World academy', { knowledge: 0.5, patronage: 0.4 }],
  ]),
]
export const disciplines = ['Architecture', 'Literature', 'Music']
type Work = { name: string; school: number; age: number; cost: Rates; alternative?: Rates; bonus: Rates }
export const works: Work[] = [
  {
    name: 'The Glass Arcade',
    school: 0,
    age: 2,
    cost: { culture: 20, stone: 35, wood: 20 },
    bonus: { gold: 0.1 },
  },
  {
    name: 'Chronicle of Rain',
    school: 1,
    age: 2,
    cost: { culture: 30, wood: 35, knowledge: 40 },
    bonus: { water: 0.15 },
  },
  {
    name: 'Anthem of Roads',
    school: 2,
    age: 3,
    cost: { culture: 40, gold: 35, iron: 15 },
    bonus: { travel: 0.25 },
  },
  {
    name: 'Library of Tides',
    school: 0,
    age: 4,
    cost: { culture: 60, stone: 65, gold: 50 },
    bonus: { knowledge: 0.15 },
  },
  {
    name: 'The Unwritten Map',
    school: 1,
    age: 5,
    cost: { culture: 80, knowledge: 150, wood: 70 },
    bonus: { diplomacy: 0.2 },
  },
  {
    name: 'The Sixfold Canon',
    school: 2,
    age: 6,
    cost: { culture: 100, gold: 80, mana: 45 },
    alternative: { culture: 100, gold: 80, knowledge: 250 },
    bonus: { output: 0.1 },
  },
]
export const workTime = (index: number) => 120 + 30 * index
type Town = { governor: string; workers: number[]; progress: number }
type Order = {
  good: string
  buying: boolean
  repeat: boolean
  start: number
  end: number
  units: number
  price: number
  commission: boolean
}
type Relation = {
  favor: number
  trust: number
  treaty: number
  gift: number
  endorsed: boolean
  stock: Rates
  suspended: boolean
  order?: Order
}
type Move = { from: string; to: string; arrive: number }
type Civic = {
  towns: Record<string, Town>
  moves: Move[]
  relations: Record<string, Relation>
  gov: number
  policy: number[]
  reform: number
  collection: number[]
  work: number
  done: number
  masterpieces: number
  disciplines: number
  endorsements: number
}
export function civicInit(): Civic {
  return {
    towns: {},
    moves: [],
    relations: {},
    gov: 0,
    policy: [-1, -1, -1, -1],
    reform: 0,
    collection: [],
    work: -1,
    done: 0,
    masterpieces: 0,
    disciplines: 0,
    endorsements: 0,
  }
}

export const key = (p: Tile) => p.x + ',' + p.y
export function staff(governor: string, pop: number) {
  const sequence = governors[governor] ?? governors.Balanced!
  const result = jobs.map(() => 0)
  for (let n = 0; n < pop; n++) result[sequence[n % sequence.length]!]!++
  return result
}
// Computed views never initialize state. This lets the player issue orders during the initial pause.
export function town(s: Game, city: City): Town {
  const row: Town | undefined = s.civic.towns[key(city)]
  if (!row) return { governor: 'Balanced', workers: staff('Balanced', city.pop), progress: 0 }
  let delta = city.pop - row.workers.reduce((a, b) => a + b, 0)
  if (delta === 0) return row
  if (row.governor !== 'Manual') return { ...row, workers: staff(row.governor, city.pop) }
  const workers = [...row.workers]
  if (delta > 0) workers[0]! += delta
  while (delta++ < 0) workers[workers.indexOf(Math.max(...workers))]!--
  return { ...row, workers }
}
export function capacity(s: Game, city: City) {
  const towns = own(s)
  let cap = 16
  for (const site of s.sites) {
    if (site.kind !== 'house') continue
    const closest = towns.reduce((a, b) => (distance(site, b) < distance(site, a) ? b : a))
    if (closest === city) cap += site.level * 8
  }
  return cap
}
export function approval(s: Game) {
  const c: Civic = s.civic
  const hunger = (s.res.food! <= 0 ? 15 : 0) + (s.res.water! <= 0 ? 15 : 0)
  const crowd = own(s).some((t) => t.pop > 16 && t.pop > capacity(s, t)) ? 15 : 0
  return blocs.map(
    (_, i) => 50 - hunger - crowd + (governments[c.gov]!.bloc === i ? 20 : 0) + (c.policy[i]! >= 0 ? 15 : 0),
  )
}
export const approvalPerks: Rates[] = [
  { wood: 0.05, stone: 0.05, iron: 0.05 },
  { growth: 0.15 },
  { supply: 0.05 },
  { knowledge: 0.05, culture: 0.05 },
]
function add(to: Rates, from: Rates, factor = 1) {
  for (const k in from) to[k] = (to[k] || 0) + from[k]! * factor
}
export function bonuses(s: Game) {
  const c: Civic = s.civic
  const b: Rates = { ...governments[c.gov]!.bonus }
  for (const id of c.policy) if (id >= 0) add(b, policies[id]!.bonus)
  for (const id of c.collection) add(b, works[id]!.bonus)
  approval(s).forEach((value, i) => add(b, approvalPerks[i]!, value >= 65 ? 1 : value < 40 ? -1 : 0))
  for (const name of s.tech) {
    const category = byName.get(name)?.discipline
    if (category === 'Civilization') add(b, { gold: 0.01 })
    if (category === 'Culture') add(b, { culture: 0.01 })
    if (category === 'Diplomacy') add(b, { diplomacy: 0.01 })
  }
  add(b, { output: magicBonus(s, 'growth'), diplomacy: magicBonus(s, 'diplomacy') })
  b.supply = Math.min(0.65, b.supply || 0)
  return b
}
export function civicBonus(s: Game, k: string) {
  // The army requests this once per force. No technology or magic changes this subtotal.
  if (k === 'supply') {
    const c: Civic = s.civic
    const legions = approval(s)[2]
    const bonus = (governments[c.gov].bonus.supply || 0) + (policies[c.policy[2]]?.bonus.supply || 0)
    return Math.min(0.65, bonus + (legions >= 65 ? 0.05 : legions < 40 ? -0.05 : 0))
  }
  return bonuses(s)[k] || 0
}
export const scienceScale = (s: Game) => [1, 2, 4, 6, 9, 12][s.age - 1]!
export const supplies = ['food', 'water', 'wood', 'stone', 'iron', 'gold', 'knowledge', 'culture']
export function ledger(s: Game, b = bonuses(s)) {
  const gross: Rates = Object.fromEntries(supplies.map((k) => [k, 0]))
  const upkeep: Rates = { food: 0, water: 0 }
  for (const city of own(s)) {
    add(gross, { water: 7, gold: 1 })
    town(s, city).workers.forEach((n, i) => add(gross, jobs[i]!.makes, n))
    add(upkeep, { food: 0.5, water: 0.4 }, city.pop)
  }
  for (const site of s.sites) if (yields[site.kind]) add(gross, yields[site.kind]!, site.level)
  gross.knowledge! *= scienceScale(s)
  const net: Rates = {}
  for (const k of supplies) {
    gross[k]! *= 1 + (b[k] || 0) + (b.output || 0)
    net[k] = gross[k]! - (upkeep[k] || 0)
  }
  return { gross, upkeep, net }
}
export function civicOutput(s: Game) {
  return ledger(s).net
}
export const growthTime = (city: City) => 90 + city.pop * 5
export const reservations = (s: Game, city: City) =>
  (s.civic as Civic).moves.filter((move) => move.to === key(city))
export const moveTime = (a: City, b: City) => 15 + distance(a, b) * 2
export function growthBlock(s: Game, city: City) {
  if (city.pop + reservations(s, city).length >= capacity(s, city)) return 'Build a nearby house'
  if (s.res.food! < 12 || s.res.water! < 10) return 'Reserve 12 food and 10 water'
  return ''
}

export const goods: Rates = { food: 1, water: 1, wood: 1.2, stone: 1.4, iron: 2.5 }
export const personalities = ['Mercantile', 'Traditionalist', 'Scholarly', 'Insular', 'Devout']
export function partner(s: Game, city: City): Relation {
  return (
    s.civic.relations[key(city)] ?? {
      favor: city.owner === 6 ? 10 : 0,
      trust: 0,
      treaty: 0,
      gift: 0,
      endorsed: false,
      stock: {},
      suspended: false,
    }
  )
}
export const isCouncil = (city: City) => city.owner === 6
export function civicPact(s: Game, owner: number) {
  return (
    owner > 0 && owner < 6 && s.cities.some((city) => city.owner === owner && partner(s, city).treaty > s.sec)
  )
}
export function specialty(city: City) {
  return Object.keys(goods)[(city.x + 3 * city.y) % 5]!
}
export function request(s: Game, city: City) {
  const choices = Object.keys(goods).filter((k) => k !== specialty(city))
  return choices[(Math.abs(s.seed) + city.x + city.y + Math.floor(s.sec / 300)) % choices.length]
}
export function disputed(s: Game, city: City) {
  return (
    !isCouncil(city) &&
    !civicPact(s, city.owner) &&
    (s.army.diplomacy?.campaign?.owner === city.owner ||
      s.army.locations.some(
        (seat: { by: number; assault: number }) => seat.by === city.owner && seat.assault > 0,
      ))
  )
}
export function civicCaravans(s: Game) {
  const home = s.cities[0]
  return s.cities.flatMap((city) => {
    if (!city.owner) return []
    const o = partner(s, city).order
    if (!o) return []
    const progress = (s.sec - o.start) / (o.end - o.start)
    const k = o.buying ? 1 - progress : progress
    return [
      {
        x: Math.round(home.x + k * (city.x - home.x)),
        y: Math.round(home.y + k * (city.y - home.y)),
        name: city.name,
        held: disputed(s, city),
      },
    ]
  })
}
export function quote(s: Game, city: City, good: string, buying: boolean, b = bonuses(s)) {
  const row = partner(s, city)
  const scarcity = 1 - (row.stock[good] || 0) / 100
  const units = 10
  const local = specialty(city) === good ? 0.8 : request(s, city) === good ? 1.15 : 1
  const margin = (row.treaty > s.sec ? 0.1 : 0.2) - Math.floor(row.trust / 25) * 0.01
  const value = units * goods[good]! * local * scarcity
  const price = buying ? Math.ceil(value * (1 + margin)) : Math.floor(value * (1 - margin))
  const eta = Math.ceil((30 + distance(s.cities[0]!, city) * 3) / (1 + (b.travel || 0)))
  const cost = buying ? { gold: price } : { [good]: units }
  return { units, price, eta, cost }
}
function dispatch(s: Game, city: City, row: Relation, good: string, buying: boolean, repeat: boolean) {
  const q = quote(s, city, good, buying)
  if (!spend(s, q.cost)) return 'Insufficient cargo for ' + city.name
  row.order = {
    good,
    buying,
    repeat,
    start: s.sec,
    end: s.sec + q.eta,
    units: q.units,
    price: q.price,
    commission: !buying && request(s, city) === good,
  }
  return ''
}
function improve(row: Relation, value: number, b: Rates) {
  row.favor = Math.min(100, Math.round((row.favor + value * (1 + (b.diplomacy || 0))) * 1000) / 1000)
}
const clamp = (value: number, limit: number) => Math.min(limit, Math.max(-limit, value))
export const patronCost = { gold: 25, culture: 12 }
export const pactCost = { gold: 20 }
export const leagueCost = { gold: 35, culture: 5 }
export const giftCost = { gold: 12 }
export function foreignTick(s: Game, city: City, b: Rates) {
  const row = (s.civic.relations[key(city)] = partner(s, city))
  const o = row.order
  const held = disputed(s, city)
  if (held !== row.suspended) {
    row.suspended = held
    if (held) {
      row.trust = Math.max(0, row.trust - 10)
      note(s, city.name + ' suspended trade during a conflict')
    } else note(s, city.name + ' reopened trade')
  }
  if (held && o) {
    o.end++
    o.start++
  }
  if (!held && o && o.end <= s.sec) {
    const item = o.buying ? o.good : 'gold'
    const amount = o.buying ? o.units : o.price
    s.res[item] = (s.res[item] || 0) + amount
    row.stock[o.good] = clamp((row.stock[o.good] || 0) + (o.buying ? -10 : 10), 40)
    improve(row, o.commission ? 10 : 5, b)
    row.trust = Math.min(100, row.trust + (o.commission ? 8 : 4))
    delete row.order
    if (o.repeat) {
      const issue = dispatch(s, city, row, o.good, o.buying, true)
      if (issue) note(s, 'Route ended. ' + issue)
    } else note(s, city.name + ' delivered ' + amount + ' ' + item)
  }
  if (s.sec % 60 !== 0) return
  for (const k in row.stock) row.stock[k]! -= Math.sign(row.stock[k]!) * Math.min(2, Math.abs(row.stock[k]!))
  if (row.treaty > s.sec) {
    improve(row, 1, b)
    row.trust = Math.min(100, row.trust + 2)
  }
  if (isCouncil(city)) return
  // Rival agendas change their own willingness to renew treaties every minute.
  const idle = !row.order && row.treaty <= s.sec
  const agenda = [
    !!row.order,
    s.civic.gov === 1,
    s.tech.length >= s.age * 3,
    own(s).length <= 2,
    s.res.devotion! >= 50,
  ][city.owner - 1]
  if (agenda && !held) improve(row, 1, b)
  else if (idle) row.favor = Math.max(-20, row.favor - 1)
}
export function civicTick(s: Game) {
  const c: Civic = s.civic
  const b = bonuses(s)
  const net = ledger(s, b).net
  for (const k of supplies) s.res[k] = Math.max(0, (s.res[k] || 0) + net[k]! / 60)
  for (const city of own(s)) {
    const row = (c.towns[key(city)] = town(s, city))
    if (growthBlock(s, city)) continue
    row.progress += 1 + (b.growth || 0)
    if (row.progress >= growthTime(city)) {
      row.progress = 0
      city.pop++
      c.towns[key(city)] = town(s, city)
      note(s, city.name + ' grew to ' + city.pop + ' residents')
    }
  }
  // Departing households surrender their post. Reserved beds remain valid even if a house is later removed.
  c.moves = c.moves.filter((move) => {
    if (move.arrive > s.sec) return true
    const target = s.cities.find((city) => key(city) === move.to)!
    target.pop++
    c.towns[move.to] = town(s, target)
    note(s, 'A household reached ' + target.name)
    return false
  })
  if (c.work >= 0) {
    c.done += 1 + (b.patronage || 0)
    if (c.done >= workTime(c.work)) {
      c.collection.push(c.work)
      c.masterpieces = c.collection.length
      c.disciplines = new Set(c.collection.map((i) => works[i]!.school)).size
      note(s, works[c.work]!.name + ' completed')
      c.done = 0
      c.work = -1
    }
  }
  for (const city of s.cities) if (city.owner !== 0) foreignTick(s, city, b)
}
export const reformCost = { culture: 8 }
export function civicCommand(s: Game, a: string, p: any = {}): string {
  const c: Civic = s.civic
  const city = s.cities.find((t) => key(t) === p.city)
  if (a === 'relocate') {
    const to = s.cities.find((t) => key(t) === p.to)
    if (!city || !to || city === to || city.owner !== 0 || to.owner !== 0) return 'Choose two cities'
    if (city.pop < 2) return 'Keep one resident at home'
    if (to.pop + reservations(s, to).length >= capacity(s, to)) return 'No vacant beds'
    if (!spend(s, { food: 2 })) return 'Need 2 food'
    city.pop--
    c.towns[key(city)] = town(s, city)
    c.moves.push({ from: key(city), to: key(to), arrive: s.sec + moveTime(city, to) })
    return 'Household departing for ' + to.name
  }
  if (a === 'governor' || a === 'transfer') {
    if (!city || city.owner !== 0) return 'Choose your city'
    const row = (c.towns[key(city)] = town(s, city))
    if (a === 'governor' && Object.hasOwn(governors, p.name)) {
      row.governor = p.name
      row.workers = staff(p.name, city.pop)
      return city.name + ' follows ' + p.name
    }
    if (
      a === 'transfer' &&
      Number.isInteger(p.from) &&
      Number.isInteger(p.to) &&
      jobs[p.to] &&
      row.workers[p.from]! > 0 &&
      p.to !== p.from
    ) {
      row.workers[p.from]!--
      row.workers[p.to]!++
      row.governor = 'Manual'
      return ''
    }
    return 'Choose two different jobs'
  }
  const id = p.id
  if (a === 'reform') {
    const gov = governments[id]
    if (!gov || !Number.isInteger(id) || gov.age > s.age || id === c.gov) return 'Unavailable reform'
    if (c.reform > s.sec) return 'Council is still in session'
    if (!spend(s, reformCost)) return 'Need 8 culture'
    c.gov = id
    c.reform = s.sec + 180
    note(s, 'Adopted ' + gov.name)
    return gov.name + ' established'
  }
  if (a === 'policy') {
    const policy = policies[id]
    if (!policy || !Number.isInteger(id) || policy.age > s.age) return 'Policy unavailable'
    c.policy[policy.bloc] = id
    return policy.name + ' adopted'
  }
  if (a === 'commission') {
    const w = works[id]
    if (!w || !Number.isInteger(id) || s.age < w.age || c.collection.includes(id) || c.work !== -1)
      return 'Commission unavailable'
    if (!spend(s, p.alternative && w.alternative ? w.alternative : w.cost))
      return 'Gather the listed materials'
    c.work = id
    c.done = 0
    return w.name + ' commissioned'
  }
  if (!city || city.owner === 0) return 'Choose a foreign city'
  const row = (c.relations[key(city)] = partner(s, city))
  switch (a) {
    case 'gift':
      if (row.gift > s.sec || row.favor >= 100) return 'Gift unavailable'
      if (!spend(s, giftCost)) return 'Need 12 gold'
      improve(row, 15, bonuses(s))
      row.gift = s.sec + 90
      return 'Delegation welcomed in ' + city.name
    case 'endorse':
      if (!isCouncil(city) || row.endorsed || row.favor < 60) return 'Need 60 council favor'
      if (!spend(s, patronCost)) return 'Need 25 gold and 12 culture'
      row.endorsed = true
      c.endorsements++
      note(s, city.name + ' endorsed your rule')
      return 'Council endorsement sealed'
    case 'league':
    case 'pact':
      if (row.favor < 30 || row.treaty > s.sec) return 'Need 30 favor and no active treaty'
      if (a === 'league' && row.trust < 40) return 'Need 40 trust'
      if (!spend(s, a === 'league' ? leagueCost : pactCost)) return 'Treaty cost exceeds reserves'
      row.treaty = s.sec + (a === 'league' ? 900 : 300)
      note(s, city.name + ' signed a ' + (a === 'league' ? '15-minute league' : 'five-minute treaty'))
      return 'Trade terms improved'
    case 'recall': {
      const o = row.order
      if (!o || !disputed(s, city)) return 'No suspended caravan'
      const item = o.buying ? 'gold' : o.good
      s.res[item] += o.buying ? o.price : o.units
      delete row.order
      return 'Cargo refunded'
    }
    case 'stop':
      if (row.order) row.order.repeat = false
      return 'Route ends after delivery'
    case 'trade':
      if (disputed(s, city)) return 'Trade suspended until the seat challenge ends'
      if (!Object.hasOwn(goods, p.good) || row.order) return 'One caravan per city'
      return dispatch(s, city, row, p.good, !!p.buying, !!p.repeat) || 'Caravan sent to ' + city.name
    default:
      return 'Unknown order'
  }
}
