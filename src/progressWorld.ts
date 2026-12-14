// Independent map generation. Axial coordinates are stable save keys in row-major order.
import type { Game } from './shared'
import { note, spend } from './shared'
import { rng } from './geo'

export const chart: { q: number; r: number; x: number; y: number }[] = []
for (let r = -2; r <= 2; r++)
  for (let q = -2; q <= 2; q++)
    if (Math.abs(q + r) <= 2) {
      chart.push({ q, r, x: 160 + (q + r / 2) * 59, y: 146 + r * 51 })
    }
export const center = 9
export const border = chart.map((c) =>
  chart.flatMap((b, j) => {
    const dx = c.q - b.q,
      dy = c.r - b.r
    return Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + dy)) === 1 ? [j] : []
  }),
)
export const terrainNames = ['Grove', 'Ridge', 'Spring', 'Ruins', 'Gate']
type Goods = Record<string, number>
type Place = 'outpost' | 'mill' | 'depot' | 'archive' | 'refuge' | 'monument'
type Building = { kind: Place; title: string; icon: number; description: string; cost: Goods }
export const buildings: Building[] = [
  { kind: 'outpost', title: 'Colony', icon: 6, description: 'One more convoy. Adds 3 strain.', cost: {} },
  {
    kind: 'mill',
    title: 'Works',
    icon: 9,
    description: '+8 exports, +16 on ridges. Adds 2 strain.',
    cost: { iron: 30, wood: 50 },
  },
  {
    kind: 'depot',
    title: 'Depot',
    icon: 2,
    description: 'Save 1 import, 3 in a grove. Adds 1 strain.',
    cost: { wood: 20, stone: 60 },
  },
  {
    kind: 'archive',
    title: 'Academy',
    icon: 11,
    description: '+5 knowledge, +12 at springs. Adds 1 strain.',
    cost: { culture: 20, gold: 45 },
  },
  {
    kind: 'refuge',
    title: 'Refuge',
    icon: 14,
    description: 'Relieve 5 strain, 8 at springs.',
    cost: { stone: 35, food: 40 },
  },
  {
    kind: 'monument',
    title: 'Restore',
    icon: 4,
    description: 'Permanent +50% exports and −4 strain.',
    cost: { gold: 100, knowledge: 120, stone: 80 },
  },
]
export const byKind = Object.fromEntries(buildings.map((b) => [b.kind, b])) as Record<Place, Building>
export type Frontier = {
  tiles: number[]
  claimed: Record<number, Place>
  surveyed: number[]
  crew: { hex: number; due: number } | null
  strain: number
}

export type Crossing = {
  type: number
  variant: number
  level: number
  active: boolean
  delivered: number
  frontier?: Frontier
}
type Site = { kind: Place; terrain: number; hex: number }
type Objective = {
  title: string
  task: string
  landmark: string
  qualifies: (a: Site[], b: Frontier, r: Crossing) => boolean
}
const objective = (
  title: string,
  task: string,
  landmark: string,
  qualifies: Objective['qualifies'],
): Objective => ({ title, task, landmark, qualifies })
function on(a: Site[], kind: Place, terrain?: number) {
  return a.filter((b) => b.kind === kind && (terrain === undefined || b.terrain === terrain)).length
}
function nearby(a: Site[], kind: Place, other: Place) {
  return a.some((b) => b.kind === kind && a.some((c) => c.kind === other && border[b.hex].includes(c.hex)))
}
export const frontiers: Objective[] = [
  objective(
    'The advancing forest',
    'Build depots in two groves.',
    'Crown of leaves',
    (a) => on(a, 'depot', 0) >= 2,
  ),
  objective('The red caldera', 'Build a refuge beside a works.', 'Fountain of cinders', (a) =>
    nearby(a, 'refuge', 'mill'),
  ),
  objective(
    'The drowned fields',
    'Settle two colonies at springs.',
    'Pearl terraces',
    (a) => on(a, 'outpost', 2) >= 2,
  ),
  objective(
    'The broken span',
    'Build a depot and survey 12 islands beyond the gate.',
    'Clock bridge',
    (a, b) => !!on(a, 'depot') && b.surveyed.length >= 13,
  ),
  objective('Starfall winds', 'Build works on two ridges.', 'Kite harbor', (a) => on(a, 'mill', 1) >= 2),
  objective('The court of echoes', 'Build an academy beside a refuge.', 'Choir of trees', (a) =>
    nearby(a, 'archive', 'refuge'),
  ),
  objective(
    'The ice that sleeps',
    'Build two refuges and settle one new colony.',
    'Glass orchard',
    (a) => on(a, 'refuge') >= 2 && !!on(a, 'outpost'),
  ),
  objective(
    'The forgotten names',
    'Build academies on two different terrains.',
    'Library of dreams',
    (a) => new Set(a.filter((b) => b.kind === 'archive').map((b) => b.terrain)).size >= 2,
  ),
  objective(
    'The dark descent',
    'Settle a ridge and a grove.',
    'Lantern city',
    (a) => !!on(a, 'outpost', 1) && !!on(a, 'outpost', 0),
  ),
  objective(
    'The tax of hours',
    'Build works beside a depot and export 100 goods.',
    'The silver dial',
    (a, b, r) => nearby(a, 'mill', 'depot') && r.delivered >= 100,
  ),
  objective(
    'Promise to the court',
    'Build an academy at a spring and an adjacent pair of colonies.',
    'Garden of vows',
    (a) => !!on(a, 'archive', 2) && nearby(a, 'outpost', 'outpost'),
  ),
  objective(
    'A sea without charts',
    'Survey every island and return strain to zero.',
    'First observatory',
    (a, b) => b.surveyed.length === 19 && b.strain === 0,
  ),
]
export function worldChart(seed: number, index: number, type: number): Frontier {
  const random = rng(seed + Math.imul(67979, index + 1) + Math.imul(46961, type + 3))
  const hand = Array.from({ length: 17 }, (_, i) => i % 3)
  for (let i = hand.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[hand[i], hand[j]] = [hand[j], hand[i]]
  }
  const shore = chart.flatMap((_, i) => (i !== center && !border[center].includes(i) ? [i] : []))
  const ruins = shore[Math.floor(random() * shore.length)]
  const tiles = chart.map((_, i) => (i === center ? 4 : i === ruins ? 3 : hand.pop()!))
  return { tiles, claimed: {}, surveyed: [center], crew: null, strain: 0 }
}
export function effects(r: Crossing) {
  const b = r.frontier
  if (!b) return { works: 0, depots: 0, archive: 0, restored: false, rate: 0, qualifies: false }
  const a: Site[] = Object.entries(b.claimed).map(([hex, kind]) => ({
    hex: +hex,
    kind,
    terrain: b.tiles[+hex],
  }))
  const restored = !!on(a, 'monument')
  const works = on(a, 'mill') * 8 + on(a, 'mill', 1) * 8
  const depots = on(a, 'depot') + on(a, 'depot', 0) * 2
  const archive = on(a, 'archive') * 5 + on(a, 'archive', 2) * 7
  const relief = on(a, 'refuge') * 5 + on(a, 'refuge', 2) * 3 + 4 * Number(restored)
  const rate = 3 * on(a, 'outpost') + 2 * on(a, 'mill') + on(a, 'archive') + on(a, 'depot') - relief
  return { works, depots, archive, restored, rate, qualifies: frontiers[r.type].qualifies(a, b, r) }
}
export const frontCost = (level: number) => ({ gold: level * 100, wood: level * 80, food: level * 60 })
export function surveyCost(hex: number): Goods {
  return border[center].includes(hex) ? { food: 8, wood: 8 } : { food: 14, wood: 14 }
}
export const reach = (map: Frontier, hex: number) => border[hex]?.some((i) => map.surveyed.includes(i))
export function validPlans(r: Crossing, map: Frontier, hex: number) {
  if (!map.surveyed.includes(hex) || hex === center || map.claimed[hex]) return []
  return buildings
    .filter((b) => (map.tiles[hex] === 3 ? b.kind === 'monument' : b.kind !== 'monument'))
    .map((b) => (b.kind === 'outpost' ? { ...b, cost: frontCost(r.level) } : b))
}
export function frontierOrder(s: Game, realms: Crossing[], data: unknown) {
  if (!data || typeof data !== 'object') return 'Select a gate'
  const { realm, hex, action } = data as { realm: number; hex: number; action: string }
  if (!Number.isInteger(realm) || !realms[realm] || !Number.isInteger(hex) || !chart[hex] || hex === center)
    return 'Select an island'
  const r = realms[realm],
    b = r.frontier ?? worldChart(s.seed, realm, r.type)
  if (action === 'explore') {
    if (b.crew) return 'Only one crew can travel in this realm'
    if (!reach(b, hex) || b.surveyed.includes(hex)) return 'Survey an adjacent island first'
    if (!spend(s, surveyCost(hex))) return 'Gather timber and food'
    b.crew = { hex, due: s.sec + 12 }
    r.frontier = b
    return 'Survey due in 12 seconds'
  }
  if (action === 'clear') {
    const old = b.claimed[hex]
    if (!old || old === 'monument') return 'Cannot clear this landmark'
    delete b.claimed[hex]
    if (old === 'outpost') r.level--
    return 'Island cleared'
  }
  const plan = validPlans(r, b, hex).find((p) => p.kind === action)
  if (!plan) return 'Choose an empty, surveyed island'
  if (plan.kind === 'monument' && !effects(r).qualifies) return 'Finish the realm challenge first'
  if (!spend(s, plan.cost)) return 'Gather the listed supplies'
  b.claimed[hex] = plan.kind
  r.frontier = b
  if (plan.kind === 'outpost') r.level++
  if (plan.kind === 'monument') {
    note(s, frontiers[r.type].landmark + ' restored · +50% exports')
    return 'The ancient monument awakens'
  }
  return plan.title + ' built'
}
export function completeSurvey(s: Game, r: Crossing, i: number) {
  const b = r.frontier
  if (!b || !b.crew || b.crew.due > s.sec) return
  const hex = b.crew.hex
  b.surveyed.push(hex)
  b.crew = null
  note(s, 'Gate ' + (i + 1) + ' · ' + terrainNames[b.tiles[hex]] + ' surveyed on island ' + (hex + 1))
}
export function exportsAndStrain(s: Game, r: Crossing, i: number, success: boolean) {
  const b = r.frontier
  if (!b) return
  const wasHigh = b.strain >= 70
  b.strain = Math.min(100, Math.max(0, b.strain + (success ? effects(r).rate : -6)))
  if (b.strain >= 70 && !wasHigh)
    note(s, 'Gate ' + (i + 1) + ' · high strain halves exports. Build refuges or pause convoys.')
}
