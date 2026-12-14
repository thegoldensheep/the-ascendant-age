import { processFor, requirement } from './industryProcesses'
import { validProgram, triggered, type Program } from './industryRules'
import { count, own, spend, note } from './shared'
import type { Game, Tile } from './shared'
import { magicBonus } from './magic'
import { byName, available, stockText } from './industryCatalog'
import type { Stock } from './industryCatalog'

export const width = 32
export const directions = ['North', 'East', 'South', 'West']
export const cityKey = (t: Tile) => t.x + ',' + t.y
const valid = (pos: number) => Number.isInteger(pos) && pos >= 0 && pos < width * width
export const at = (x: number, y: number) => (x < 0 || x >= width || y < 0 || y >= width ? -1 : x + y * width)
export const xy = (pos: number) => [pos % width, Math.floor(pos / width)]
export const posLabel = (pos: number) =>
  xy(pos)
    .map((n) => n + 1)
    .join(', ')
export function neighbor(pos: number, d: number, range = 1) {
  const [x, y] = xy(pos)
  return at(x + [0, 1, 0, -1][d] * range, y + [-1, 0, 1, 0][d] * range)
}
function spec(name: string, cost: Stock, help: string, tech = 'Founding', watts = 0) {
  return { name, cost, help, tech, watts }
}
export const devices = {
  gather: spec(
    'Extractor',
    { wood: 4, stone: 3 },
    'Harvest one raw item every 6s. Point at a belt, mill or depot.',
  ),
  mill: spec(
    'Mill',
    { wood: 6, stone: 4, gold: 2 },
    'Accept ingredients from adjacent outputs. Aim the arrow at a receiver.',
  ),
  belt: spec('Belt', { wood: 1 }, 'One item per step. Accepts from any side. Tap two cells to draw a line.'),
  depot: spec(
    'Depot',
    { wood: 3, stone: 2 },
    'Send everything received to the shared warehouse. Exchange goods in Stock.',
  ),
  wind: spec(
    'Windmill',
    { wood: 8, stone: 4 },
    'Passive power for this floor. No connections needed.',
    'Founding',
    5,
  ),
  splitter: spec(
    'Splitter',
    { wood: 2, iron: 1 },
    'Alternate between the arrow and the two sides. Skip blocked exits.',
    'Conveyor Craft',
  ),
  tunnel: spec(
    'Tunnel',
    { stone: 3, wood: 1 },
    'Bridge two occupied cells. Delivers to the third cell ahead.',
    'Conveyor Craft',
  ),
  filter: spec(
    'Sorter',
    { wood: 3, iron: 1 },
    'Selected item goes straight. All others turn right.',
    'Mechanical Transfer',
  ),
  wheel: spec(
    'Waterwheel',
    { wood: 10, stone: 8, iron: 2 },
    'Continuous mechanical power for this floor.',
    'Waterpower',
    12,
  ),
  hopper: spec(
    'Hopper',
    { wood: 4, iron: 2 },
    'Withdraw one selected item from shared stock whenever the output is free.',
    'Warehousing',
  ),
  steam: spec(
    'Steam plant',
    { iron: 5, stone: 12 },
    'Consumes 1 empire wood per minute of operation.',
    'Steam Engineering',
    28,
  ),
  pipe: spec('Pipe', { stone: 1 }, 'Carry liquids, gases and plasma. Four spaces per cell.', 'Fluid Systems'),
  freight: spec(
    'Freight yard',
    { wood: 8, iron: 5 },
    'Ship up to 8 items to a terminal on the same line, including across cities.',
    'Rail Transport',
  ),
  terminal: spec(
    'Terminal',
    { wood: 6, iron: 3 },
    'Unload a train on its line. Holds up to 16 items.',
    'Rail Transport',
  ),
  electric: spec(
    'Solar array',
    { gold: 14, iron: 12 },
    'Electric power doubles in Skytide.',
    'Electrical Engineering',
    36,
  ),
  exchange: spec(
    'Exchange',
    { iron: 5, gold: 10 },
    'Automatically trade arrivals for the resource shown in Recipes.',
    'Robotics',
  ),
  stellar: spec(
    'Star engine',
    { iron: 40, gold: 60 },
    'High density power for a large city grid.',
    'Stellar Energy',
    160,
  ),
}
export type Kind = keyof typeof devices
export const kinds = Object.keys(devices) as Kind[]
export type Config = {
  kind: Kind
  d: number
  item: string
  line: number
  watch: string
  limit: number
  method?: string
  program?: Program | null
}
export type Cell = Config & {
  id: number
  paid: boolean
  paused: boolean
  work: number
  stores: Stock
  cargo: string[]
  status: string
  made: number
  moved: number
  cursor: number
  fuel: number
  signal?: boolean
}
export type Floor = Record<number, Cell>
export type Part = { x: number; y: number; config: Config }
export type Plan = { name: string; parts: Part[] }
type Shipment = { item: string[]; city: string; pos: number; id: number; due: number; line: number }
type Build = { city: string; ids: [number, number][] }
export type IndustryState = {
  produced: number
  crafted: number
  sold: number
  stock: Stock
  history: Stock
  city: Record<string, Floor>
  next: number
  plans: Plan[]
  transit: Shipment[]
  hand: { item: string; remaining: number }[]
  undo: Build[]
  auto: Stock
  recent: number[]
}
export const blankConfig = (kind: Kind, item = '', d = 1): Config => ({
  kind,
  d,
  item,
  line: 1,
  watch: '',
  limit: 100,
})
const create = (i: IndustryState, cfg: Config, paid = true): Cell => ({
  ...cfg,
  id: i.next++,
  paid,
  paused: false,
  work: 0,
  stores: {},
  cargo: [],
  made: 0,
  moved: 0,
  status: 'Ready',
  cursor: 0,
  fuel: 0,
})
function add(stock: Stock, key: string, n = 1) {
  stock[key] = (stock[key] || 0) + n
}
function give(stock: Stock, b: Stock) {
  for (const [k, n] of Object.entries(b)) add(stock, k, n)
}
function take(stock: Stock, cost: Stock) {
  for (const [k, n] of Object.entries(cost)) if ((stock[k] || 0) < n) return false
  for (const [k, n] of Object.entries(cost)) add(stock, k, -n)
  return true
}
export function canBuild(s: Game, c: Config) {
  if (!kinds.includes(c.kind) || !Number.isInteger(c.d) || c.d < 0 || c.d > 3) return false
  if (!available(s.tech, devices[c.kind].tech)) return false
  if (!Number.isInteger(c.line) || c.line < 1 || c.line > 9) return false
  if (
    c.watch &&
    (!s.tech.includes('Programmable Control') ||
      !Object.hasOwn(byName, c.watch) ||
      !Number.isInteger(c.limit) ||
      c.limit < 1 ||
      c.limit > 9999)
  )
    return false
  if (c.program && !validProgram(s, c.kind, c.program)) return false
  if (c.method && c.kind !== 'mill') return false
  if (!['gather', 'mill', 'filter', 'hopper'].includes(c.kind)) return true
  if (!Object.hasOwn(byName, c.item)) return false
  const r = byName[c.item]
  if (c.method) {
    const p = processFor(c)
    if (c.method !== p.id || requirement(s.tech, p)) return false
  }
  return available(s.tech, r.tech) && (c.kind !== 'gather' || r.raw) && (c.kind !== 'mill' || !r.raw)
}
function starter(name: string, raw: string, product: string): Plan {
  return {
    name,
    parts: [
      blankConfig('gather', raw),
      blankConfig('belt'),
      blankConfig('mill', product),
      blankConfig('belt'),
      blankConfig('depot'),
    ].map((config, x) => ({ x, y: 0, config })),
  }
}
export const defaultPlans: Plan[] = [
  starter('Plank yard', 'Logs', 'Planks'),
  starter('Stone yard', 'Rubble', 'Cut Stone'),
  starter('Weavers', 'Flax', 'Linen'),
  starter('Bakery', 'Wild Grain', 'Bread'),
  starter('Kiln', 'Clay', 'Brick'),
  starter('Ironworks', 'Iron Ore', 'Iron Ingot'),
  {
    name: 'Shrine offerings',
    parts: [
      ...[
        blankConfig('gather', 'Flax'),
        blankConfig('mill', 'Linen'),
        blankConfig('mill', 'Offering'),
        blankConfig('depot'),
      ].map((config, x) => ({ x, y: 0, config })),
      { x: 2, y: 1, config: blankConfig('mill', 'Bread', 0) },
      { x: 2, y: 2, config: blankConfig('gather', 'Wild Grain', 0) },
    ],
  },
]
export function industryInit(): IndustryState {
  const f: Floor = {}
  const i: IndustryState = {
    produced: 0,
    crafted: 0,
    sold: 0,
    history: {},
    stock: { Logs: 3, Clay: 2, Flax: 2, Planks: 2 },
    city: { '24,16': f },
    next: 1,
    plans: [],
    transit: [],
    hand: [],
    undo: [],
    auto: {},
    recent: [],
  }
  for (const p of defaultPlans[0].parts) f[at(13 + p.x, 15 + p.y)] = create(i, p.config, false)
  return i
}
export function speed(s: Game) {
  return 1 + Math.min(0.8, 0.08 * count(s, 'workshop')) + magicBonus(s, 'industry')
}
const activeAction = (c: Cell) => c.signal && c.program?.action
export const outputDir = (c: Cell) =>
  (c.d + (activeAction(c) === 'right' ? 1 : activeAction(c) === 'left' ? 3 : 0)) % 4
export const draw = (c: Cell) =>
  c.kind === 'mill' || c.kind === 'gather' ? processFor(c).draw * (activeAction(c) === 'boost' ? 2 : 1) : 0
const gated = (c: Cell) => activeAction(c) === 'stop' || (c.program?.action === 'run' && !c.signal)
const intakeClosed = (i: IndustryState, c: Cell) =>
  c.paused || !!(c.watch && (i.stock[c.watch] || 0) >= c.limit)
export const halted = (i: IndustryState, c: Cell) => intakeClosed(i, c) || gated(c)
export function power(s: Game, f: Floor) {
  const i: IndustryState = s.industry
  let supply = 10,
    load = 0
  for (const c of Object.values(f)) {
    if (halted(i, c)) continue
    load += draw(c)
    if (c.kind !== 'steam' || c.fuel > 0)
      supply += devices[c.kind].watts * (c.kind === 'electric' && s.sky ? 2 : 1)
  }
  return { supply, load, ratio: load ? Math.min(1, supply / load) : 1 }
}
function sell(s: Game, name: string, n: number) {
  const r = byName[name]
  add(s.res, r.buyer, (r.value * n) / r.lot)
  s.industry.sold += n
}
function reclaim(i: IndustryState, f: Floor, pos: number, s: Game) {
  const c = f[pos]
  for (const item of c.cargo) add(i.stock, item)
  give(i.stock, c.stores)
  if (c.work > 0 && c.item) give(i.stock, processFor(c).cost)
  if (c.paid) give(s.res, devices[c.kind].cost)
  delete f[pos]
}
function operate(s: Game, c: Cell, rate: number) {
  const i: IndustryState = s.industry
  c.status = 'Waiting for input'
  if (c.kind === 'mill' || c.kind === 'gather') {
    const r = processFor(c)
    if (c.cargo.length + r.batch > 3) {
      c.status = 'Output full'
      return
    }
    if (!c.work && !take(c.stores, r.cost)) {
      c.status =
        'Needs ' +
        Object.keys(r.cost)
          .filter((k) => r.cost[k] > (c.stores[k] || 0))
          .join(', ')
      return
    }
    c.status = 'Working'
    c.work += rate * (activeAction(c) === 'boost' ? 1.5 : 1)
    if (c.work >= r.seconds) {
      c.work = 0
      for (let j = 0; j < r.batch; j++) c.cargo.push(r.name)
      c.made += r.batch
      if (!r.raw) i.produced += r.batch
      add(i.history, r.name, r.batch)
    }
  } else if (c.kind === 'hopper') {
    if (!c.cargo.length && take(i.stock, { [c.item]: 1 })) c.cargo.push(c.item)
    c.status = c.cargo.length ? 'Feeding' : 'Needs ' + c.item + ' in stock'
  } else if (c.kind === 'depot' || c.kind === 'exchange') {
    for (const name of c.cargo) {
      if (c.kind === 'depot' && activeAction(c) !== 'trade') add(i.stock, name)
      else {
        add(c.stores, name)
        const lot = byName[name].lot
        if (c.stores[name] >= lot) {
          add(c.stores, name, -lot)
          sell(s, name, lot)
        }
      }
      c.moved++
    }
    c.cargo = []
  } else if (devices[c.kind].watts) {
    c.status = c.kind === 'steam' && !c.fuel ? 'Needs wood' : 'Generating'
  }
}
function receive(c: Cell, k: string) {
  if (c.kind === 'mill') {
    if (!processFor(c).cost[k] || (c.stores[k] || 0) >= 6) return false
    add(c.stores, k)
  } else {
    if (devices[c.kind].watts || ['gather', 'hopper', 'terminal'].includes(c.kind)) return false
    if (c.kind === 'pipe' && !byName[k].fluid) return false
    const space =
      c.kind === 'freight' ? 8 : c.kind === 'pipe' ? 4 : ['exchange', 'depot'].includes(c.kind) ? 8 : 1
    if (c.cargo.length >= space) return false
    c.cargo.push(k)
  }
  return true
}
function transfer(i: IndustryState, f: Floor, pos: number, c: Cell) {
  const item = c.cargo[0]
  const split = c.kind === 'splitter'
  const paths = split
    ? [c.d, (c.d + 1) % 4, (c.d + 3) % 4]
    : [(outputDir(c) + +(c.kind === 'filter' && item !== c.item)) % 4]
  let reason = 'No receiver'
  for (let n = 0; n < paths.length; n++) {
    const ix = (c.cursor + n) % paths.length
    const dest = f[neighbor(pos, paths[ix], c.kind === 'tunnel' ? 3 : 1)]
    if (!dest) continue
    if (intakeClosed(i, dest) || !receive(dest, item)) {
      reason = 'Blocked · ' + item
      continue
    }
    c.cargo.shift()
    c.cursor = (ix + 1) % paths.length
    c.moved++
    if (!draw(c)) c.status = 'Moving'
    return
  }
  c.status = reason
}
type Stop = { city: string; pos: number; c: Cell }
function ship(s: Game, from: Stop, stops: Stop[], immediate = false) {
  const i: IndustryState = s.industry,
    c = from.c
  const destinations = stops.filter((d) => d.c.line === c.line)
  if (!destinations.length) {
    c.status = 'No terminal on line ' + c.line
    return
  }
  if (!immediate && activeAction(c) !== 'urgent' && c.cargo.length < 8 && s.sec % 12 !== 0) {
    c.status = 'Loading'
    return
  }
  for (let n = 0; n < destinations.length; n++) {
    const ix = (c.cursor + n) % destinations.length
    const d = destinations[ix]
    const space =
      16 - d.c.cargo.length - i.transit.reduce((sum, t) => sum + (t.id === d.c.id ? t.item.length : 0), 0)
    if (space <= 0) continue
    const [x, y] = xy(from.pos),
      [dx, dy] = xy(d.pos)
    const duration = from.city === d.city ? 2 + Math.ceil((Math.abs(dx - x) + Math.abs(dy - y)) / 4) : 12
    const item = c.cargo.splice(0, space)
    i.transit.push({ city: d.city, pos: d.pos, id: d.c.id, line: c.line, due: s.sec + duration, item })
    c.cursor = (ix + 1) % destinations.length
    c.moved += item.length
    c.status = 'Departed'
    return
  }
  c.status = 'Terminals full'
}

export function industryTick(s: Game) {
  const i: IndustryState = s.industry
  const previous = i.produced
  const owned = own(s).map(cityKey)
  const speedFactor = speed(s)
  const first = i.hand[0]
  if (first && --first.remaining <= 0) {
    add(i.stock, first.item)
    i.crafted++
    i.hand.shift()
  }
  i.transit = i.transit.filter((t) => {
    if (t.due > s.sec) return true
    const dest = i.city[t.city]?.[t.pos]
    if (owned.includes(t.city) && dest?.id === t.id) dest.cargo.push(...t.item)
    else for (const item of t.item) add(i.stock, item)
    return false
  })
  // Sample every custom rule before any city runs. No city can feed back within this step.
  for (const k of owned) {
    const floor = i.city[k]
    if (floor) for (const c of Object.values(floor)) if (c.program) c.signal = triggered(s, c, c.program)
  }
  const stops: Stop[] = [],
    yards: Stop[] = []
  for (const key of owned) {
    const f = i.city[key]
    if (!f) continue
    const positions = Object.keys(f).map(Number)
    for (const pos of positions) {
      const c = f[pos]
      if (c.kind === 'steam' && !halted(i, c)) {
        if (c.fuel > 0) c.fuel--
        if (!c.fuel && spend(s, { wood: 1 })) c.fuel = 60
      }
    }
    const rate = speedFactor * power(s, f).ratio
    // Freeze eligibility before transfers to prevent multiple free hops during one second.
    const ready: number[] = []
    for (const pos of positions) {
      const c = f[pos]
      if (c.kind === 'terminal' && !intakeClosed(i, c)) stops.push({ city: key, c, pos })
      if (halted(i, c)) {
        c.status = c.paused ? 'Paused' : gated(c) ? 'Rule hold' : 'Stock limit'
        continue
      }
      operate(s, c, rate)
      if (c.cargo.length) {
        if (c.kind === 'freight') yards.push({ city: key, c, pos })
        else ready.push(pos)
      }
    }
    for (let n = 0; n < ready.length; n++) {
      const pos = ready[(s.sec + n) % ready.length]
      transfer(i, f, pos, f[pos])
    }
  }
  for (const yard of yards) ship(s, yard, stops)
  for (const [name, keep] of Object.entries(i.auto)) {
    const lot = byName[name].lot
    const extra = Math.floor(((i.stock[name] || 0) - keep) / lot) * lot
    if (extra > 0) {
      add(i.stock, name, -extra)
      sell(s, name, extra)
    }
  }
  i.recent.push(i.produced - previous)
  if (i.recent.length > 60) i.recent.shift()
  if (previous < 3000 && i.produced >= 3000) note(s, 'Industry · 3,000 goods manufactured')
}

export function buildCost(parts: Part[]) {
  const cost: Stock = {}
  for (const p of parts) give(cost, devices[p.config.kind].cost)
  return cost
}
export function rotate(parts: Part[], turns: number) {
  let out = parts
  for (let j = 0; j < turns % 4; j++) {
    const bottom = Math.max(...out.map((p) => p.y))
    out = out.map(({ x, y, config }) => ({
      x: bottom - y,
      y: x,
      config: { ...config, d: (config.d + 1) % 4 },
    }))
  }
  return out
}
export function path(a: number, b: number, kind: 'belt' | 'pipe', d: number): Part[] {
  if (!valid(a) || !valid(b)) return []
  const [x, y] = xy(a),
    [u, v] = xy(b)
  const parts: Part[] = []
  let cx = x,
    cy = y
  while (cx !== u || cy !== v) {
    const horizontal = cy === v || (d % 2 === 1 && cx !== u)
    const dir = horizontal ? (cx < u ? 1 : 3) : cy < v ? 2 : 0
    parts.push({ x: cx - x, y: cy - y, config: blankConfig(kind, '', dir) })
    if (horizontal) cx += cx < u ? 1 : -1
    else cy += cy < v ? 1 : -1
  }
  return parts.concat({ x: cx - x, y: cy - y, config: blankConfig(kind, '', d) })
}
export function positionsFor(anchor: number, parts: Part[]) {
  const [x, y] = xy(anchor)
  return parts.map((p) => at(x + p.x, y + p.y))
}
function clean(c: Config): Config {
  return {
    kind: c.kind,
    item: c.item,
    d: c.d,
    line: c.line,
    watch: c.watch,
    limit: c.limit,
    ...(c.method !== undefined ? { method: c.method } : {}),
    ...(c.program !== undefined ? { program: c.program } : {}),
  }
}
export function industryCommand(s: Game, a: string, p: any = {}): string {
  const i: IndustryState = s.industry
  const { city, key, pos } = p
  if (['sell', 'craft', 'auto'].includes(a)) {
    if (!Object.hasOwn(byName, key)) return 'Unknown item'
    const r = byName[key]
    if (a === 'sell') {
      const n = Math.min(Math.floor((i.stock[key] || 0) / r.lot), p.all ? Infinity : 1) * r.lot
      if (n < 1) return 'Need ' + r.lot + ' ' + r.name
      add(i.stock, key, -n)
      sell(s, key, n)
      return '+' + (n * r.value) / r.lot + ' ' + r.buyer
    }
    if (a === 'auto') {
      if (!s.tech.includes('Robotics') || !Number.isInteger(p.limit) || p.limit < -1 || p.limit > 9999)
        return 'Research Robotics first'
      if (p.limit === -1) delete i.auto[key]
      else i.auto[key] = p.limit
      return p.limit >= 0 ? 'Auto exchange enabled' : 'Auto exchange off'
    }
    if (!available(s.tech, r.tech)) return 'Research ' + r.tech
    if (i.hand.length >= 10) return 'Craft queue full'
    if (!take(i.stock, r.cost)) return 'Need ' + stockText(r.cost)
    i.hand.push({ item: key, remaining: r.seconds })
    return key + ' queued'
  }
  if (a === 'cancel') {
    if (!i.hand[p.index]) return 'Order finished'
    const [order] = i.hand.splice(p.index, 1)
    give(i.stock, byName[order.item].cost)
    return 'Inputs returned'
  }
  if (a === 'forget') {
    if (i.plans[p.index]) i.plans.splice(p.index, 1)
    return 'Plan removed'
  }
  if (!own(s).some((c) => cityKey(c) === city)) return 'Choose an owned city'
  const f: Floor = i.city[city] || {}
  if (a === 'undo') {
    const entry = i.undo.findLastIndex((build) => build.city === city)
    if (entry < 0) return 'No recent placements'
    const [build] = i.undo.splice(entry, 1)
    for (const [k, id] of build.ids) if (f[k]?.id === id) reclaim(i, f, k, s)
    return 'Placement reclaimed'
  }
  if (!valid(pos)) return 'Outside this floor'
  if (a === 'stamp') {
    const parts: Part[] = p.parts
    if (!parts?.length || parts.length > 1024 || !parts.every((x) => canBuild(s, x.config)))
      return 'Check the required technology'
    const places = positionsFor(pos, parts)
    if (places.some((k) => !valid(k))) return 'Plan extends beyond the floor'
    if (places.some((k) => f[k]) || new Set(places).size !== places.length)
      return 'Occupied · choose a clear area'
    const cost = buildCost(parts)
    if (!spend(s, cost)) return 'Need ' + stockText(cost)
    i.city[city] = f
    const ids: [number, number][] = []
    parts.forEach(({ config }, j) => {
      f[places[j]] = create(i, clean(config))
      ids.push([places[j], f[places[j]].id])
    })
    i.undo.push({ city, ids })
    if (i.undo.length > 40) i.undo.shift()
    return parts.length === 1 ? '' : parts.length + ' buildings placed'
  }
  if (a === 'save') {
    if (!valid(p.end) || i.plans.length >= 20) return 'Choose two corners · 20 saved plans maximum'
    const [x, y] = xy(pos),
      [u, v] = xy(p.end)
    const parts: Part[] = []
    for (let row = Math.min(y, v); row <= Math.max(y, v); row++) {
      for (let col = Math.min(x, u); col <= Math.max(x, u); col++) {
        const cell = f[at(col, row)]
        if (cell) parts.push({ x: col - Math.min(x, u), y: row - Math.min(y, v), config: clean(cell) })
      }
    }
    if (!parts.length) return 'No buildings in that selection'
    i.plans.push({
      name: String(p.name || 'Plan ' + (i.plans.length + 1))
        .trim()
        .slice(0, 24),
      parts,
    })
    return 'Layout saved to Plans'
  }
  const c = f[pos]
  if (!c) return 'Select a building'
  if (a === 'dispatch') {
    if (c.kind !== 'freight') return 'Select a freight yard'
    if (halted(i, c)) return 'Yard is on hold'
    if (!c.cargo.length) return 'No cargo'
    const stops: Stop[] = []
    for (const owner of own(s)) {
      const key = cityKey(owner)
      for (const [index, target] of Object.entries(i.city[key] || {})) {
        if (target.kind === 'terminal' && !intakeClosed(i, target))
          stops.push({ city: key, pos: +index, c: target })
      }
    }
    const old = c.moved
    ship(s, { city, pos, c }, stops, true)
    return c.moved > old ? 'Dispatched ' + (c.moved - old) + ' on line ' + c.line : c.status
  }
  if (a === 'remove') {
    reclaim(i, f, pos, s)
    return 'Salvaged all stock and paid parts'
  }
  if (a === 'rotate') c.d = (c.d + 1) % 4
  if (a === 'pause') c.paused = !c.paused
  if (a === 'configure') {
    const next = clean({ ...c, ...p.config, kind: c.kind })
    if (!canBuild(s, next)) return 'Recipe or control unavailable'
    if (next.item !== c.item || (next.method || '') !== (c.method || '')) {
      if (c.work > 0) give(i.stock, processFor(c).cost)
      give(i.stock, c.stores)
      for (const k of c.cargo) add(i.stock, k)
      c.stores = {}
      c.work = 0
      c.cargo = []
      c.made = 0
    }
    Object.assign(c, next)
    if (c.program) c.signal = triggered(s, c, c.program)
    else delete c.signal
    return 'Configuration saved'
  }
  return ''
}
