import { civicPact, disputed, partner } from './civic'
import { describe, expect, test } from 'vitest'
import {
  armyData,
  politics,
  armyCommand,
  armyTick,
  roster,
  presetPlans,
  markers,
  promotions,
  stats,
  marchingTime,
} from './army'
import { newGame, advance, apply } from './engine'
import { distance, seats } from './shared'
import type { Game } from './shared'
function tick(s: Game, n: number) {
  for (let i = 0; i < n; i++) {
    s.sec++
    s.tick += 10
    armyTick(s)
  }
}
const muster = (s: Game) => {
  armyCommand(s, 'recruit', { ids: [1] })
  tick(s, 20)
  return armyData(s).forces[0]
}
describe('military command', () => {
  test('all content references are valid and available in the intended era', () => {
    const s = newGame()
    expect(roster.length).toBe(72)
    expect(new Set(roster.map((u) => u.name)).size).toBe(72)
    expect(promotions).toHaveLength(60)
    for (const unit of roster) {
      expect(unit.strength).toBeGreaterThan(0)
      for (const k of Object.keys(unit.cost)) expect(s.res[k]).toBeDefined()
    }
    for (let i = 1; i <= 6; i++) {
      s.age = i
      const plans = presetPlans(s)
      expect(plans).toHaveLength(20)
      expect(plans.every((p) => p.ids.every((id) => roster[id].age <= i))).toBe(true)
    }
  })
  test('training charges exactly once, validates data and supports resumable orders', () => {
    const s = newGame(),
      initial = JSON.stringify(s)
    for (const ids of [[71], [0, 400], [-1], ['1'], [0, 1, 2, 3, 4, 5, 6, 7, 8], []])
      armyCommand(s, 'recruit', { ids })
    expect(JSON.stringify(s)).toBe(initial)
    const f = muster(s)
    expect(s.res.gold).toBe(60 - roster[1].cost.gold)
    expect(markers(s)[0].name).toBe(f.name)
    armyCommand(s, 'move', { id: f.id, x: 0, y: 35 })
    expect(f.to).toBeNull()
    armyCommand(s, 'move', { id: f.id, ...seats[0] })
    const initialDistance = distance(f, seats[0])
    tick(s, 10)
    expect(distance(f, seats[0])).toBe(initialDistance - 1)
    const copy = JSON.parse(JSON.stringify(s))
    tick(copy, 260)
    tick(s, 260)
    expect(s).toEqual(copy)
    expect(s.army.seats).toBe(1)
    expect(s.res.food).toBeLessThan(90 - roster[1].cost.food)
    armyCommand(s, 'retire', { id: f.id, confirm: true })
    expect(s.army.seats).toBe(0)
  })
  test('saved formations reproduce their members, never copying trained troops or supplies for free', () => {
    const s = newGame()
    const f = muster(s)
    armyCommand(s, 'stance', { id: f.id, stance: 'Relief' })
    armyCommand(s, 'save', { id: f.id })
    const template = armyData(s).templates[0]
    expect(template.stance).toBe('Relief')
    expect(template.ids).toEqual(f.ids)
    expect(template.ids).not.toBe(f.ids)
    const gold = s.res.gold
    s.res.gold = 0
    const before = JSON.stringify(s)
    armyCommand(s, 'recruit', template)
    expect(JSON.stringify(s)).toBe(before)
    s.res.gold = gold
    armyCommand(s, 'recruit', template)
    expect(armyData(s).forces).toHaveLength(2)
    expect(s.res.gold).toBe(gold - roster[1].cost.gold)
    expect(armyData(s).forces[1].ids).toHaveLength(0)
    tick(s, 20)
    expect(armyData(s).forces[1].ids).toEqual(f.ids)
  })
  test('shortages release control and trigger recovery, without creating supplies', () => {
    const s = newGame(),
      f = muster(s)
    armyCommand(s, 'auto', { id: f.id })
    armyCommand(s, 'move', { id: f.id, ...seats[1] })
    tick(s, 70)
    expect(s.army.seats).toBe(1)
    s.res.food = 0
    tick(s, 220)
    expect(s.army.seats).toBe(0)
    expect(f.returning).toBe(true)
    expect(f.reserves).toBe(0)
    expect(s.res.food).toBe(0)
    s.res.food = 10
    armyCommand(s, 'convoy', { id: f.id })
    tick(s, 10)
    expect(f.reserves).toBeGreaterThan(0)
    expect(s.res.food).toBeLessThan(10)
    expect(f.returning).toBe(false)
  })
  test('promotions, refitting and advanced training pay costs and alter stats', () => {
    const s = newGame(),
      f = muster(s)
    const initial = stats(s, f).power
    const send = (name: string) => armyCommand(s, name, { id: f.id, perk: 0 })
    send('promote')
    expect(f.perks).toHaveLength(0)
    for (let i = 0; i < 2; i++) {
      send('drill')
      tick(s, 45)
    }
    send('promote')
    send('promote')
    expect(f.perks).toHaveLength(1)
    expect(stats(s, f).power).toBeGreaterThan(initial)
    send('refit')
    const iron = s.res.iron
    send('refit')
    expect(s.res.iron).toBe(iron)
    s.age = 2
    send('upgrade')
    tick(s, 19)
    expect(roster[f.ids[0]].age).toBe(2)
    expect(f.perks).toHaveLength(1)
  })
  test('rivals warn for 180 seconds, and challenges respect civic pacts', () => {
    const s = newGame(),
      f = muster(s)
    armyCommand(s, 'move', { id: f.id, ...seats[1] })
    tick(s, 340)
    const l = s.army.locations[1]
    expect(l.assault - s.sec).toBe(180)
    expect(markers(s).some((m) => m.enemy)).toBe(true)
    const city = s.cities.find((c) => c.owner === l.by)!
    const copy = JSON.parse(JSON.stringify(s))
    s.civic.relations[city.x + ',' + city.y] = { treaty: s.sec + 300 }
    tick(s, 5)
    expect(l.assault).toBe(0)
    tick(copy, 205)
    expect(copy.army.locations[1].guard).toBeLessThan(100)
    expect(copy.army.forces[0].health).toBeLessThan(100)
  })
  test('waypoints arrive on forecast and patrols can be canceled', () => {
    const s = newGame(),
      f = muster(s),
      a = seats[2],
      b = seats[3]
    armyCommand(s, 'move', { id: f.id, ...a })
    armyCommand(s, 'queue', { id: f.id, ...b })
    const travel = marchingTime(f, a, stats(s, f).perHex)
    tick(s, travel)
    expect(distance(f, a)).toBe(0)
    expect(f.to).toEqual(b)
    tick(s, marchingTime(f, b, stats(s, f).perHex))
    expect(distance(f, b)).toBe(0)
    expect(f.to).toBeNull()
    armyCommand(s, 'patrol', { id: f.id, ...a })
    tick(s, marchingTime(f, a, stats(s, f).perHex))
    expect(f.to).toEqual(b)
    armyCommand(s, 'hold', { id: f.id })
    expect(f.to).toBeNull()
    expect(f.patrol).toBeNull()
  })
  test('a pure military match can finish via the Sovereign Banner without industry or faith', () => {
    const s = newGame()
    for (const [city, grid] of Object.entries(s.industry.city))
      for (const pos of Object.keys(grid as object)) apply(s, 'industry/pause', { city, pos: Number(pos) })
    apply(s, 'progress/plan', 'Military Ascension')
    advance(s, 45600)
    for (let i = 0; i < 4; i++) apply(s, 'army/recruit', { ids: [48, 48, 53] })
    expect(s.army.forces).toHaveLength(4)
    advance(s, 1900)
    armyData(s).forces.forEach((f, i) => apply(s, 'army/move', { id: f.id, ...seats[i] }))
    advance(s, 6500)
    expect(s.sec).toBe(5400)
    expect(s.tech).toContain('Military Ascension')
    expect(s.army.seats).toBe(4)
    apply(s, 'progress/commit', 1)
    advance(s, 4800)
    expect(s.progress.outcome).toContain('Sovereign Banner')
    expect(s.progress.winner).toContain(s.name)
    expect(s.industry.produced).toBe(0)
    expect(s.magic.congregations).toBe(0)
  }, 20000)
})

function campaignOpening(aim: number) {
  const s = newGame(),
    t = s.cities[1]
  // Place a synthetic visiting company on a rival city. Exercise the travel leg independently below.
  armyCommand(s, 'recruit', { ids: [1, 1, 1] })
  tick(s, 60)
  const f = armyData(s).forces[0]
  f.x = t.x
  f.y = t.y
  const id = f.id,
    owner = t.owner
  const order = { id, x: t.x, y: t.y, aim }
  expect(armyCommand(s, 'launch', order)).toContain('underway')
  return { s, t, owner, id, order }
}
describe('campaigns and civilian governments', () => {
  test('legacy saves load and declarations require a rival, a company and a valid objective', () => {
    const s = newGame()
    delete s.army.diplomacy
    tick(s, 5)
    const f = muster(s),
      t = s.cities[1]
    expect(politics(s).campaign).toBeNull()
    const before = JSON.stringify(s)
    for (const p of [
      { ...s.cities[0], aim: 0 },
      { ...s.cities[6], aim: 1 },
      { ...t, aim: 3 },
    ]) {
      armyCommand(s, 'launch', { ...p, id: f.id })
    }
    expect(JSON.stringify(s)).toBe(before)
    armyCommand(s, 'launch', { ...t, id: f.id, aim: 0 })
    expect(f.to).toEqual({ x: t.x, y: t.y })
    expect(disputed(s, t)).toBe(true)
    const once = JSON.stringify(s)
    armyCommand(s, 'launch', { ...t, id: f.id, aim: 1 })
    expect(JSON.stringify(s)).toBe(once)
    tick(s, 15)
    const copy = JSON.parse(JSON.stringify(s))
    tick(s, 70)
    tick(copy, 70)
    expect(s).toEqual(copy)
    armyCommand(s, 'settle', { term: -1 })
    expect(disputed(s, t)).toBe(false)
    expect(civicPact(s, t.owner)).toBe(true)
    expect(politics(s).exhaustion).toBeGreaterThan(0)
    tick(s, 120)
    expect(politics(s).exhaustion).toBe(0)
  })
  test('occupation preserves civilian ownership, requires support and grants time-limited council income', () => {
    const { s, t, owner, order } = campaignOpening(1)
    expect(armyCommand(s, 'settle', { term: 1 })).toContain('Hold')
    tick(s, 60)
    expect(politics(s).campaign?.occupied).toBe(true)
    expect(t.owner).toBe(owner)
    expect(armyCommand(s, 'settle', { term: 1 })).toContain('support')
    armyCommand(s, 'aid', {})
    const food = s.res.food
    armyCommand(s, 'aid', {})
    expect(s.res.food).toBe(food)
    expect(armyCommand(s, 'settle', { term: 1 })).toContain('Joint council')
    expect(armyCommand(s, 'launch', order)).toContain('pact')
    expect(civicPact(s, owner)).toBe(true)
    expect(partner(s, t).trust).toBeGreaterThan(0)
    const knowledge = s.res.knowledge
    tick(s, 600)
    expect(s.res.knowledge).toBe(knowledge + 40)
    expect(politics(s).treaties).toHaveLength(0)
    expect(t.owner).toBe(owner)
  })
  test('support recovers through relief and early autonomy restores relations', () => {
    const { s, id, t } = campaignOpening(0)
    tick(s, 45)
    expect(politics(s).campaign?.occupied).toBe(true)
    const favor = partner(s, t).favor
    armyCommand(s, 'home', { id })
    tick(s, 5)
    expect(politics(s).campaign?.support).toBe(47)
    armyCommand(s, 'join', { id })
    tick(s, 5)
    armyCommand(s, 'aid', {})
    expect(politics(s).campaign?.support).toBe(72)
    expect(armyCommand(s, 'settle', { term: 0 })).toContain('Local autonomy')
    expect(s.res.culture).toBe(30)
    expect(partner(s, t).favor).toBe(favor + 20)
    armyCommand(s, 'release', { x: t.x, y: t.y })
    expect(politics(s).treaties).toHaveLength(0)
    expect(civicPact(s, t.owner)).toBe(true)
  })
  test('tribute stops below twenty support and cannot be claimed twice', () => {
    const { s, t, owner } = campaignOpening(2)
    tick(s, 90)
    expect(armyCommand(s, 'settle', { term: 2 })).toContain('Tribute')
    const prior = s.res.gold
    expect(armyCommand(s, 'settle', { term: 2 })).toContain('No active')
    expect(s.res.gold).toBe(prior)
    armyData(s).forces[0].auto = false
    tick(s, 240)
    expect(s.res.gold).toBe(prior + 32)
    expect(politics(s).treaties).toHaveLength(0)
    expect(t.owner).toBe(owner)
  })
  test('exhaustion or the loss of the last company forces peace without rewards', () => {
    for (const scenario of ['exhaustion', 'retire']) {
      const { s, id } = campaignOpening(0)
      if (scenario === 'retire') armyCommand(s, 'retire', { id, confirm: true })
      else politics(s).exhaustion = 99
      tick(s, 5)
      expect(politics(s).campaign).toBeNull()
      expect(politics(s).treaties).toHaveLength(0)
      expect(s.res.culture).toBe(0)
    }
  })
})
