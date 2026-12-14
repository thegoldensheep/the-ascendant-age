import { describe, it, expect } from 'vitest'
import { advance, apply, newGame } from './engine'
import {
  ancestries,
  homelands,
  traditions,
  presets,
  traits,
  reformCost,
  heritageOutput,
  rivalPlan,
  wonders,
  refund,
} from './heritage'
import { scorecard } from './progress'

describe('civilization charters and world wonders', () => {
  it('resolves every preset and grants one free charter before Age II', () => {
    expect([ancestries.length, homelands.length, traditions.length, presets.length, wonders.length]).toEqual([
      8, 10, 16, 12, 30,
    ])
    expect(new Set(wonders.map((w) => w.name)).size).toBe(30)
    for (const [index, preset] of presets.entries()) {
      const s = newGame(3)
      expect(traits(preset).every(Boolean)).toBe(true)
      const before = { ...s.res }
      apply(s, 'heritage/charter', preset)
      expect(s.name).toBe(preset.name)
      expect(s.cities[0].name).toBe(preset.capital)
      expect(s.res).toEqual(before)
      const other = presets[(index + 1) % presets.length]
      apply(s, 'heritage/charter', other)
      expect(s.name).toBe(preset.name)
      s.res.gold = 1000
      s.res.culture = 1000
      const cost = reformCost(s)
      apply(s, 'heritage/charter', other)
      expect(s.name).toBe(other.name)
      expect(s.res.gold).toBe(1000 - cost.gold!)
      expect(s.res.culture).toBe(1000 - cost.culture!)
    }
  })
  it('blocks invalid or repeated charters and respects secular play', () => {
    const s = newGame()
    apply(s, 'heritage/charter', { ...presets[0], traditions: ['Merchants', 'Merchants'] })
    expect(s.heritage.changes).toBe(0)
    apply(s, 'heritage/charter', { ...presets[0], capital: s.cities[1].name })
    expect(s.heritage.changes).toBe(0)
    apply(s, 'heritage/charter', presets[11])
    apply(s, 'heritage/charter', presets[11])
    expect(s.heritage.changes).toBe(1)
    expect(heritageOutput(s).mana).toBeUndefined()
    s.magic.congregations = 1
    expect(heritageOutput(s).mana).toBeGreaterThan(0)
  })
  it('charges only once, preserves progress through saves, and scores a completed wonder', () => {
    const s = newGame()
    const w = wonders[0]
    const choice = { id: w.name, ...s.cities[0] }
    apply(s, 'heritage/begin', choice)
    apply(s, 'heritage/begin', choice)
    expect(s.res.wood).toBe(70 - w.cost.wood!)
    apply(s, 'heritage/accelerate', choice)
    advance(s, 100)
    const copy = JSON.parse(JSON.stringify(s))
    advance(s, 320)
    advance(copy, 110)
    advance(copy, 210)
    expect(s).toEqual(copy)
    expect(s.heritage.won[0].id).toBe(w.name)
    expect(scorecard(s)['Research & wonders']).toBeGreaterThan(0)
    const stock = { ...s.res }
    apply(s, 'heritage/begin', choice)
    apply(s, 'heritage/stop', choice)
    expect(s.res).toEqual(stock)
  })
  it('refunds only outstanding costs once when abandoning', () => {
    const s = newGame()
    const choice = { id: wonders[1].name, ...s.cities[0] }
    apply(s, 'heritage/begin', choice)
    advance(s, 360)
    const stock = { ...s.res }
    const reimburse = refund(s.heritage.active)
    expect(reimburse.wood).toBe(6)
    apply(s, 'heritage/stop', choice)
    apply(s, 'heritage/stop', choice)
    expect(s.res.wood).toBe(stock.wood + 6)
  })
  it('resolves rival races at announced deadlines, with one unique global owner', () => {
    const s = newGame()
    const w = wonders.find((w) => w.age === 1 && rivalPlan(s, w))!
    const plan = rivalPlan(s, w)!
    const choice = { id: w.name, ...s.cities[0] }
    advance(s, (plan.deadline - 10) * 10)
    apply(s, 'heritage/begin', choice)
    const before = { ...s.res }
    advance(s, 100)
    expect(s.heritage.active).toBeNull()
    expect(s.heritage.won).toHaveLength(1)
    expect(s.heritage.won[0].owner).toBe(plan.owner)
    expect(s.res.wood).toBeGreaterThan(before.wood + 6)
    expect(s.res.wood).toBeLessThan(before.wood + 10)
    const tie = newGame()
    advance(tie, (plan.deadline - w.duration) * 10)
    apply(tie, 'heritage/begin', choice)
    advance(tie, w.duration * 10)
    expect(tie.heritage.won).toHaveLength(1)
    expect(tie.heritage.won[0].owner).toBe(0)
  })
})

describe('great people', () => {
  it('checks institutions, charges once, and grants a single commission', () => {
    const s = newGame()
    apply(s, 'map/build', { kind: 'school', x: 24, y: 15 })
    advance(s, 2399)
    const before = s.res.gold
    apply(s, 'heritage/commission', { id: 2 })
    expect(s.res.gold).toBe(before)
    advance(s, 1)
    const funds = { ...s.res }
    apply(s, 'heritage/commission', { id: 2 })
    apply(s, 'heritage/commission', { id: 2 })
    expect(s.res.knowledge).toBe(funds.knowledge + 60)
    expect(s.res.gold).toBe(funds.gold - 25)
    expect(s.heritage.people[2].commissioned).toBe(true)
  })
  it('allows candidates to leave when a public institution closes', () => {
    const s = newGame()
    apply(s, 'map/build', { kind: 'school', x: 24, y: 15 })
    advance(s, 2400)
    apply(s, 'map/demolish', { x: 24, y: 15 })
    apply(s, 'heritage/commission', { id: 2 })
    expect(s.heritage.people[2].commissioned).toBe(false)
    advance(s, 300)
    expect(s.heritage.people[2].abroad).toBe(450)
    expect(s.heritage.people[2].seconds).toBe(0)
  })
  it('prevents an unexpected charter fee as a free charter expires', () => {
    const s = newGame()
    advance(s, 10800)
    s.res.culture = 100
    s.res.gold = 1000
    apply(s, 'heritage/charter', { ...presets[0], quotedGold: 0 })
    expect(s.heritage.changes).toBe(0)
    expect(s.res.gold).toBe(1000)
  })
})

describe('registry integrity', () => {
  it('checks all 30 wonders can complete and produce finite rates under optimum conditions', () => {
    for (const w of wonders) {
      const s = newGame()
      s.age = w.age
      s.sec = (s.age - 1) * 1080
      s.tick = s.sec * 10
      for (const k of Object.keys(s.res)) s.res[k] = 10000
      apply(s, 'heritage/begin', { id: w.name, ...s.cities[0] })
      advance(s, w.duration * 10)
      expect(s.heritage.won[0].id).toBe(w.name)
      s.sky = true
      s.magic.congregations = 1
      s.army.seats = 1
      s.progress.realms = [{}]
      s.civic.masterpieces = 1
      s.civic.endorsements = 1
      for (const kind of ['fort', 'school', 'market', 'workshop'])
        s.sites.push({ x: 20, y: 19, level: 1, kind })
      const withWonder = heritageOutput(s)
      s.heritage.won = []
      const baseline = heritageOutput(s)
      expect(Object.values(withWonder).every(Number.isFinite)).toBe(true)
      expect(Object.keys(w.flow).every((k) => withWonder[k] > (baseline[k] || 0))).toBe(true)
    }
  })
})
