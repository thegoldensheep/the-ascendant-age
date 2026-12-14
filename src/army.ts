import { count, distance, note, own, seats, spend } from './shared'
import type { Game, Tile, City } from './shared'
import { magicBonus } from './magic'
import { terrain } from './geo'
import { civicBonus, civicPact, key, partner } from './civic'

export const seatNames = [
  'Northwatch',
  'Tidecross',
  'Glenharbor',
  'Sunspire',
  'Highgate',
  'Sylvenford',
  'Emberpass',
]
export const ranks = ['Recruit', 'Trained', 'Experienced', 'Veteran', 'Elite', 'Legendary']
export const officerNames = [
  'Serath',
  'Tala',
  'Corin',
  'Neris',
  'Olya',
  'Fenn',
  'Kato',
  'Vira',
  'Leona',
  'Esra',
  'Ansel',
  'Isla',
]
const ages = [
  'Wayfinder|Tribal Guard|Hill Runner|Forest Warden|River Watch|Hearth Sentinel|Mounted Courier|Camp Healer|Pack Caravan|Village Builder|Spirit Companion|Elder Standard',
  'Crown Guard|Shield Fellowship|Royal Rider|Border Ranger|City Watch|Mountain Guard|River Galley|Supply Wagon|Field Physician|Engineering Guild|Herald|Sacred Knight',
  'Line Cohort|Vanguard|Heavy Guard|Frontier Cavalry|Highland Regiment|Expedition Company|Ironclad Escort|Steam Transport|Railway Corps|Field Hospital|Signal Company|Rune Guard',
  'Modern Regiment|Mechanized Cohort|Armored Guardian|Rapid Response Group|Survey Squadron|Air Transport Wing|Fleet Escort|Industrial Support Corps|Mobile Medical Unit|Command Vehicle|Arcane Response Team|Peacekeeper',
  'Aether Legion|Autonomous Guardian|Sky Cavalry|Adaptive Cohort|Crystal Sentinel|Sky Frigate|Grand Carrier|Deepwater Vessel|Predictive Command|Reconstruction Swarm|Astral Physician|Dimensional Surveyor',
  'Ascendant Legion|Eternal Guard|Living Colossus|Celestial Ranger|Phase Walker|Worldship|Stellar Escort|Quantum Command|Automated Host|Restoration Engine|Divine Champion|Realmkeeper',
]
const roleStats = {
  Core: [1, 1, 1, 1],
  Guardian: [0.9, 1.5, 0.7, 1.2],
  Swift: [0.85, 0.75, 1.6, 1.2],
  Scout: [0.4, 0.5, 2, 0.6],
  Elite: [1.4, 1.3, 1, 1.7],
  Medic: [0.3, 0.7, 1, 0.8],
  Carrier: [0.1, 0.6, 1.2, 0.6],
  Automaton: [1.1, 1.1, 1, 1.4],
  Mystic: [1.2, 0.9, 1.1, 0.5],
  Officer: [0.4, 0.8, 1, 0.8],
}
type Role = keyof typeof roleStats
const roles: Role[][] = [
  [
    'Scout',
    'Core',
    'Swift',
    'Guardian',
    'Scout',
    'Guardian',
    'Swift',
    'Medic',
    'Carrier',
    'Officer',
    'Mystic',
    'Officer',
  ],
  [
    'Core',
    'Guardian',
    'Elite',
    'Scout',
    'Core',
    'Guardian',
    'Swift',
    'Carrier',
    'Medic',
    'Officer',
    'Officer',
    'Mystic',
  ],
  [
    'Core',
    'Swift',
    'Guardian',
    'Swift',
    'Guardian',
    'Scout',
    'Elite',
    'Carrier',
    'Carrier',
    'Medic',
    'Officer',
    'Mystic',
  ],
  [
    'Core',
    'Swift',
    'Guardian',
    'Elite',
    'Scout',
    'Carrier',
    'Guardian',
    'Carrier',
    'Medic',
    'Officer',
    'Mystic',
    'Officer',
  ],
  [
    'Core',
    'Automaton',
    'Swift',
    'Elite',
    'Guardian',
    'Guardian',
    'Carrier',
    'Scout',
    'Officer',
    'Automaton',
    'Medic',
    'Mystic',
  ],
  [
    'Core',
    'Guardian',
    'Elite',
    'Scout',
    'Swift',
    'Carrier',
    'Guardian',
    'Officer',
    'Automaton',
    'Medic',
    'Mystic',
    'Officer',
  ],
]
export const trait: Record<Role, string> = {
  Core: 'Steady power with modest upkeep',
  Guardian: '+20% power while stationed',
  Swift: 'Fast movement across regions',
  Scout: '+8% force speed',
  Elite: 'Exceptional power, 2 command',
  Medic: '+50% force recovery',
  Carrier: '−20% force upkeep',
  Automaton: 'Requires iron instead of timber',
  Mystic: '+25% power in Skytide',
  Officer: '+8% force power',
}
const adaptation = ['Plains', 'Highlands', 'Woods', 'Rivers', 'Coast', 'Sky'] as const
type Adaptation = (typeof adaptation)[number]
function affinity(name: string, id: number): Adaptation {
  if (/Sky|Air |Celestial|Worldship|Phase Walker|Stellar/.test(name)) return 'Sky'
  if (/River/.test(name)) return 'Rivers'
  if (/Fleet|Deepwater|Ironclad|Harbor/.test(name)) return 'Coast'
  if (/Mountain|Hill|Highland|Colossus/.test(name)) return 'Highlands'
  if (/Forest|Border Ranger|Expedition/.test(name)) return 'Woods'
  return adaptation[id % 4]
}
const baseStrength = [10, 17, 28, 45, 72, 115]
const baseProtection = [8, 14, 23, 36, 58, 92]
const round = (n: number) => Math.round(n * 1000) / 1000
export const roster = ages.flatMap((line, i) =>
  line.split('|').map((name, j) => {
    const role = roles[i][j]
    const [atk, p, m, s] = roleStats[role]
    const cost: Record<string, number> = {
      gold: Math.ceil((6 + i * 3) * s),
      food: Math.ceil((4 + 2 * i) * s),
    }
    if (role === 'Mystic') cost.mana = 10 + i * 4
    else if (role === 'Automaton') cost.iron = 4 + i * 2
    else cost.wood = 2 + i
    const upgradeCost: Record<string, number> = { gold: 3 + i * 2 }
    return {
      id: i * 12 + j,
      name,
      role,
      affinity: affinity(name, i * 12 + j),
      age: i + 1,
      strength: Math.round(baseStrength[i] * atk),
      protection: Math.round(baseProtection[i] * p),
      speed: m,
      command: role === 'Elite' ? 2 : 1,
      training: [20, 30, 40, 50, 60, 75][i],
      endurance: [100, 120, 145, 175, 210, 250][i],
      food: round(s * (0.25 + i * 0.045)),
      gold: round(s * (0.2 + i * 0.04)),
      cost,
      upgradeCost,
    }
  }),
)
const militaryTech = [
  'Organized Service|Cohort Training|Exploration Doctrine|Field Support|Regional Watch|Command Standards',
  'Professional Service|Military Administration|Organized Mobility|Maritime Command|Fortified Settlements|Officer Education',
  'Modern Formations|Expedition Logistics|Combined Organization|Field Medicine|Naval Engineering|Strategic Planning',
  'Mechanized Movement|Aerial Operations|Electronic Coordination|Rapid Deployment|Advanced Recovery|Theater Command',
  'Autonomous Formations|Predictive Strategy|Sky Fleets|Adaptive Organization|Exotic Mobility|Advanced Command',
  'Interrealm Operations|Ascendant Formations|Quantum Coordination|Strategic Worldships|Eternal Service|Military Ascension',
].map((r) => r.split('|'))

export const banners = [
  'Dawn',
  'Oak',
  'Iris',
  'Crest',
  'Flame',
  'Breeze',
  'Oath',
  'Rose',
  'Wave',
  'Moon',
  'Fox',
  'Raven',
]
export const stances = ['Sentinel', 'Expedition', 'Relief'] as const
export type Stance = (typeof stances)[number]
export const stanceHint: Record<Stance, string> = {
  Sentinel: '+10% stationed power · standard travel',
  Expedition: '+30% speed · +15% upkeep',
  Relief: '+50% recovery · −10% power',
}
export const merits = ['Resolve', 'Travel', 'Economy', 'Healing', 'Leadership', 'Tradition']
const experienceByRole: Record<Role, number[]> = {
  Core: [10, 20, 10, 25, 2, 25],
  Guardian: [16, 10, 10, 30, 2, 20],
  Swift: [10, 30, 10, 20, 1, 30],
  Scout: [8, 35, 12, 20, 1, 30],
  Elite: [18, 18, 6, 22, 2, 20],
  Medic: [6, 16, 10, 50, 1, 30],
  Carrier: [6, 25, 20, 15, 2, 25],
  Automaton: [14, 20, 15, 30, 1, 15],
  Mystic: [15, 12, 8, 30, 1, 40],
  Officer: [8, 16, 10, 20, 3, 35],
}
const career = (Object.keys(roleStats) as Role[]).map((role) =>
  merits.map((name, i) => {
    const n = experienceByRole[role][i]
    const effect = [
      '+' + n + '% power',
      '+' + n + '% speed',
      '−' + n + '% upkeep',
      '+' + n + '% recovery',
      '+' + n + ' command',
      '+' + n + '% experience',
    ][i]
    return { id: role + ' ' + name, role, name, effect, value: i === 4 ? n : n / 100 }
  }),
)
export const promotions = career.flat()
export function vocation(f: Force) {
  const leader = roster[f.ids[0]]
  return career.find((group) => group[0].role === leader?.role) ?? career[0]
}
function trained(f: Force, i: number) {
  return f.perks.includes(i) ? vocation(f)[i].value : 0
}
export interface Force extends Tile {
  id: string
  name: string
  commander: string
  ids: number[]
  stance: Stance
  xp: number
  perks: number[]
  cohesion: number
  morale: number
  health: number
  reserves: number
  auto: boolean
  shortage: boolean
  to: Tile | null
  travel: number
  returning: boolean
  patrol: Tile | null
  rally: Tile | null
  waypoints: Tile[]
  convoy: { arrive: number; seconds: number } | null
  training: { applied: number[]; end: number; began: number; upgrade: boolean } | null
  drill: number
  refit: number
  action: string
}
type Template = { name: string; ids: number[]; stance: Stance }
export type Seat = { owner: number; guard: number; control: number; assault: number; by: number }
export type ArmyState = {
  seats: number
  forces: Force[]
  next: number
  locations: Seat[]
  templates: Template[]
  nextChallenge: number
  renown: number
  diplomacy?: Influence
}
export function armyInit(): ArmyState {
  return {
    seats: 0,
    next: 0,
    forces: [],
    locations: seats.map((_, i) => ({
      owner: i < 3 ? -1 : i - 2,
      guard: 100,
      control: 0,
      assault: 0,
      by: 0,
    })),
    templates: [],
    nextChallenge: 360,
    renown: 0,
    diplomacy: freshInfluence(),
  }
}
export function presetPlans(s: Game): Template[] {
  const sets = [
    'Homeland Guard|Guardian Core',
    'Pathfinders|Scout Swift',
    'Supply line|Carrier Core',
    'Relief mission|Medic Core',
    'Anchorage|Guardian Guardian Carrier',
    'Waywatch|Scout Guardian Officer',
    'Mobile reserve|Swift Swift Medic',
    'First expedition|Core Swift Carrier',
    'Council escort|Officer Core Core',
    'Star pact|Mystic Core Guardian',
    'Wind host|Swift Scout Swift Carrier',
    'Sanctuary|Guardian Guardian Medic Officer',
    'Crown host|Core Core Guardian Officer',
    'Royal commission|Elite Core Officer Medic',
    'Trade convoy|Carrier Carrier Core Scout',
    'Storm company|Mystic Mystic Swift Medic',
    'Rescue guild|Medic Medic Guardian Swift',
    'Grand host|Core Core Guardian Guardian Carrier Officer',
    'Temple order|Mystic Mystic Medic Carrier Officer',
    'Vernal company|Guardian Core Carrier Medic Scout',
  ]
  return sets.map((line, i) => {
    const [name, classes] = line.split('|')
    const ids = classes.split(' ').map(
      (role) =>
        roster
          .slice(0, s.age * 12)
          .reverse()
          .find((u) => u.role === role)?.id ?? (s.age - 1) * 12 + 1,
    )
    return { name, ids, stance: i % 4 === 3 ? 'Relief' : i % 4 === 1 ? 'Expedition' : 'Sentinel' }
  })
}
export function armyData(s: Game): ArmyState {
  return s.army
}
export function capacity(s: Game) {
  const army = armyData(s)
  const tech = Array.from(
    { length: 6 },
    (_, i) => militaryTech.filter((line) => s.tech.includes(line[i])).length,
  )
  const cap =
    10 +
    count(s, 'fort') * 3 +
    2 * own(s).length +
    tech[1] * 2 +
    army.forces.reduce((a, f) => a + trained(f, 4), 0)
  const used = army.forces.reduce(
    (n, f) =>
      n +
      [...f.ids, ...(f.training && !f.training.upgrade ? f.training.applied : [])].reduce(
        (a, id) => a + roster[id].command,
        0,
      ),
    0,
  )
  return { cap, used, efficiency: Math.min(1, cap / Math.max(used, 1)), tech }
}
export function promotionRank(f: Force) {
  return Math.min(5, Math.floor(f.xp / 100))
}
function readyFor(s: Game, f: Force) {
  return f.ids.length > 0 && f.reserves > 0 && !f.to && !f.returning && f.drill <= s.sec
}
function closestDepot(s: Game, p: Tile) {
  return (
    [...own(s), ...s.sites.filter((a) => a.kind === 'fort')].sort(
      (a, b) => distance(p, a) - distance(p, b),
    )[0] ?? { x: 24, y: 16 }
  )
}
export function stats(s: Game, f: Force, env = capacity(s)) {
  const list = f.ids.map((id) => roster[id])
  const n = (role: Role) => list.filter((l) => l.role === role).length
  const { efficiency, tech } = env
  const support = 1 + Math.min(0.32, n('Officer') * 0.08)
  const local = ground(f)
  const combinedPower = list.reduce(
    (total, l) =>
      total +
      (l.strength + l.protection * 0.55) *
        (l.affinity === local ? 1.15 : 1) *
        (l.role === 'Guardian' && !f.to ? 1.2 : l.role === 'Mystic' && s.sky ? 1.25 : 1),
    0,
  )
  const power =
    combinedPower *
    support *
    (1 +
      promotionRank(f) * 0.05 +
      trained(f, 0) +
      tech[0] * 0.06 +
      magicBonus(s, 'army') +
      (f.refit > s.sec ? 0.25 : 0)) *
    (f.stance === 'Sentinel' && !f.to ? 1.1 : f.stance === 'Relief' ? 0.9 : 1) *
    efficiency *
    (1 - (armyData(s).diplomacy?.exhaustion ?? 0) * 0.003) *
    (0.3 + f.morale * 0.007) *
    (0.4 + f.health * 0.006) *
    (0.3 + f.cohesion * 0.007) *
    (f.reserves > 0 ? 1 : 0)
  const rate =
    Math.max(0.15, 1 - tech[3] * 0.05 - trained(f, 2) - civicBonus(s, 'supply')) *
    Math.max(0.4, 1 - 0.2 * n('Carrier')) *
    (f.stance === 'Expedition' ? 1.15 : 1)
  const food = round(list.reduce((sum, l) => sum + l.food, 0) * rate)
  const gold = round(list.reduce((sum, l) => sum + l.gold, 0) * rate)
  const speed =
    (list.reduce((sum, l) => sum + l.speed, 0) / Math.max(list.length, 1)) *
    (1 + tech[2] * 0.08 + n('Scout') * 0.08 + trained(f, 1) + (f.stance === 'Expedition' ? 0.3 : 0))
  const perHex = Math.max(2, Math.ceil(10 / Math.max(0.2, speed * efficiency)))
  const recovery = 1 + tech[4] * 0.1 + trained(f, 3) + 0.5 * n('Medic') + (f.stance === 'Relief' ? 0.5 : 0)
  const delivery = 5 + 4 * distance(f, closestDepot(s, f))
  const endurance = list.reduce((sum, l) => sum + l.endurance, 0)
  return { power: Math.round(power), food, gold, perHex, recovery, delivery, endurance }
}
type Price = Record<string, number>
export function price(s: Game, ids: number[], f?: Force, upgrade = false) {
  const cost: Price = {}
  let training = 0
  for (const [index, id] of ids.entries()) {
    if (upgrade && f?.ids[index] === id) continue
    const row = roster[id]
    for (const [k, v] of Object.entries(upgrade ? row.upgradeCost : row.cost)) cost[k] = (cost[k] || 0) + v
    training += row.training
  }
  const march = f ? 4 * distance(f, closestDepot(s, f)) : 0
  const time =
    Math.ceil(
      ((training * (1 - 0.05 * capacity(s).tech[5])) / (1 + Math.min(0.6, count(s, 'fort') * 0.1))) *
        (upgrade ? 0.5 : 1),
    ) + march
  return { cost, time }
}
export function nextTier(s: Game, f: Force) {
  return f.ids.map((id) => {
    const row = roster[id]
    return (
      roster
        .slice(0, s.age * 12)
        .reverse()
        .find((u) => u.age > row.age && u.role === row.role)?.id ?? id
    )
  })
}
function recruit(s: Game, ids: number[], force: Force | undefined, stance: Stance, upgrade = false) {
  const a = armyData(s)
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.some((id) => !Number.isInteger(id) || !roster[id] || roster[id].age > s.age)
  )
    return 'This cohort is not available yet.'
  if (ids.length + (upgrade ? 0 : force?.ids.length || 0) > 8) return 'A formation can hold up to 8 cohorts.'
  if (force?.training) return 'Training already in progress.'
  if (!force && a.forces.length >= 12) return 'All 12 command banners are in use.'
  if (upgrade && (!force || !ids.some((id, i) => id !== force!.ids[i]))) return 'All cohorts are current.'
  const { cost, time } = price(s, ids, force, upgrade)
  if (!spend(s, cost)) return 'Gather the listed supplies before training.'
  const { x, y } = own(s)[0] ?? { x: 24, y: 16 }
  if (!force) {
    const i = banners.findIndex((b) => !a.forces.some((g) => g.name === b + ' Company'))
    force = {
      x,
      y,
      id: 'force' + ++a.next,
      commander: officerNames[i],
      name: banners[i] + ' Company',
      stance: stances.includes(stance) ? stance : 'Sentinel',
      ids: [],
      xp: 0,
      perks: [],
      cohesion: 100,
      morale: 100,
      health: 100,
      reserves: 240,
      auto: true,
      shortage: false,
      to: null,
      travel: 0,
      returning: false,
      rally: null,
      patrol: null,
      waypoints: [],
      convoy: null,
      training: null,
      drill: 0,
      refit: 0,
      action: 'Muster',
    }
    a.forces.push(force)
  }
  force.training = { applied: [...ids], end: s.sec + time, began: s.sec, upgrade }
  note(s, force.name + ' · ' + (upgrade ? 'reorganization' : 'training') + ' started')
  return force.name + ' · ready in ' + time + 's'
}
function setDestination(f: Force, p: Tile, action: string) {
  f.to = distance(f, p) > 0 ? { x: p.x, y: p.y } : null
  f.travel = 0
  f.drill = 0
  f.action = f.to ? action : 'Hold'
}
function validTile(tile: Tile) {
  return (
    Number.isInteger(tile?.x) &&
    tile.x >= 0 &&
    tile.x < 48 &&
    Number.isInteger(tile?.y) &&
    tile.y >= 0 &&
    tile.y < 32
  )
}
function deliver(s: Game, f: Force, details = stats(s, f)) {
  if (!f.ids.length || f.convoy) return 'A shipment is already on the road.'
  const seconds = 240 - f.reserves
  if (seconds <= 0) return 'Reserves are full.'
  if (!spend(s, { food: round((details.food * seconds) / 60), gold: round((details.gold * seconds) / 60) })) {
    if (!f.shortage) {
      note(s, f.name + ' · need food and coin for supplies')
      f.shortage = true
    }
    return 'Insufficient food or coin.'
  }
  f.shortage = false
  f.convoy = { seconds, arrive: s.sec + details.delivery }
  return 'Supplies arrive in ' + details.delivery + 's'
}
export function armyCommand(s: Game, a: string, p: any): string {
  const arm = armyData(s),
    f = arm.forces.find((g) => g.id === p?.id)
  if (['launch', 'aid', 'settle', 'release', 'join'].includes(a)) return politicsCommand(s, a, p)
  if (a === 'removePlan' && Number.isInteger(p?.index) && arm.templates[p.index]) {
    arm.templates.splice(p.index, 1)
    return 'Formation removed.'
  }
  if (a === 'recruit') {
    if (p?.id && !f) return 'Formation missing.'
    return recruit(s, p?.ids, f, p?.stance)
  }
  if (!f) return 'Select a formation.'
  if (a === 'retire') {
    if (f.training) return 'Wait for training to finish.'
    if (p.confirm !== true) return 'Confirm retirement first.'
    const gained = Math.floor(f.xp / 50)
    s.res.knowledge += gained
    arm.forces = arm.forces.filter((g) => g !== f)
    updateControl(s)
    note(s, f.name + ' retired · ' + gained + ' knowledge preserved')
    return 'Company retired.'
  }
  if (!f.ids.length) return 'Training is still in progress.'
  if (a === 'auto') {
    f.auto = !f.auto
    return f.auto ? 'Auto-supply enabled.' : 'Manual supply enabled.'
  }
  if (a === 'convoy') return deliver(s, f)
  if (a === 'stance' && stances.includes(p.stance)) {
    f.stance = p.stance
    return 'Posture set to ' + p.stance
  }
  if (a === 'refit') {
    if (f.refit > s.sec) return 'Enhanced gear is already active.'
    if (!spend(s, { iron: 2 * f.ids.length })) return 'More iron is needed.'
    f.refit = s.sec + 180
    return 'Enhanced gear for 3 minutes.'
  }
  if (a === 'upgrade') return recruit(s, nextTier(s, f), f, f.stance, true)
  if (a === 'save') {
    if (arm.templates.length >= 20) return 'Delete a saved plan first.'
    arm.templates.push({
      name: f.name + ' ' + (arm.templates.length + 1),
      ids: [...f.ids],
      stance: f.stance,
    })
    return 'Formation saved under Plans.'
  }
  if (a === 'promote') {
    const i = p.perk
    if (!Number.isInteger(i) || !merits[i] || f.perks.includes(i) || f.perks.length >= promotionRank(f))
      return 'No promotion available.'
    f.perks.push(i)
    return 'Promotion earned · ' + merits[i]
  }
  if (a === 'emblem') {
    if (arm.renown < 25) return 'Requires 25 renown from holding or securing seats.'
    if (f.cohesion >= 100 && f.morale >= 100) return 'Cohesion and morale already at maximum.'
    arm.renown -= 25
    f.cohesion = Math.min(100, f.cohesion + 35)
    f.morale = Math.min(100, f.morale + 35)
    return 'The company rallied under its banner.'
  }
  if (f.returning) return 'Recovering at the nearest depot.'
  if (a === 'queue') {
    if (!validTile(p)) return 'Select a valid destination.'
    if (f.waypoints.length >= 7) return 'Up to eight destinations per march.'
    if (!distance(f.waypoints.at(-1) ?? f.to ?? f, p)) return 'Already heading here.'
    f.patrol = f.rally = null
    if (!f.to) setDestination(f, p, 'March')
    else f.waypoints.push({ x: p.x, y: p.y })
    f.action = 'March'
    updateControl(s)
    return 'March planned via ' + (1 + f.waypoints.length) + ' destinations.'
  }
  if (a === 'move' || a === 'patrol' || a === 'home' || a === 'hold' || a === 'drill') {
    if ((a === 'move' || a === 'patrol') && !validTile(p)) return 'Select a valid destination.'
    if (a === 'drill' && f.xp >= 500) return 'Already at maximum experience.'
    if (a === 'drill' && f.drill > s.sec) return 'Training is underway.'
    if (a === 'drill' && !spend(s, { gold: 4, food: 4 })) return 'Drills require 4 coin and 4 food.'
    f.waypoints = []
    f.patrol = a === 'patrol' ? { x: p.x, y: p.y } : null
    f.rally = a === 'patrol' ? { x: f.x, y: f.y } : null
    setDestination(
      f,
      a === 'home' ? closestDepot(s, f) : a === 'hold' || a === 'drill' ? f : p,
      a === 'home' ? 'Return' : a === 'patrol' ? 'Patrol' : 'March',
    )
    if (a === 'drill') {
      f.drill = s.sec + 45
      f.action = 'Drill'
    }
    updateControl(s)
    return f.name + ' · ' + f.action + (f.to ? ' to ' + f.to.x + ', ' + f.to.y : '')
  }
  return 'Order not available.'
}
export function markers(s: Game) {
  const a = armyData(s)
  if (!a?.forces) return []
  const allies = a.forces
    .filter((f) => f.ids.length)
    .map(({ x, y, id, name }) => ({ x, y, id, name, enemy: false }))
  return [
    ...allies,
    ...a.locations.flatMap((loc, i) => {
      if (!loc.assault) return []
      const target = seats[i],
        origin = s.cities.find((c) => c.owner === loc.by) ?? target
      const t = Math.min(1, Math.max(0, (loc.assault - s.sec) / 180))
      return [
        {
          id: 'challenge' + i,
          name: 'Challenger',
          x: Math.round(origin.x * t + target.x * (1 - t)),
          y: Math.round(origin.y * t + target.y * (1 - t)),
          enemy: true,
        },
      ]
    }),
  ]
}
function ground(p: Tile): Adaptation {
  switch (terrain(p)) {
    case 'Sea':
      return 'Coast'
    case 'Riverlands':
      return 'Rivers'
    case 'Woodlands':
    case 'Pine forest':
    case 'Forest':
      return 'Woods'
    case 'Highlands':
    case 'Snow peaks':
      return 'Highlands'
    default:
      return 'Plains'
  }
}
function nextStep(f: Tile, p: Tile) {
  let best = distance(f, p),
    x = f.x,
    y = f.y
  for (let ny = f.y - 1; ny <= f.y + 1; ny++)
    for (let nx = f.x - 1; nx <= f.x + 1; nx++) {
      const trial = { x: nx, y: ny }
      if (validTile(trial) && distance(f, trial) === 1 && distance(trial, p) < best) {
        best = distance(trial, p)
        x = nx
        y = ny
      }
    }
  return { x, y }
}
// Both map predictions and the live march use the same per-hex travel cost.
function legDuration(f: Force, p: Tile, perHex: number) {
  const region = ground(p)
  if (f.ids.some((id) => roster[id].affinity === 'Sky' || roster[id].affinity === region)) return perHex
  const factor = region === 'Coast' ? 2 : region === 'Highlands' ? 1.6 : region === 'Plains' ? 1 : 1.25
  return Math.ceil(perHex * factor)
}
export function marchingTime(f: Force, target: Tile, perHex: number) {
  let t = 0
  let cursor: Tile = f
  for (let i = 0; i < distance(f, target); i++) {
    cursor = nextStep(cursor, target)
    t += legDuration(f, cursor, perHex)
  }
  return t
}
export function seatStatus(s: Game, i: number, env = capacity(s)) {
  const seat = armyData(s).locations[i]
  const forces = armyData(s).forces.filter((f) => distance(f, seats[i]) === 0 && readyFor(s, f))
  const power = forces.reduce((sum, f) => sum + stats(s, f, env).power, 0)
  const hostile = seat.owner > 0 ? seat.owner : seat.by
  const pact = hostile > 0 && civicPact(s, hostile)
  const rivalPower =
    hostile > 0 && !pact
      ? Math.ceil(baseStrength[s.age - 1] * (1.3 + 0.12 * i) * (0.5 + 0.005 * seat.guard))
      : 0
  return { forces, power, rivalPower, pact, hostile }
}
function updateControl(s: Game) {
  const a = armyData(s)
  a.seats = a.locations.filter(
    (l, i) => l.owner === 0 && a.forces.some((f) => distance(f, seats[i]) === 0 && readyFor(s, f)),
  ).length
}
function award(f: Force, n: number) {
  f.xp = Math.min(500, f.xp + n * (1 + trained(f, 5)))
}
function retreat(s: Game, f: Force) {
  f.waypoints = []
  f.patrol = f.rally = null
  setDestination(f, closestDepot(s, f), 'Recover')
  f.returning = true
  note(s, f.name + ' withdrawing to recover.')
}
function handleSeat(s: Game, i: number, env: ReturnType<typeof capacity>) {
  const a = armyData(s),
    l = a.locations[i]
  const { power, rivalPower, pact, forces } = seatStatus(s, i, env)
  if (l.assault && pact) {
    l.assault = 0
    l.by = 0
    l.guard = 100
    note(s, 'Pact honored · ' + seatNames[i] + ' contest ended')
  }
  if (l.owner === 0) {
    if (!forces.length) l.control = Math.max(0, l.control - 5)
    else l.control = Math.min(30, l.control + 5)
    if (!l.control) {
      l.owner = l.assault && s.sec >= l.assault ? l.by : -1
      if (l.owner > 0) {
        l.assault = 0
        l.by = 0
      }
      note(s, seatNames[i] + ' no longer held.')
    }
  } else if (!forces.length) l.control = 0
  if (!forces.length) {
    if (l.assault && l.assault <= s.sec) {
      l.owner = l.by
      l.by = 0
      l.assault = 0
      l.control = 0
      note(s, seatNames[i] + ' claimed by a rival.')
    }
    l.guard = Math.min(100, l.guard + 2)
    return
  }
  if (l.assault > s.sec || (l.owner === 0 && !l.assault)) {
    if (s.sec % 60 === 0) {
      for (const f of forces) award(f, 4)
      a.renown++
      s.res.culture += 0.5
    }
    return
  }
  if (rivalPower > 0) {
    const odds = power / Math.max(1, power + rivalPower)
    l.guard = Math.max(0, l.guard - 22 * odds)
    for (const f of forces) {
      const vulnerability = baseStrength[s.age - 1] / Math.max(1, stats(s, f, env).endurance * 0.1)
      const pressure = 16 * (1 - odds) * Math.min(1.6, Math.max(0.5, vulnerability))
      f.cohesion = Math.max(0, f.cohesion - pressure)
      f.health = Math.max(0, f.health - pressure * 0.4)
      f.morale = Math.max(0, f.morale - pressure * 0.6)
      f.action = 'Contested'
      award(f, 4)
      if (f.cohesion <= 25 || f.health <= 35 || f.morale <= 30) retreat(s, f)
    }
    if (l.guard > 0) return
  }
  if (l.assault) {
    l.assault = l.by = 0
    l.guard = 100
    a.renown += 12
    note(s, 'Challenge resolved · ' + seatNames[i] + ' held.')
  } else {
    if (l.owner > 0) {
      l.owner = -1
      l.guard = 100
      l.control = 0
    }
    l.control = Math.min(30, l.control + 5)
    if (l.control === 30) {
      l.owner = 0
      a.renown += 10
      for (const f of forces) award(f, 30)
      note(s, 'New seat · ' + seatNames[i] + ' under your banner')
    }
  }
  for (const f of forces) if (!f.returning) f.action = 'Hold'
}
export function armyTick(s: Game) {
  const a = armyData(s)
  if (
    !a.forces.length &&
    !a.diplomacy?.campaign &&
    !a.diplomacy?.exhaustion &&
    !a.diplomacy?.treaties.length &&
    !a.locations.some((l) => l.owner === 0 || l.assault)
  )
    return
  const env = capacity(s)
  for (const f of a.forces) {
    if (f.training && s.sec >= f.training.end) {
      const unit = f.training
      if (unit.upgrade) f.ids = unit.applied
      else {
        f.reserves = Math.floor(
          (f.reserves * f.ids.length + 240 * unit.applied.length) / (f.ids.length + unit.applied.length),
        )
        f.ids.push(...unit.applied)
      }
      f.training = null
      if (f.action === 'Muster') f.action = 'Hold'
      note(s, f.name + ' · ' + (unit.upgrade ? 'reorganization complete' : 'cohorts ready'))
    }
    if (!f.ids.length) continue
    if (f.convoy && f.convoy.arrive <= s.sec) {
      f.reserves = Math.min(240, f.reserves + f.convoy.seconds)
      f.convoy = null
    }
    f.reserves = Math.max(0, f.reserves - 1)
    if (!f.reserves && !f.returning) retreat(s, f)
    if (!f.to && s.sec % 5 !== 0 && (!f.drill || f.drill > s.sec)) continue
    const data = stats(s, f, env)
    if (f.auto && !f.convoy && f.reserves <= 120 && s.sec % 10 === 0) deliver(s, f, data)
    if (!f.reserves && s.sec % 5 === 0) {
      f.morale = Math.max(20, f.morale - 2)
      f.cohesion = Math.max(20, f.cohesion - 1)
    }
    if (f.to) {
      f.travel++
      const step = nextStep(f, f.to)
      if (f.travel >= legDuration(f, step, data.perHex)) {
        f.x = step.x
        f.y = step.y
        f.travel = 0
        if (distance(f, f.to) === 0) {
          award(f, 2)
          if (f.waypoints.length) f.to = f.waypoints.shift()!
          else if (f.patrol && f.rally && distance(f.patrol, f.rally) > 0)
            f.to = distance(f, f.patrol) === 0 ? f.rally : f.patrol
          else {
            f.to = null
            f.action = f.returning ? 'Recover' : 'Hold'
            note(s, f.name + ' reached ' + f.x + ', ' + f.y)
          }
        }
      }
    } else if (f.drill && f.drill <= s.sec) {
      f.drill = 0
      f.action = 'Hold'
      award(f, 50)
      note(s, f.name + ' completed drills · experience earned')
    }
    if (f.reserves && s.sec % 5 === 0) {
      const resting = !f.to && f.action !== 'Contested'
      if (resting || f.returning) {
        const regen = data.recovery * (f.returning ? 5 : 1)
        f.health = Math.min(100, f.health + regen)
        f.morale = Math.min(100, f.morale + regen)
        f.cohesion = Math.min(100, f.cohesion + regen)
      }
      if (f.action === 'Contested') f.action = 'Hold'
      if (f.returning && !f.to && Math.min(f.health, f.cohesion, f.morale) > 85) {
        f.returning = false
        f.action = 'Hold'
      }
    }
  }
  if (s.sec % 5 === 0) {
    resolvePolitics(s)
    for (let i = 0; i < seats.length; i++) handleSeat(s, i, env)
    if (s.sec >= a.nextChallenge) {
      const held = a.locations.map((l, i) => (l.owner === 0 && !l.assault ? i : -1)).filter((i) => i >= 0)
      const parties = s.cities.filter((c) => c.owner > 0 && c.owner < 6 && !civicPact(s, c.owner))
      if (held.length && parties.length) {
        const k = Math.abs(s.seed + Math.floor(s.sec / 300))
        const i = held[k % held.length]
        const l = a.locations[i]
        l.by = parties[k % parties.length].owner
        l.assault = s.sec + 180
        l.guard = 100
        note(s, 'Challenge at ' + seatNames[i] + ' in 3 min · reinforce or negotiate a pact.')
      }
      a.nextChallenge = s.sec + (held.length ? 300 : 60)
    }
  }
  updateControl(s)
}

// Campaigns leave a city's owner and population intact. The political relationship
// lives alongside the territory simulation so research races and councils persist.
export const aims = [
  {
    name: 'Border settlement',
    cost: { food: 8, gold: 6 },
    hold: 45,
    strength: 1.05,
    goal: 'Local autonomy',
    bonus: '+30 culture',
  },
  {
    name: 'Open passage',
    cost: { food: 14, gold: 10 },
    hold: 60,
    strength: 1.55,
    goal: 'Joint council',
    bonus: '+30 knowledge',
  },
  {
    name: 'Tributary charter',
    cost: { food: 20, gold: 15 },
    hold: 90,
    strength: 2.2,
    goal: 'Tribute',
    bonus: '+30 coin',
  },
]
export const settlements = [
  {
    name: 'Local autonomy',
    desc: 'Restore civilian rule and gain 3 culture per minute for 5 minutes. +20 favor.',
    support: 35,
    duration: 300,
  },
  {
    name: 'Joint council',
    desc: 'Share administration. +4 knowledge and 2 culture per minute for 10 minutes. +25 trust.',
    support: 75,
    duration: 600,
  },
  {
    name: 'Tribute',
    desc: 'Collect 8 coin per minute for 5 minutes. −20 favor. Support drops 8 each minute. Below 20 ends collection.',
    support: 50,
    duration: 300,
  },
]
export type Campaign = Tile & {
  owner: number
  name: string
  id: string
  aim: number
  started: number
  progress: number
  support: number
  occupied: boolean
  aidReady: number
  upkeep: number
  deadline: number
  cost: number
  shortage: boolean
}
type Agreement = Tile & {
  owner: number
  name: string
  term: number
  support: number
  next: number
  until: number
}
type Influence = { campaign: Campaign | null; exhaustion: number; treaties: Agreement[] }
function freshInfluence(): Influence {
  return { campaign: null, exhaustion: 0, treaties: [] }
}
export function politics(s: Game) {
  return armyData(s).diplomacy ?? freshInfluence()
}
function cityAt(s: Game, p: Tile) {
  return s.cities.find((c) => c.x === p.x && c.y === p.y && c.owner > 0 && c.owner < 6)
}
function meter(n: number) {
  return Math.min(100, Math.max(0, round(n)))
}
function foreign(s: Game, city: City, favor: number, trust: number, until: number) {
  const row = (s.civic.relations[key(city)] = partner(s, city))
  row.favor = Math.max(-20, Math.min(100, row.favor + favor))
  row.trust = meter(row.trust + trust)
  row.treaty = Math.max(row.treaty, until)
}
function dispatch(f: Force, t: Tile) {
  f.waypoints = []
  f.rally = f.patrol = null
  setDestination(f, t, 'Campaign')
}
function strength(s: Game, t: Tile) {
  const companies = armyData(s).forces.filter((f) => readyFor(s, f) && !distance(f, t))
  const power = companies.reduce((n, f) => n + stats(s, f).power, 0)
  return { companies, power }
}
export function forecast(s: Game, t: Tile, aim: number) {
  const { power, companies } = strength(s, t)
  const city = cityAt(s, t)
  const cost = Math.ceil(
    baseStrength[s.age - 1] * (aims[aim].strength + Math.min(0.6, (city?.pop ?? 0) / 100)),
  )
  return { companies, power, cost }
}
function peace(s: Game, choice: number) {
  const a = armyData(s),
    d = politics(s),
    war = d.campaign!
  const city = cityAt(s, war)
  const { companies, power } = strength(s, war)
  const term = settlements[choice]
  const duration = term?.duration ?? 120
  if (term) {
    if (!city || !war.occupied || power === 0) return 'Hold the city with a supplied company to sign terms.'
    if (war.support < term.support) return 'More civilian support needed. Deliver relief first.'
    if (civicPact(s, war.owner)) return 'A treaty has already ended this campaign.'
    d.treaties.push({
      x: war.x,
      y: war.y,
      owner: war.owner,
      name: war.name,
      term: choice,
      support: war.support,
      next: s.sec + 60,
      until: s.sec + duration,
    })
    foreign(s, city, [20, 10, -20][choice], [10, 25, -15][choice], s.sec + duration)
    a.renown += choice === war.aim ? 20 : 10
    if (choice === war.aim) s.res[['culture', 'knowledge', 'gold'][choice]] += 30
    for (const f of companies) award(f, 50)
    if (choice === 0) d.exhaustion = Math.max(0, d.exhaustion - 10)
  } else if (city) foreign(s, city, 0, 0, s.sec + duration)
  for (const f of a.forces) {
    if (f.returning) continue
    if (companies.includes(f) || (f.to && f.action === 'Campaign' && !distance(f.to, war))) {
      f.waypoints = []
      setDestination(f, closestDepot(s, f), 'Return')
    }
  }
  d.campaign = null
  const msg = war.name + ' · ' + (term?.name ?? 'Ceasefire') + ' signed'
  note(s, msg)
  return msg
}
function politicsCommand(s: Game, a: string, p: any) {
  const arm = armyData(s),
    d = politics(s),
    war = d.campaign
  if (a === 'release') {
    const i = d.treaties.findIndex((t) => t.x === p?.x && t.y === p?.y)
    if (i < 0) return 'This agreement has expired.'
    const [t] = d.treaties.splice(i, 1)
    const city = cityAt(s, t)
    if (city) foreign(s, city, 5, 0, t.until)
    note(s, t.name + ' · charter released, peace maintained')
    return 'Charter released.'
  }
  if (a === 'launch' || a === 'join') {
    const f = arm.forces.find((g) => g.id === p?.id)
    if (!f?.ids.length || f.returning || !f.reserves) return 'Choose a supplied company.'
    if (a === 'join') {
      if (!war) return 'No active campaign.'
      dispatch(f, war)
      updateControl(s)
      return f.name + ' assigned to ' + war.name
    }
    if (war) return 'Resolve the current campaign first.'
    if (d.exhaustion >= 70) return 'Rest until exhaustion is below 70.'
    const city = cityAt(s, p)
    if (!city || !Number.isInteger(p.aim) || !aims[p.aim]) return 'Choose a rival city and a valid objective.'
    if (civicPact(s, city.owner)) return 'An active pact protects this civilization.'
    const aim = aims[p.aim]
    if (!spend(s, aim.cost)) return 'Gather food and coin to fund the campaign.'
    const estimate = marchingTime(f, city, stats(s, f).perHex)
    d.campaign = {
      x: city.x,
      y: city.y,
      name: city.name,
      owner: city.owner,
      id: f.id,
      aim: p.aim,
      started: s.sec,
      progress: 0,
      support: 50,
      occupied: false,
      aidReady: 0,
      upkeep: s.sec + 60,
      deadline: s.sec + estimate + 360,
      cost: forecast(s, city, p.aim).cost,
      shortage: false,
    }
    arm.diplomacy = d
    foreign(s, city, -15, 0, 0) // Suspended trade separately costs ten trust in civicTick.
    dispatch(f, city)
    updateControl(s)
    note(s, city.name + ' · ' + aim.name + ' campaign started')
    return 'Campaign underway.'
  }
  if (!war) return 'No active campaign.'
  if (a === 'aid') {
    if (s.sec < war.aidReady) return 'Relief workers are still distributing supplies.'
    if (!strength(s, war).companies.length) return 'Wait until a supplied company arrives.'
    if (war.support === 100) return 'Support is already at maximum.'
    if (!spend(s, { food: 8, gold: 4 })) return 'Need 8 food and 4 coin.'
    war.aidReady = s.sec + 30
    war.support = meter(war.support + 25)
    d.exhaustion = meter(d.exhaustion - 3)
    return 'Relief distributed · +25 support'
  }
  if (a === 'settle' && Number.isInteger(p?.term) && p.term >= -1 && p.term < settlements.length)
    return peace(s, p.term)
  return 'Choose valid terms.'
}
function resolvePolitics(s: Game) {
  const d = armyData(s).diplomacy
  if (!d) return // saves from before campaigns
  for (let i = d.treaties.length - 1; i >= 0; i--) {
    const t = d.treaties[i]
    if (s.sec < t.next) continue
    t.next += 60
    if (t.term === 0) s.res.culture += 3
    else if (t.term === 1) {
      s.res.knowledge += 4
      s.res.culture += 2
    } else {
      s.res.gold += 8
      t.support = meter(t.support - 8)
    }
    if (t.support < 20 || s.sec >= t.until) {
      note(
        s,
        t.name + ' · ' + (t.support < 20 ? 'Local council refused further tribute' : 'Charter fulfilled'),
      )
      d.treaties.splice(i, 1)
    }
  }
  const war = d.campaign
  if (!war) {
    d.exhaustion = meter(d.exhaustion - 0.5)
    return
  }
  if (s.sec >= war.deadline || civicPact(s, war.owner) || !cityAt(s, war) || !armyData(s).forces.length) {
    peace(s, -1)
    return
  }
  const { companies, power } = strength(s, war)
  const near = power > 0
  if (s.sec >= war.upkeep) {
    war.shortage = !spend(s, { food: 3, gold: 2 })
    war.upkeep += 60
    if (war.shortage) {
      d.exhaustion = meter(d.exhaustion + 10)
      note(s, war.name + ' · unpaid campaign expenses')
    }
  }
  d.exhaustion = meter(d.exhaustion + (near ? 1 : 0.33) + (war.shortage ? 0.5 : 0))
  if (war.occupied) {
    if (!near || war.shortage) war.support = meter(war.support - 3)
  } else if (near) {
    if (power >= war.cost && !war.shortage) war.progress += 5
    else {
      war.progress = Math.max(0, war.progress - 2.5)
      war.support = meter(war.support - 0.5)
      for (const f of companies) {
        f.cohesion = Math.max(0, f.cohesion - 4)
        if (f.cohesion < 25) retreat(s, f)
      }
    }
    if (war.progress >= aims[war.aim].hold) {
      war.occupied = true
      war.deadline = s.sec + 180
      note(s, war.name + ' · provisional occupation. Offer terms within 3 minutes.')
    }
  } else war.progress = Math.max(0, war.progress - 2.5)
  if (war.support <= 0 || d.exhaustion >= 100) {
    note(s, war.name + ' · ' + (war.support <= 0 ? 'Civilian support lost' : 'Exhaustion limit reached'))
    peace(s, -1)
  }
}
