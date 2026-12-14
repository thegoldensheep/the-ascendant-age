import { peopleInit, peopleTick, commission, type Career } from './heritagePeople'
import { count, note, own, spend } from './shared'
import type { Game, Tile } from './shared'

type Resource =
  'food' | 'water' | 'wood' | 'stone' | 'culture' | 'iron' | 'gold' | 'knowledge' | 'mana' | 'devotion'
type Bundle = Partial<Record<Resource, number>>
type Scale =
  | 'farm'
  | 'well'
  | 'lumber'
  | 'house'
  | 'mine'
  | 'fort'
  | 'workshop'
  | 'gallery'
  | 'market'
  | 'school'
  | 'shrine'
  | 'city'
  | 'age'
  | 'skytide'
  | 'faith'
  | 'seat'
  | 'works'
  | 'council'
  | 'realm'
export type Trait = { name: string; flow: Bundle; scale?: Scale }
type Wonder = Trait & { age: number; cost: Bundle; duration: number }
type Identity = { ancestry: string; homeland: string; traditions: [string, string] }
export type Charter = Identity & { name: string; capital: string }
type Project = { id: string; location: Tile; spent: number; boost: number }
export type HeritageState = Identity & {
  people: Career[]
  changes: number
  active: Project | null
  won: { id: string; location: Tile; owner: number; sec: number }[]
}

function trait(name: string, flow: Bundle, scale?: Scale): Trait {
  return { name, flow, scale }
}
export const ancestries: Trait[] = [
  trait('Hearthborn', { food: 1.5, water: -0.4 }),
  trait('Stonekin', { stone: 1.8, wood: -0.4 }),
  trait('Verdant', { wood: 1.3, food: 0.6, iron: -0.25 }),
  trait('Tidefolk', { water: 1.5, gold: 0.6, food: -0.4 }),
  trait('Luminari', { mana: 1.8, devotion: 0.4, gold: -0.35 }, 'faith'),
  trait('Ironbound', { iron: 1, wood: -0.5 }),
  trait('Skyborn', { knowledge: 0.8, gold: 0.6, stone: -0.4 }),
  trait('Ashen', { stone: 1, iron: 0.7, food: -0.5 }),
]
export const homelands: Trait[] = [
  trait('River cradle', { water: 1, food: 0.5 }),
  trait('Mountain refuge', { stone: 1.2, iron: 0.25 }),
  trait('Forest sanctuary', { wood: 1.5 }),
  trait('Coastal haven', { food: 1, gold: 0.4 }),
  trait('Desert oasis', { water: 2 }),
  trait('Frozen frontier', { iron: 0.8 }),
  trait('Volcanic basin', { iron: 0.5, stone: 0.7 }),
  trait('Ancient ruins', { culture: 0.45, knowledge: 0.6 }),
  trait('Crystalline valley', { mana: 2.5 }, 'faith'),
  trait('Wandering origin', { gold: 0.65 }, 'city'),
]
export const traditions: Trait[] = [
  trait('Master Artisans', { iron: 0.55 }),
  trait('Builders', { stone: 0.75, wood: 0.5 }),
  trait('Merchants', { gold: 0.75 }, 'market'),
  trait('Navigators', { gold: 0.4, food: 0.5 }, 'well'),
  trait('Ancestor Worship', { devotion: 0.85 }, 'shrine'),
  trait('Free Thinkers', { knowledge: 0.75 }),
  trait('Warrior Culture', { iron: 0.5, food: 0.25 }, 'fort'),
  trait('Communal Living', { food: 0.6, water: 0.6 }, 'house'),
  trait('Natural Harmony', { wood: 0.45, food: 0.3 }, 'farm'),
  trait('Arcane Curiosity', { mana: 4, knowledge: 1 }, 'skytide'),
  trait('Central Authority', { gold: 0.5 }, 'city'),
  trait('Nomadic Heritage', { wood: 0.5, food: 0.4 }, 'city'),
  trait('Festival Culture', { culture: 0.65 }, 'gallery'),
  trait('Scholarly Orders', { knowledge: 1 }, 'school'),
  trait('Industrial Ambition', { iron: 0.35, wood: 0.5 }, 'workshop'),
  trait('Diplomatic Tradition', { culture: 0.4, gold: 0.35 }, 'council'),
]
function preset(name: string, capital: string, a: number, h: number, t1: number, t2: number): Charter {
  return {
    name,
    capital,
    ancestry: ancestries[a].name,
    homeland: homelands[h].name,
    traditions: [traditions[t1].name, traditions[t2].name],
  }
}
export const presets: Charter[] = [
  preset('The Brass Concord', 'Copperhall', 1, 1, 0, 14),
  preset('The Verdant Choir', 'Eversong', 2, 2, 8, 4),
  preset('The Meridian Throne', 'Meridia', 0, 0, 6, 10),
  preset('The Nine Harbors', 'Westhaven', 3, 3, 2, 3),
  preset('The Pale Synod', 'Candlevale', 4, 8, 13, 9),
  preset('The Ember Republic', 'Ashgate', 7, 6, 14, 5),
  preset('The Cloudbound Court', 'Cloudrest', 6, 9, 11, 9),
  preset('The Silent Orchard', 'Stillwater', 2, 0, 8, 7),
  preset('The Obsidian Assembly', 'Bastion', 5, 5, 1, 6),
  preset('The Lantern Houses', 'Sunspire', 3, 4, 15, 2),
  preset('The Last Archive', 'The Stacks', 6, 7, 13, 12),
  preset('The Hollow Crown', 'Heartstone', 4, 7, 9, 4),
]

function wonder(age: number, name: string, flow: Bundle, scale?: Scale, extras: Bundle = {}): Wonder {
  return {
    age,
    name,
    flow,
    scale,
    duration: 42 + 30 * age,
    cost: { wood: 12 * age, stone: 18 * age, gold: 10 * age, ...extras },
  }
}
export const wonders: Wonder[] = [
  wonder(1, 'The First Hearth', { food: 2, water: 1 }, 'city'),
  wonder(1, 'Stones of Remembrance', { knowledge: 1.5, culture: 0.5 }),
  wonder(1, 'The Singing Orchard', { food: 1, culture: 0.5 }, 'farm'),
  wonder(2, 'The Thousand Steps', { gold: 1, devotion: 2 }, 'shrine', { food: 30 }),
  wonder(2, 'The Great Aqueduct', { water: 4, food: 1 }, 'city', { iron: 8 }),
  wonder(2, 'The Hall of Voices', { gold: 1, knowledge: 1 }, 'city', { culture: 8 }),
  wonder(2, 'The Merchant’s Compass', { gold: 2 }, 'market', { iron: 10 }),
  wonder(2, 'The Living Library', { knowledge: 3 }, 'school', { culture: 12 }),
  wonder(3, 'The Brass Cathedral', { iron: 1, mana: 2 }, 'workshop', { iron: 15 }),
  wonder(3, 'The Iron Meridian', { wood: 2, iron: 1 }, 'mine', { iron: 20 }),
  wonder(3, 'The Observatory of Tides', { knowledge: 18, mana: 10 }, 'skytide', { knowledge: 20 }),
  wonder(3, 'The House of Nations', { culture: 1, gold: 2 }, 'council', { culture: 18 }),
  wonder(3, 'The Grand Academy', { knowledge: 3, iron: 1 }, 'fort', { iron: 18 }),
  wonder(4, 'The Endless Market', { gold: 4, food: 2 }, 'market', { culture: 30 }),
  wonder(4, 'The Garden of Renewal', { water: 3, wood: 3, food: 2 }, 'farm', { water: 50 }),
  wonder(4, 'The Silver Grid', { iron: 2, wood: 2 }, 'workshop', { iron: 40 }),
  wonder(4, 'The Palace of Memory', { culture: 2, knowledge: 3 }, 'works', { culture: 40 }),
  wonder(5, 'The Celestial Harbor', { stone: 24, iron: 12, gold: 18 }, 'skytide', { iron: 60 }),
  wonder(5, 'The Thinking Engine', { knowledge: 10 }, 'school', { iron: 60, knowledge: 100 }),
  wonder(5, 'The Mirror of Eternity', { mana: 10, knowledge: 5 }, 'age', { mana: 100 }),
  wonder(5, 'The Cathedral of Stars', { devotion: 6, mana: 12 }, 'shrine', { devotion: 100 }),
  wonder(5, 'The Worldroot', { food: 8, wood: 8, water: 8 }, 'city', { wood: 140 }),
  wonder(5, 'The Unbroken Road', { gold: 5, food: 5, iron: 3 }, 'seat', { iron: 60 }),
  wonder(6, 'The Crown of Matter', { stone: 10, wood: 10, iron: 6 }, 'workshop', { iron: 100 }),
  wonder(6, 'The Eternal Parliament', { culture: 10, gold: 10 }, 'council', { culture: 100 }),
  wonder(6, 'The Throne Above Time', { knowledge: 120, mana: 120 }, 'skytide', { mana: 120 }),
  wonder(6, 'The Bridge of Worlds', { iron: 25, gold: 25, knowledge: 25 }, 'realm', { knowledge: 170 }),
  wonder(6, 'The Heart of Aevora', { iron: 8, mana: 12, knowledge: 6 }, 'city', { mana: 100, iron: 100 }),
  wonder(6, 'The Atlas of All Things', { knowledge: 16, culture: 10 }, 'works', { culture: 140 }),
  wonder(6, 'The Last Horizon', { gold: 10, knowledge: 14 }, 'age', { gold: 220, knowledge: 100 }),
]
const byName = new Map(wonders.map((w) => [w.name, w]))
const scaling: Record<Scale, string> = {
  age: 'per age',
  city: 'per city',
  skytide: 'at Skytide',
  faith: 'with an active faith',
  seat: 'per strategic seat',
  works: 'per masterpiece',
  council: 'per endorsement',
  realm: 'per realm',
  house: 'per homes level',
  fort: 'per fort level',
  shrine: 'per shrine level',
  workshop: 'per workshop level',
  school: 'per library level',
  farm: 'per farm level',
  lumber: 'per lumber level',
  market: 'per market level',
  mine: 'per mine level',
  gallery: 'per gallery level',
  well: 'per well level',
}
export function describe(t: Trait) {
  const phrase = Object.entries(t.flow)
    .map(([k, n]) => (n < 0 ? '−' : '+') + Math.abs(n) + ' ' + k)
    .join(' · ')
  return phrase + '/min' + (t.scale ? ' ' + scaling[t.scale] : '')
}

export function heritageInit(): HeritageState {
  return {
    people: peopleInit(),
    ancestry: 'Hearthborn',
    homeland: 'River cradle',
    traditions: ['Communal Living', 'Free Thinkers'],
    changes: 0,
    active: null,
    won: [],
  }
}
function factor(s: Game, scale?: Scale) {
  switch (scale) {
    case undefined:
      return 1
    case 'age':
      return s.age
    case 'city':
      return own(s).length
    case 'skytide':
      return Number(s.sky)
    case 'faith':
      return Number(s.magic.congregations > 0)
    case 'seat':
      return s.army.seats
    case 'works':
      return s.civic.masterpieces
    case 'realm':
      return s.progress.realms.length
    case 'council':
      return s.civic.endorsements
    default:
      return count(s, scale)
  }
}
export function traits(h: Identity): Trait[] {
  return [
    ancestries.find((t) => t.name === h.ancestry)!,
    homelands.find((t) => t.name === h.homeland)!,
    ...h.traditions.map((k) => traditions.find((t) => t.name === k)!),
  ]
}
export function heritageOutput(s: Game, identity?: Identity): Record<string, number> {
  const h: HeritageState = s.heritage
  const rates: Record<string, number> = {}
  for (const t of [
    ...traits(identity ?? h),
    ...h.won.filter((w) => w.owner === 0).map((w) => byName.get(w.id)!),
  ]) {
    if (!t) continue
    const n = Math.min(6, factor(s, t.scale))
    if (!n) continue
    for (const [k, v] of Object.entries(t.flow)) {
      if ((k === 'mana' || k === 'devotion') && !s.magic.congregations) continue
      rates[k] = (rates[k] || 0) + n * v
    }
  }
  return rates
}
export function reformCost(s: Game): Bundle {
  const h: HeritageState = s.heritage
  return !h.changes && s.sec < 1080 ? {} : { gold: 80 + 20 * s.age, culture: 25 + 5 * s.age }
}
export function charter(s: Game): Charter {
  const h: HeritageState = s.heritage
  return {
    name: s.name,
    capital: s.cities[0].name,
    ancestry: h.ancestry,
    homeland: h.homeland,
    traditions: [...h.traditions],
  }
}
function reform(s: Game, proposal: Charter): string {
  if (
    typeof proposal?.name !== 'string' ||
    typeof proposal?.capital !== 'string' ||
    !Array.isArray(proposal?.traditions) ||
    proposal.traditions.length !== 2 ||
    new Set(proposal.traditions).size < 2 ||
    traits(proposal).some((t) => !t)
  )
    return 'Pick an ancestry, homeland and two different traditions.'
  const name = proposal.name.trim(),
    capital = proposal.capital.trim()
  if (!name || !capital || name.length > 24 || capital.length > 18)
    return 'Enter a civilization name and capital.'
  if (s.cities.slice(1).some((c) => c.name.toLowerCase() === capital.toLowerCase()))
    return 'A city with that name already exists.'
  if (s.cities.some((c) => c.owner > 0 && c.owner < 6 && c.name.toLowerCase() === name.toLowerCase()))
    return 'That name belongs to a rival civilization.'
  const h: HeritageState = s.heritage
  const now = charter(s)
  if (
    now.name === name &&
    now.capital === capital &&
    now.ancestry === proposal.ancestry &&
    now.homeland === proposal.homeland &&
    now.traditions.every((t) => proposal.traditions.includes(t))
  )
    return 'Your charter is already in force.'
  if (!spend(s, reformCost(s))) return 'Reform needs more gold or culture.'
  h.changes++
  h.ancestry = proposal.ancestry
  h.homeland = proposal.homeland
  h.traditions = [...proposal.traditions]
  s.name = name
  s.cities[0].name = capital
  note(s, name + ' adopted a new charter in ' + capital + '.')
  return 'Charter adopted'
}

// One to three rivals build in each age. Announced deadlines depend only on the map seed.
const eras = Array.from({ length: 6 }, (_, i) => wonders.filter((w) => w.age === i + 1))
export function rivalPlan(s: Game, w: Wonder) {
  const options = eras[w.age - 1]
  const idx = (Math.abs(s.seed | 0) + options.indexOf(w) + 3 * w.age) % options.length
  if (idx >= Math.floor(options.length / 2)) return null
  const owner = ((Math.abs(s.seed | 0) + idx + w.age) % 5) + 1
  const city = s.cities.find((c) => c.owner === owner)
  return city ? { owner, city, deadline: 1080 * (w.age - 1) + 450 + idx * 240 } : null
}
export function refund(p: Project, lost = false): Record<string, number> {
  const w = byName.get(p.id)!
  const unspent = Math.max(0, w.duration - p.spent - p.boost)
  return Object.fromEntries(
    Object.entries(w.cost).map(([k, v]) => [
      k,
      Math.floor((v * unspent * (lost ? 7 : 10)) / (w.duration * 10)),
    ]),
  )
}
export function accelerateCost(w: Wonder) {
  return { food: 6 * w.age, gold: 4 * w.age }
}
function abandon(s: Game, p: Project, lost: boolean) {
  for (const [k, v] of Object.entries(refund(p, lost))) s.res[k] += v
  s.heritage.active = null
}
export function heritageCommand(s: Game, a: string, p: any): string {
  const h: HeritageState = s.heritage
  if (a === 'charter') {
    if (p?.quotedGold !== undefined && p.quotedGold !== (reformCost(s).gold ?? 0))
      return 'The price changed with the new age. Review the latest cost.'
    return reform(s, p)
  }
  if (a === 'commission') return commission(s, p?.id)
  if (a === 'begin') {
    if (h.active) return 'Your builders already have a project.'
    const w = byName.get(p?.id)
    const city = own(s).find((c) => p?.x === c.x && p?.y === c.y)
    if (!city || !w || s.age < w.age || h.won.some((item) => item.id === w.name))
      return 'Choose an available wonder and a home city.'
    if (!spend(s, w.cost)) return 'Gather the missing construction materials.'
    h.active = { id: w.name, location: { x: city.x, y: city.y }, spent: 0, boost: 0 }
    note(s, 'Construction began on ' + w.name + ' in ' + city.name + '.')
    return 'Wonder commissioned'
  }
  if (!h.active || h.active.id !== p?.id) return 'No matching construction project.'
  if (a === 'stop') {
    abandon(s, h.active, false)
    return 'Unspent materials returned'
  }
  if (a === 'accelerate') {
    const w = byName.get(h.active.id)!
    if (h.active.boost >= 60 || w.duration - h.active.spent - h.active.boost <= 30)
      return 'Extra crews are unavailable.'
    if (!spend(s, accelerateCost(w))) return 'More food and gold required.'
    h.active.boost += 30
    return 'Extra crews saved 30 seconds'
  }
  return 'Unknown heritage order.'
}
export function heritageTick(s: Game) {
  const h: HeritageState = s.heritage
  const p = h.active
  if (s.sec % 30 === 0) peopleTick(s)
  if (p) p.spent++
  if (p && p.spent + p.boost >= byName.get(p.id)!.duration) {
    h.won.push({ id: p.id, owner: 0, location: p.location, sec: s.sec })
    note(s, p.id + ' is complete.')
    h.active = null
  }
  const elapsed = s.sec % 1080
  if (s.sec <= 6480 && [450, 690, 930].includes(elapsed)) {
    for (const w of eras[s.age - 1]) {
      const plan = rivalPlan(s, w)
      if (plan?.deadline !== s.sec || h.won.some((v) => v.id === w.name)) continue
      const { x, y, name } = plan.city
      const lost = h.active?.id === w.name
      if (lost) abandon(s, h.active!, true)
      h.won.push({ id: w.name, owner: plan.owner, location: { x, y }, sec: s.sec })
      note(s, name + ' completed ' + w.name + '.' + (lost ? ' 70% of remaining materials returned.' : ''))
    }
  }
  for (const [key, v] of Object.entries(heritageOutput(s))) s.res[key] = Math.max(0, s.res[key] + v / 60)
}
