import { society, district, godName } from './magicFaith'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { Magic } from './Magic'
import { describe, expect, test } from 'vitest'
import { newGame, advance, apply } from './engine'
import {
  commission,
  flows,
  freshWeave,
  magicBonus,
  magicCommand,
  magicTick,
  mem,
  mystery,
  pilgrimage,
  weaveInfo,
} from './magic'
import { blessings, gods, modifiers, schools, tenets } from './magicLore'
import { technologies } from './progress'
import type { Game } from './shared'

const found = { name: 'The First Light', god: 0, tenets: [1, 12] }
const send = (s: Game, cmd: string, p?: any) => magicCommand(s, cmd, p)
const tick = (s: Game, n: number) => {
  for (let i = 0; i < n; i++) {
    s.sec++
    s.tick += 10
    magicTick(s)
  }
}
function believer() {
  const s = newGame()
  send(s, 'found', found)
  return s
}
describe('Faith and miracles', () => {
  test('every accessible sheet can render a worker snapshot without altering the state', () => {
    const s = newGame()
    const invoke = () => {
      throw Error('A view issued an order while rendering')
    }
    const view = (tab: string) =>
      renderToStaticMarkup(
        createElement(Magic, { s, send: invoke, focus: invoke, tab, open: invoke, selected: null }),
      )
    expect(view('')).toContain('Found a faith')
    send(s, 'found', found)
    const before = JSON.stringify(s)
    for (const [tab, marker] of [
      ['Pantheon', 'Your patrons'],
      ['Quests', 'Divine quests'],
      ['Spells', 'Spellcraft'],
      ['Rituals', 'Ritual geometry'],
      ['Ley lines', 'Shrine network'],
      ['Pilgrims', 'Congregations'],
      ['Creed', 'Doctrine'],
    ]) {
      expect(view(tab)).toContain(marker)
    }
    expect(JSON.stringify(s)).toBe(before)
  })
  test('a secular academy can power workshops without founding a faith, then keep its magic after founding', () => {
    const s = newGame()
    send(s, 'academy', 1)
    send(s, 'academy', 2)
    expect(s.res.knowledge).toBe(2)
    send(s, 'cast', { ...freshWeave, god: 1, target: 1 })
    expect(magicBonus(s, 'industry')).toBeGreaterThan(0)
    tick(s, 60)
    expect(s.res.devotion).toBe(20)
    expect(s.res.mana).toBeGreaterThan(8)
    expect(s.magic.congregations).toBe(0)
    expect(s.magic.patrons).toHaveLength(0)
    send(s, 'found', found)
    s.res.mana = 100
    send(s, 'cast', { ...freshWeave, god: 1, echo: 0 })
    expect(s.magic.casts).toBe(2)
  })
  test('custom worship, repeating holidays, timed dilemmas, dissent and previous saves', () => {
    const s = newGame()
    send(s, 'found', { ...found, design: { emblem: 4, tint: 5, day: 2, names: { 0: 'Bright spring' } } })
    const b = society(s)
    expect([b.emblem, b.tint, godName(s, 0)]).toEqual([4, 5, 'Bright spring'])
    tick(s, 419)
    const before = s.res.mana
    tick(s, 1)
    expect(s.res.mana).toBeGreaterThanOrEqual(before + 8)
    tick(s, 60)
    expect(b.issue).toBeGreaterThanOrEqual(0)
    const payload = { id: b.issue, choice: 1 }
    send(s, 'dilemma', payload)
    send(s, 'dilemma', payload)
    expect(b.tension).toBe(24)
    b.tension = 80
    tick(s, 600)
    expect(s.magic.split).toBe(0)
    expect(district(s, s.cities[0]).sect).toBeGreaterThan(0)
    send(s, 'council', 'restore')
    expect(district(s, s.cities[0]).sect).toBe(0)
    delete s.magic.society
    tick(s, 1)
    expect(district(s, s.cities[0]).faithful).toBe(12)
  })
  test('mission teaching converts a minority, then reaches majority and keeps growing', () => {
    const s = believer(),
      c = s.cities[1]
    s.res.devotion = 100
    const duration = pilgrimage(s, c).seconds
    send(s, 'pilgrim', c)
    tick(s, Math.floor(duration * 0.8))
    const a = district(s, c)
    expect(a.faithful).toBeGreaterThan(0)
    expect(a.faithful).toBeLessThan(c.pop / 2)
    tick(s, duration)
    const b = district(s, c)
    expect(b.faithful).toBeGreaterThanOrEqual(c.pop / 2)
    expect(b.conviction).toBeGreaterThan(a.conviction)
    expect(s.magic.congregations).toBe(2)
  })
  test('secular autonomy, founding validation, unique tenet groups and expansion gates', () => {
    const s = newGame()
    tick(s, 60)
    expect(s.res.mana).toBe(20)
    expect(s.res.devotion).toBe(20)
    send(s, 'found', { ...found, tenets: [0, 1] })
    send(s, 'found', { ...found, god: 12 })
    expect(s.magic.congregations).toBe(0)
    send(s, 'found', found)
    expect(s.res.devotion).toBe(0)
    expect(s.magic.congregations).toBe(1)
    expect(magicBonus(s, 'growth')).toBeCloseTo(0.104)
    expect(flows(s).mana).toBeCloseTo(2.36)
    expect(flows(s).devotion).toBeCloseTo((12 * 0.15 + 0.65) * 1.22)
    s.sky = true
    expect(flows(s).mana).toBeCloseTo(2.36 * 1.3)
    s.res.devotion = 100
    send(s, 'join', 1)
    expect(s.magic.patrons).toHaveLength(1)
    s.age = 2
    send(s, 'join', 1)
    send(s, 'reform', [0, 4, 15])
    expect(magicBonus(s, 'industry')).toBeGreaterThan(0)
    expect(s.res.devotion).toBe(70)
    expect(s.magic.tenets).toEqual([0, 4, 15])
  })
  test('a rival patron reacts to gifts and a neglected pantheon can be reconciled', () => {
    const s = believer(),
      m = mem(s)
    s.age = 2
    s.res.devotion = 15
    send(s, 'join', 6)
    send(s, 'gift', 0)
    send(s, 'gift', 0)
    expect(m.patrons[0].favor).toBe(60)
    expect(m.patrons[1].favor).toBe(21)
    send(s, 'autoGift', 0)
    tick(s, 3600)
    expect(m.patrons[0].favor).toBeGreaterThan(0)
    expect(m.split).toBe(6)
    const before = flows(s)
    send(s, 'council', 'restore')
    expect(m.split).toBe(-1)
    expect(flows(s).mana).toBeGreaterThan(before.mana)
  })
  test('transmission chains, mode changes and finite reservoirs', () => {
    const s = believer()
    const shrine = { x: 28, y: 16, level: 1, kind: 'shrine' }
    s.sites.push(shrine)
    expect(flows(s).reached.size).toBe(1)
    s.sites.push({ x: 26, y: 16, kind: 'shrine', level: 1 })
    expect(flows(s).reached.size).toBe(3)
    send(s, 'mode', { ...shrine, mode: 2 })
    tick(s, 60)
    const v = s.res.mana
    expect(mem(s).charge).toBeCloseTo(2.36)
    send(s, 'release')
    send(s, 'release')
    expect(s.res.mana).toBeCloseTo(v + 2.36)
    send(s, 'mode', { ...shrine, mode: 1 })
    expect(flows(s).essence).toBeGreaterThan(2)
  })
  test('spell legality, reserve, repeated cast, overload and resumption are deterministic', () => {
    const s = believer(),
      m = mem(s)
    const spell = { ...freshWeave, target: 1, form: 1 }
    for (const bad of [
      { level: 2 },
      { echo: 0 },
      { duration: -1 },
      { modifier: 16 },
      { form: 8 },
      { god: 4 },
    ])
      send(s, 'cast', { ...spell, ...bad })
    expect(m.casts).toBe(0)
    const info = weaveInfo(s, spell)
    send(s, 'reserve', 20)
    send(s, 'auto', spell)
    tick(s, 10)
    expect(m.casts).toBe(0)
    send(s, 'reserve', 0)
    tick(s, 5)
    expect(m.casts).toBe(1)
    send(s, 'cast', spell)
    expect(m.casts).toBe(1)
    expect(magicBonus(s, 'industry')).toBe(info.gifts.industry)
    expect(magicBonus(s, 'army')).toBe(info.gifts.army)
    m.instability = 98
    s.res.mana = 500
    send(s, 'cast', freshWeave)
    expect(m.auras).toHaveLength(0)
    expect(m.rupture).toBe(135)
    const copy = JSON.parse(JSON.stringify(s))
    tick(s, 600)
    tick(copy, 600)
    expect(copy).toEqual(s)
    expect(m.casts).toBeGreaterThan(2)
  })
  test('content tables are complete and the 24 ritual patterns charge only on success', () => {
    const s = believer(),
      m = mem(s)
    expect(gods).toHaveLength(12)
    expect(tenets).toHaveLength(40)
    expect(modifiers).toHaveLength(16)
    expect(blessings).toHaveLength(36)
    expect(schools).toEqual(technologies.filter((t) => t.discipline === 'Magic').map((t) => t.name))
    const patterns = new Set<string>()
    for (let i = 0; i < 24; i++) patterns.add(mystery(s, i).grid.join())
    expect(patterns.size).toBe(24)
    s.res.devotion = 20
    send(s, 'distill')
    send(s, 'ritual', { id: 0, grid: [] })
    send(s, 'ritual', { id: 12, grid: mystery(s, 12).grid })
    expect(m.rites).toBeNull()
    expect(m.essence).toBe(3)
    send(s, 'ritual', { id: 0, grid: mystery(s, 0).grid })
    expect(m.essence).toBe(0)
    expect(m.rites?.run).toBe(0)
    tick(s, 60)
    expect(m.completed).toBe(1)
    expect(m.rites).toBeNull()
    expect(m.auras[0].name).toBe('First Breath')
  })
  test('60 unique quests, age gates, claim idempotence and payment all survive duplication', () => {
    const s = believer(),
      m = mem(s)
    s.res.food = 100
    const q = commission(s, 0)!
    expect(q.ready).toBe(true)
    send(s, 'quest', { god: 0, stage: 0 })
    send(s, 'quest', { god: 0, stage: 0 })
    expect(m.quests[0]).toBe(1)
    expect(m.patrons[0].favor).toBe(50)
    expect(s.res.food).toBe(91)
    expect(commission(s, 0)?.ready).toBe(false)
    m.works[0] = 1
    send(s, 'quest', { god: 0, stage: 1 })
    s.cities[0].pop = 20
    expect(commission(s, 0)?.ready).toBe(false)
    s.age = 2
    expect(commission(s, 0)?.ready).toBe(true)
    const names = new Set()
    for (let i = 0; i < 12; i++)
      for (let stage = 0; stage < 5; stage++) {
        m.quests[i] = stage
        const item = commission(s, i)!
        names.add(item.name)
        for (const k of Object.keys({ ...item.reward, ...item.cost })) expect(s.res[k]).toBeDefined()
      }
    expect(names.size).toBe(60)
  })
  test('pilgrims pause on shrine loss and receive a seat escort', () => {
    const s = believer(),
      m = mem(s),
      c = s.cities[1]
    s.res.devotion = 100
    send(s, 'pilgrim', c)
    tick(s, 20)
    const progress = m.missions[0].progress
    s.sites = s.sites.filter((p) => p.kind !== 'shrine')
    tick(s, 30)
    expect(m.missions[0].progress).toBe(progress)
    s.army.seats = 4
    expect(pilgrimage(s, c).speed).toBeCloseTo(1.2)
    s.sites.push({ x: 25, y: 15, kind: 'shrine', level: 1 })
    tick(s, 1000)
    expect(m.congregations).toBe(2)
    send(s, 'pilgrim', c)
    expect(m.missions).toHaveLength(0)
  })
  test('Apotheosis within a standard run with zero factory output and no armies', () => {
    const s = newGame()
    for (const [city, grid] of Object.entries(s.industry.city))
      for (const pos of Object.keys(grid as object)) apply(s, 'industry/pause', { city, pos: Number(pos) })
    apply(s, 'magic/found', found)
    apply(s, 'progress/plan', 'Magical Ascension')
    apply(s, 'magic/autoGift', 0)
    advance(s, 6000)
    const targets = s.cities.slice(1).sort((a, b) => pilgrimage(s, a).seconds - pilgrimage(s, b).seconds)
    for (const c of targets.slice(0, 11)) {
      apply(s, 'magic/pilgrim', c)
      advance(s, 4000)
    }
    advance(s, 4000)
    expect(s.sec).toBe(5400)
    expect(s.tech).toContain('Magical Ascension')
    expect(s.magic.congregations).toBeGreaterThanOrEqual(12)
    apply(s, 'progress/commit', 2)
    advance(s, 4800)
    expect(s.progress.outcome).toContain('Apotheosis')
    expect(s.progress.winner).toContain(s.name)
    expect(s.industry.produced).toBe(0)
    expect(s.army.seats).toBe(0)
  }, 20000)
})
