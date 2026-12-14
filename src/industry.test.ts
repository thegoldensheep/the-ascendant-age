import { describe, expect, test } from 'vitest'
import { newGame } from './engine'
import { industryTechs } from './progress'
import {
  industryTick,
  industryCommand,
  at,
  blankConfig,
  defaultPlans,
  path,
  power,
  rotate,
  speed,
  devices,
} from './industry'
import type { Config, IndustryState, Part } from './industry'
import { recipes, byName, catalogueGroups, validateCatalogue } from './industryCatalog'
import type { Game } from './shared'
const city = '24,16'
function advance(s: Game, n: number) {
  for (let j = 0; j < n; j++) {
    s.sec++
    industryTick(s)
  }
}
function game() {
  const s = newGame()
  const i: IndustryState = s.industry
  const cmd = (a: string, p: Record<string, unknown> = {}) => industryCommand(s, a, { city, ...p })
  const stamp = (pos: number, parts: Part[]) => cmd('stamp', { pos, parts })
  const put = (pos: number, config: Config) => stamp(pos, [{ x: 0, y: 0, config }])
  return { s, i, f: i.city[city], cmd, stamp, put }
}
describe('City workshops', () => {
  test('228 distinct recipes, no cycles or orphaned technology groups', () => {
    validateCatalogue()
    expect(recipes.length).toBe(228)
    expect(catalogueGroups.slice(1).map(([t]) => t)).toEqual(industryTechs)
    expect(
      Object.values(devices).every((spec) => spec.tech === 'Founding' || industryTechs.includes(spec.tech)),
    ).toBe(true)
    expect(byName.Bronze.cost).toEqual({ 'Tin Ingot': 1, 'Copper Ingot': 1 })
    expect(byName.Crate.cost).toEqual({ Planks: 2 })
  })
  test('hands-free starter follows one-hop transport and only finished goods count', () => {
    const { s, i, f } = game()
    advance(s, 6)
    expect(f[at(14, 15)].cargo).toEqual(['Logs'])
    expect(f[at(15, 15)].stores).toEqual({})
    advance(s, 1)
    expect(f[at(15, 15)].stores.Logs).toBe(1)
    advance(s, 14)
    expect(i.produced).toBe(0)
    advance(s, 1)
    expect(i.produced).toBe(1)
    advance(s, 2)
    expect(i.stock.Planks).toBe(3)
    expect(i.history.Planks).toBe(1)
  })
  test('manual work reserves once, refunds cleanly, trades for the intended treasury resource', () => {
    const { s, i, cmd } = game()
    cmd('craft', { key: 'Linen' })
    expect(i.stock.Flax).toBe(1)
    advance(s, 3)
    cmd('cancel', { index: 0 })
    cmd('cancel', { index: 0 })
    expect(i.stock.Flax).toBe(2)
    cmd('craft', { key: 'Linen' })
    advance(s, byName.Linen.seconds)
    expect(i.stock.Linen).toBe(1)
    expect(i.crafted).toBe(1)
    cmd('sell', { key: 'Linen' })
    cmd('sell', { key: 'Linen' })
    expect(s.res.culture).toBe(1)
    expect(i.sold).toBe(1)
    expect(cmd('craft', { key: 'Bronze' })).toMatch(/Research/)
  })
  test('a stamped layout is atomic, can be rotated, saved, and selectively reclaimed', () => {
    const { s, i, cmd, f, stamp, put } = game()
    const before = { ...s.res }
    const parts = rotate(defaultPlans[1].parts, 1)
    expect(stamp(at(2, 30), parts)).toMatch(/beyond/)
    expect(stamp(0, defaultPlans[5].parts)).toMatch(/technology/)
    expect(s.res).toEqual(before)
    stamp(0, parts)
    expect(f[32].d).toBe(2)
    expect(stamp(32, parts)).toMatch(/Occupied/)
    advance(s, 12)
    expect(f[64].work).toBeGreaterThan(0)
    cmd('save', { pos: 128, end: 0, name: 'Vertical' })
    expect(i.plans[0].parts).toEqual(parts)
    cmd('remove', { pos: 64 })
    expect(i.stock.Rubble).toBe(1)
    cmd('undo')
    expect(s.res).toEqual(before)
    expect(i.stock.Rubble).toBe(2)
    put(64, blankConfig('wind'))
    expect(f[64].kind).toBe('wind')
    cmd('undo')
    expect(f[64]).toBeUndefined()
    expect(s.res).toEqual(before)
    expect(path(0, at(2, 2), 'belt', 1).map((p) => p.config.d)).toEqual([1, 1, 2, 2, 1])
  })
  test('blocked mill conserves mass including work in progress; unblocking resumes automatically', () => {
    const { i, f, s, cmd } = game()
    cmd('pause', { pos: at(16, 15) })
    advance(s, 180)
    expect(i.produced).toBe(3)
    let logs = 0
    for (const c of Object.values(f)) {
      logs += c.cargo.length + (c.stores.Logs || 0) + (c.kind === 'mill' && c.work ? 1 : 0)
    }
    expect(logs).toBe(i.history.Logs)
    cmd('pause', { pos: at(16, 15) })
    advance(s, 35)
    expect(i.produced).toBeGreaterThan(3)
    expect(i.stock.Planks).toBeGreaterThan(4)
  })
  test('dual-input offerings support devotion and reveal a local power deficit', () => {
    const { s, i, f, stamp, put, cmd } = game()
    stamp(0, defaultPlans[6].parts)
    expect(power(s, f)).toEqual({ supply: 10, load: 11, ratio: 10 / 11 })
    put(12, blankConfig('wind'))
    expect(power(s, f).ratio).toBe(1)
    s.sites.push({ x: 3, y: 4, kind: 'workshop', level: 2 })
    expect(speed(s)).toBeCloseTo(1.16)
    advance(s, 120)
    expect(i.stock.Offering).toBeGreaterThan(1)
    const devotion = s.res.devotion
    cmd('sell', { key: 'Offering', all: true })
    expect(s.res.devotion).toBeGreaterThan(devotion)
  })
  test('power and automatic rules respect stock bounds, even across reconfiguration', () => {
    const { s, i, f, cmd, put } = game()
    s.tech = [...industryTechs]
    put(0, blankConfig('steam'))
    put(1, blankConfig('electric'))
    const wood = s.res.wood
    advance(s, 60)
    expect(s.res.wood).toBe(wood - 1)
    expect(power(s, f).supply).toBe(74)
    s.sky = true
    expect(power(s, f).supply).toBe(110)
    const pos = at(15, 15)
    cmd('configure', { pos, config: { watch: 'Planks', limit: 2 } })
    advance(s, 5)
    expect(f[pos].status).toBe('Stock limit')
    cmd('auto', { key: 'Planks', limit: 1 })
    advance(s, 30)
    expect(i.stock.Planks).toBe(1)
    expect(i.sold).toBeGreaterThan(2)
    cmd('configure', { pos, config: { item: 'Gear' } })
    expect(f[pos].work).toBe(0)
    expect(f[pos].stores).toEqual({})
    expect(f[pos].cargo).toEqual([])
  })
  test('shipments resume identically after save, and demolished destination returns cargo only once', () => {
    const { s, i, cmd, put } = game()
    s.tech = ['Rail Transport', 'Warehousing']
    const other = '12,12'
    s.cities.push({ name: 'Remote', x: 12, y: 12, pop: 3, owner: 0 })
    put(0, blankConfig('hopper', 'Clay'))
    put(1, blankConfig('freight'))
    cmd('stamp', {
      city: other,
      pos: 0,
      parts: [
        { x: 0, y: 0, config: blankConfig('terminal') },
        { x: 1, y: 0, config: blankConfig('depot') },
      ],
    })
    advance(s, 12)
    expect(i.transit[0].item).toEqual(['Clay', 'Clay'])
    expect(i.stock.Clay).toBe(0)
    cmd('pause', { pos: 0 })
    const clone = JSON.parse(JSON.stringify(s)),
      dismantled = JSON.parse(JSON.stringify(s))
    advance(s, 24)
    advance(clone, 1)
    advance(clone, 23)
    expect(clone).toEqual(s)
    expect(i.stock.Clay).toBe(2)
    expect(i.city[other][0].moved).toBe(2)
    industryCommand(dismantled, 'remove', { city: other, pos: 0 })
    advance(dismantled, 24)
    expect(dismantled.industry.stock.Clay).toBe(2)
    expect(dismantled.industry.transit).toEqual([])
  })
  test('raw exports transact in complete lots that preserve a configured reserve', () => {
    const { s, i, cmd } = game()
    const before = s.res.stone
    expect(cmd('sell', { key: 'Clay', all: true })).toContain('Need 4')
    i.stock.Clay = 15
    s.tech = ['Robotics']
    cmd('auto', { key: 'Clay', limit: 5 })
    advance(s, 3)
    expect(s.res.stone).toBe(before + 2)
    expect(i.stock.Clay).toBe(7)
    expect(i.sold).toBe(8)
    cmd('sell', { key: 'Clay', all: true })
    expect(s.res.stone).toBe(before + 3)
    expect(i.stock.Clay).toBe(3)
  })
  test('a pipe rejects solids, then a tunnel bypasses two plots', () => {
    const { s, i, put, f, cmd } = game()
    s.tech = ['Fluid Systems', 'Conveyor Craft']
    put(0, blankConfig('gather', 'Flax'))
    put(1, blankConfig('pipe'))
    put(4, blankConfig('depot'))
    advance(s, 6)
    expect(f[0].status).toContain('Blocked')
    expect(f[1].cargo.length).toBe(0)
    cmd('remove', { pos: 1 })
    put(1, blankConfig('tunnel'))
    advance(s, 3)
    expect(i.stock.Flax).toBe(3)
    expect(f[1].moved).toBe(1)
  })
  test('eight lines with workshops can attain the ascension objective before minute 90', () => {
    const { s, i, stamp, put } = game()
    s.res.wood = 240
    s.res.stone = 160
    for (let j = 0; j < 7; j++) stamp(at(1, j), defaultPlans[j % 5].parts)
    for (let j = 0; j < 3; j++) put(at(0, j), blankConfig('wind'))
    s.sites.push({ x: 23, y: 17, kind: 'workshop', level: 3 })
    advance(s, 90 * 60)
    expect(i.produced).toBeGreaterThan(3000)
    expect(i.recent.length).toBe(60)
  })
})

import { alternate, processFor, requirement } from './industryProcesses'
import { makeTest, measure, triggered, validProgram, type Program } from './industryRules'
describe('Automation and mill processes', () => {
  test('350 methods. Every alternate recipe starts with its listed costs, completes one batch, then stops', () => {
    expect(alternate.length + recipes.length).toBe(350)
    expect(new Set(alternate.map((r) => r.id + '-' + r.name)).size).toBe(122)
    for (const r of alternate) {
      const { s, i, put, f } = game()
      s.tech = [...industryTechs]
      expect(requirement(s.tech, r)).toBe('')
      put(0, { ...blankConfig('mill', r.name), method: r.id })
      put(3, blankConfig('stellar'))
      const mill = f[0]
      expect(processFor(mill)).toEqual(r)
      mill.stores = { ...r.cost }
      advance(s, 2 * r.seconds)
      expect(mill.made).toBe(r.batch)
      expect(mill.cargo).toEqual(Array(r.batch).fill(r.name))
      for (const n of Object.values(mill.stores)) expect(n).toBe(0)
      expect(i.history[r.name]).toBeGreaterThanOrEqual(r.batch)
    }
  })
  test('an in-progress alternate batch can be cancelled or saved without losing its materials', () => {
    const { s, i, put, f, cmd } = game()
    const cfg = { ...blankConfig('mill', 'Planks'), method: 'water' }
    expect(put(0, cfg)).toMatch(/technology/)
    s.tech = ['Waterpower']
    put(0, cfg)
    f[0].stores = { Logs: 2, 'Spring Water': 1 }
    advance(s, 5)
    cmd('save', { pos: 0, end: 0, name: 'Saw' })
    expect(i.plans[0].parts[0].config.method).toBe('water')
    cmd('configure', { pos: 0, config: { method: '' } })
    expect(i.stock.Logs).toBe(5)
    expect(i.stock['Spring Water']).toBe(1)
    expect(f[0].work).toBe(0)
  })
  test('programming unlock, timed gates, manual pause, save and plan copies', () => {
    const { s, i, cmd, f } = game()
    const pos = at(13, 15)
    const rule: Program = {
      mode: 'all',
      action: 'run',
      conditions: [makeTest('sky'), { ...makeTest('timer'), period: 10, threshold: 4 }],
    }
    const configure = () => cmd('configure', { pos, config: { program: rule } })
    expect(configure()).toContain('unavailable')
    s.tech = ['Programmable Control']
    configure()
    advance(s, 7)
    expect(f[pos].work).toBe(0)
    s.sky = true
    advance(s, 5)
    expect(f[pos].work).toBe(3)
    cmd('save', { pos, end: pos })
    expect(i.plans[0].parts[0].config.program).toEqual(rule)
    cmd('pause', { pos })
    advance(s, 10)
    expect(f[pos].work).toBe(3)
    cmd('pause', { pos })
    const clone = JSON.parse(JSON.stringify(s))
    advance(s, 34)
    advance(clone, 34)
    expect(s).toEqual(clone)
    cmd('configure', { pos, config: { program: null } })
    expect(f[pos].program).toBeNull()
  })
  test('stock, treasury, tide, magic, and army signals use whole values and reject invalid settings', () => {
    const { s, f } = game()
    s.tech = ['Programmable Control']
    const c = f[at(13, 15)]
    const p: Program = {
      mode: 'all',
      action: 'boost',
      conditions: [
        { ...makeTest('treasury'), threshold: 70 },
        makeTest('stock'),
        makeTest('magic'),
        makeTest('seats'),
      ],
    }
    expect(validProgram(s, 'gather', p)).toBe(true)
    expect(validProgram(s, 'belt', p)).toBe(false)
    expect(validProgram(s, 'gather', { ...p, conditions: [...p.conditions, makeTest('sky')] })).toBe(false)
    expect(validProgram(s, 'gather', { ...p, conditions: [{ ...makeTest('timer'), period: 0 }] })).toBe(false)
    expect(triggered(s, c, p)).toBe(false)
    expect(triggered(s, c, { ...p, mode: 'any' })).toBe(true)
    s.magic.essence = 25.9
    s.army.seats = 2
    expect(measure(s, c, p.conditions[2])).toBe(25)
    expect(triggered(s, c, p)).toBe(true)
  })
  test('a tide-aware outlet rotates relative to the normal direction, a boost costs power', () => {
    const { s, put, f } = game()
    s.tech = ['Programmable Control']
    const rule: Program = { mode: 'all', action: 'right', conditions: [makeTest('sky')] }
    put(0, { ...blankConfig('gather', 'Flax'), program: rule })
    put(1, blankConfig('depot'))
    put(32, blankConfig('depot'))
    put(4, { ...blankConfig('gather', 'Clay'), program: { ...rule, action: 'boost' } })
    advance(s, 7)
    expect(f[1].moved).toBe(1)
    expect(power(s, f).load).toBe(5)
    s.sky = true
    advance(s, 6)
    expect(f[32].moved).toBe(1)
    expect(power(s, f).load).toBe(6)
  })
  test('dispatch by hand and by rule bypasses the timetable but respects reservations', () => {
    const { s, f, i, put, cmd } = game()
    s.tech = ['Rail Transport', 'Programmable Control']
    put(0, blankConfig('freight'))
    put(2, blankConfig('terminal'))
    f[0].cargo = ['Bread', 'Bread']
    expect(cmd('dispatch', { pos: 0 })).toContain('Dispatched 2')
    expect(cmd('dispatch', { pos: 0 })).toBe('No cargo')
    f[0].cargo = ['Linen']
    cmd('configure', {
      pos: 0,
      config: { program: { mode: 'all', conditions: [makeTest('cargo')], action: 'urgent' } },
    })
    advance(s, 1)
    expect(i.transit).toHaveLength(2)
    advance(s, 4)
    expect(f[2].cargo).toEqual(['Bread', 'Bread', 'Linen'])
  })
})

test('a gate on local supply waits for incoming ingredients rather than blocking them', () => {
  const { s, f, cmd } = game()
  s.tech = ['Programmable Control']
  const program: Program = {
    mode: 'all',
    conditions: [{ ...makeTest('input', 'Logs'), threshold: 2 }],
    action: 'run',
  }
  const pos = at(15, 15)
  cmd('configure', { pos, config: { program } })
  advance(s, 13)
  expect(f[pos].stores.Logs).toBe(2)
  expect(f[pos].work).toBe(0)
  advance(s, 1)
  expect(f[pos].work).toBe(1)
})
