import type { Game } from './shared'
import { byName } from './industryCatalog'
export const signals = {
  stock: 'Warehouse',
  treasury: 'Treasury',
  timer: 'Repeating timer',
  sky: 'Tide',
  elapsed: 'Elapsed minutes',
  age: 'Age',
  profession: 'Factory output / min',
  magic: 'Arcana',
  seats: 'Held seats',
  cargo: 'Building cargo',
  input: 'Input bin',
  line: 'Items in transit',
} as const
export const outputs = {
  run: 'Run only while true',
  stop: 'Pause while true',
  right: 'Divert right',
  left: 'Divert left',
  urgent: 'Dispatch without waiting',
  trade: 'Trade arrivals',
  boost: 'Overdrive · 2× demand',
} as const
export const options = {
  treasury: ['food', 'water', 'wood', 'stone', 'gold', 'iron', 'mana', 'devotion', 'culture', 'knowledge'],
  magic: ['essence', 'instability', 'congregations', 'rupture', 'completed'],
  line: ['1', '2', '3', '4', '5', '6', '7', '8', '9'],
}
export const comparisons = ['<', '≤', '=', '≥', '>'] as const
export type Test = {
  source: keyof typeof signals
  key: string
  op: (typeof comparisons)[number]
  threshold: number
  period: number
}
export type Program = { conditions: Test[]; mode: 'all' | 'any'; action: keyof typeof outputs }
export const makeTest = (source: Test['source'] = 'stock', item = 'Planks'): Test => {
  const op = source === 'sky' ? '=' : source === 'stock' || source === 'timer' ? '<' : '≥'
  return {
    source,
    key:
      source === 'stock' || source === 'input'
        ? item
        : source === 'treasury'
          ? 'wood'
          : source === 'magic'
            ? 'essence'
            : source === 'line'
              ? '1'
              : '',
    op,
    threshold:
      source === 'sky'
        ? 1
        : source === 'timer'
          ? 30
          : source === 'age'
            ? 4
            : source === 'cargo'
              ? 1
              : source === 'seats'
                ? 1
                : 25,
    period: 60,
  }
}
export function actionsFor(kind: string, tech: string[]) {
  const actions: (keyof typeof outputs)[] = ['run', 'stop']
  if (['belt', 'tunnel', 'pipe', 'hopper', 'terminal', 'mill', 'gather'].includes(kind))
    actions.push('right', 'left')
  if (['mill', 'gather'].includes(kind)) actions.push('boost')
  if (kind === 'freight') actions.push('urgent')
  if (kind === 'depot' && tech.includes('Robotics')) actions.push('trade')
  return actions
}
export function validProgram(s: Game, kind: string, p: Program) {
  if (
    !s.tech.includes('Programmable Control') ||
    !actionsFor(kind, s.tech).includes(p.action) ||
    !['all', 'any'].includes(p.mode)
  )
    return false
  return (
    Array.isArray(p.conditions) &&
    p.conditions.length >= 1 &&
    p.conditions.length <= 4 &&
    p.conditions.every((t) => {
      if (
        !t ||
        !Object.hasOwn(signals, t.source) ||
        !comparisons.includes(t.op) ||
        !Number.isInteger(t.threshold) ||
        t.threshold < 0 ||
        t.threshold > 999999
      )
        return false
      if (t.source === 'stock' || t.source === 'input') return Object.hasOwn(byName, t.key)
      if (t.source === 'timer')
        return Number.isInteger(t.period) && t.period >= 2 && t.period <= 3600 && t.threshold < t.period
      if (t.source === 'sky') return t.op === '=' && t.threshold <= 1
      if (t.source === 'treasury' || t.source === 'magic' || t.source === 'line')
        return options[t.source].includes(t.key)
      return true
    })
  )
}
type Meter = { cargo: string[]; stores: Record<string, number> }
export function measure(s: Game, c: Meter, t: Test): number {
  switch (t.source) {
    case 'stock':
      return s.industry.stock[t.key] || 0
    case 'treasury':
      return Math.floor(s.res[t.key] || 0)
    case 'timer':
      return s.sec % t.period
    case 'sky':
      return Number(s.sky)
    case 'elapsed':
      return Math.floor(s.sec / 60)
    case 'age':
      return s.age
    case 'profession':
      return s.industry.recent.reduce((a: number, b: number) => a + b, 0)
    case 'magic':
      return t.key === 'rupture'
        ? Math.max(0, (s.magic?.rupture || 0) - s.sec)
        : Math.floor(s.magic?.[t.key] || 0)
    case 'seats':
      return s.army?.seats || 0
    case 'cargo':
      return c.cargo.length
    case 'input':
      return c.stores[t.key] || 0
    case 'line':
      return s.industry.transit.reduce(
        (v: number, z: { item: string[]; line: number }) => v + (z.line === +t.key ? z.item.length : 0),
        0,
      )
  }
}
export function match(value: number, t: Test) {
  switch (t.op) {
    case '<':
      return value < t.threshold
    case '≤':
      return value <= t.threshold
    case '=':
      return value === t.threshold
    case '≥':
      return value >= t.threshold
    case '>':
      return value > t.threshold
  }
}
export function triggered(s: Game, c: Meter, p: Program) {
  const condition = (t: Test) => match(measure(s, c, t), t)
  return p.mode === 'all' ? p.conditions.every(condition) : p.conditions.some(condition)
}
