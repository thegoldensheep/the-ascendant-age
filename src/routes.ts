import { loot, inside, equal, ruins } from './geo'
import { distance, seats, spend, note, own, type Game, type Tile } from './shared'
export type Outpost = Tile & {
  left: number
  total: number
  disturbance: number
  cache: number
  policy: number
  vehicle: number
  dest: Tile
  stock: boolean
  active: boolean
  delivered: number
  trip?: { end: number; start: number; qty: number; stock: boolean }
}
export const vehicles = [
  { name: 'Caravan', load: 8, sec: 7, toll: 1, cost: {}, tech: '' },
  { name: 'Express rail', load: 32, sec: 3, toll: 2, cost: { wood: 24, iron: 12 }, tech: 'Rail Transport' },
  { name: 'Sky barge', load: 20, sec: 2, toll: 2, cost: { gold: 36, iron: 12 }, tech: 'Sky Fleets' },
  { name: 'Phase gate', load: 15, sec: 1, toll: 4, cost: { mana: 28 }, tech: 'Spatial Folding' },
] as const
export const permits = { wood: 12, stone: 8, gold: 5 }
export const methods = ['Stewardship', 'Balanced', 'Intensive']
export const outposts = (s: Game) => s.atlas.routes || []
export function field(s: Game, t: Tile) {
  const { key, value } = loot(t, s.seed)
  const product: Record<string, string> = {
    food: 'Wild Grain',
    wood: 'Logs',
    stone: 'Rubble',
    iron: 'Iron Ore',
    mana: 'Crystal',
    knowledge: 'Clay',
    gold: 'Copper Ore',
  }
  const renewable = ['food', 'wood', 'mana'].includes(key)
  return { key, stock: product[key], renewable, total: value * 100 }
}
export function siteIssue(s: Game, p: Tile) {
  if (!inside(p) || [...s.cities, ...s.sites, ...seats, ...ruins].some((t) => equal(t, p)))
    return 'This survey site is occupied'
  if (s.atlas.closed?.includes(p.x + p.y * 48)) return 'Resource concession exhausted'
  if (!s.atlas.seen.includes(p.x + p.y * 48)) return 'Survey this hex first'
  if (outposts(s).length >= s.age * 2 + own(s).length)
    return 'Expand a settlement or enter the next age for more crews'
  return ''
}
export const travel = (s: Game, t: Outpost) => {
  const d = distance(t.dest, t),
    v = vehicles[t.vehicle]
  const speed = (t.vehicle === 3 && s.sky ? 0.5 : 1) * (s.tech.includes('Trade Treaties') ? 0.9 : 1)
  return 5 + Math.ceil(d * v.sec * speed)
}
export const resourceRate = (s: Game, t: Outpost) =>
  [4, 8, 16][t.policy] + (s.tech.includes('Mining') ? 2 : 0)
export const needs = (s: Game, t: Outpost) => {
  const v = vehicles[t.vehicle]
  return { [t.vehicle === 3 ? 'mana' : 'gold']: v.toll }
}
export function stalled(s: Game, r: Outpost) {
  if (r.trip) return ''
  if (!r.active) return 'Paused'
  if (r.disturbance >= 90) return 'Reclaiming land'
  if (!r.left && !r.cache) return 'Depleted'
  if (!r.cache || (r.cache < vehicles[r.vehicle].load && r.left)) return 'Gathering cargo'
  if (Object.entries(needs(s, r)).some(([k, v]) => s.res[k] < v)) return 'Waiting for fare'
  return 'Loading'
}
export function routesTick(s: Game) {
  for (const r of outposts(s)) {
    const f = field(s, r)
    if (r.trip && s.sec >= r.trip.end) {
      const bag = r.trip.stock ? s.industry.stock : s.res,
        id = r.trip.stock ? f.stock : f.key
      bag[id] = (bag[id] || 0) + r.trip.qty
      r.delivered += r.trip.qty
      if (r.delivered === r.trip.qty)
        note(s, 'Route ' + r.x + ', ' + r.y + ' · First delivery of ' + r.trip.qty + ' ' + id)
      delete r.trip
    }
    if (s.sec % 15 === 0) {
      const spare = r.active && r.disturbance < 90
      const qty = spare ? Math.min(Math.round(resourceRate(s, r) / 4), r.left, 64 - r.cache) : 0
      r.cache += qty
      r.left -= qty
      if (f.renewable) r.left = Math.min(r.total, r.left + 1)
      const before = r.disturbance
      r.disturbance = Math.max(
        0,
        Math.min(
          100,
          r.disturbance +
            (qty ? [-1, 0.5, 3][r.policy] : -2) -
            (s.tech.includes('Industrial Recycling') ? 1 : 0),
        ),
      )
      if (before < 90 && r.disturbance >= 90) {
        r.active = false
        note(s, 'Exhausted soil · Route ' + r.x + ', ' + r.y + ' paused. Restore it in Outposts.')
      }
    }
    if (
      !r.trip &&
      r.active &&
      r.cache &&
      (r.cache >= vehicles[r.vehicle].load || !r.left) &&
      spend(s, needs(s, r))
    ) {
      const qty = Math.min(r.cache, vehicles[r.vehicle].load)
      r.cache -= qty
      r.trip = { start: s.sec, end: s.sec + travel(s, r), qty, stock: r.stock }
    }
  }
}
export function routesCommand(s: Game, a: string, p: Tile & { value?: number }): string {
  const all = (s.atlas.routes ??= [])
  const r = all.find((t) => equal(p, t))
  if (!r) {
    if (a !== 'start') return 'No outpost'
    const why = siteIssue(s, p)
    if (why) return why
    if (!spend(s, permits)) return 'Insufficient supplies'
    const { x, y } = own(s).reduce((a, b) => (distance(a, p) <= distance(b, p) ? a : b))
    const { total } = field(s, p)
    all.push({
      x: p.x,
      y: p.y,
      dest: { x, y },
      total,
      left: total,
      vehicle: 0,
      cache: 0,
      disturbance: 0,
      policy: 1,
      stock: false,
      active: true,
      delivered: 0,
    })
    return 'Outpost commissioned'
  }
  const n = p.value ?? -1
  switch (a) {
    case 'mode':
      if (methods[n]) r.policy = n
      break
    case 'vehicle': {
      const v = vehicles[n]
      if (!v || n === r.vehicle || r.trip) return 'Wait for delivery'
      if (v.tech && !s.tech.includes(v.tech)) return 'Research ' + v.tech + ' first'
      if (!spend(s, v.cost)) return 'More materials needed'
      r.vehicle = n
      return v.name + ' commissioned'
    }
    case 'destination': {
      const c = own(s)[n]
      if (r.trip || !c) return 'Wait for delivery'
      r.dest = { x: c.x, y: c.y }
      break
    }
    case 'goods':
      r.stock = !r.stock
      break
    case 'pause':
      if (r.disturbance >= 90) return 'Restore the site before resuming'
      r.active = !r.active
      break
    case 'restore':
      if (!r.disturbance) return 'No restoration needed'
      if (!spend(s, { water: 12, food: 5 })) return 'Need 12 water and 5 food'
      r.disturbance = Math.max(0, r.disturbance - 50)
      return 'Land restored'
    case 'abandon':
      if (r.trip) return 'Wait for delivery'
      // Close permanently. No new deposit can be generated in the cleared hex.
      ;(s.atlas.closed ??= []).push(r.x + 48 * r.y)
      all.splice(all.indexOf(r), 1)
      return 'Crew recalled'
  }
  return ''
}
