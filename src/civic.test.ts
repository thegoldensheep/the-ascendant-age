import { describe, expect, test } from 'vitest'
import { newGame } from './engine'
import type { Game } from './shared'
import {
  civicOutput,
  civicTick,
  civicCommand,
  civicBonus,
  civicPact,
  bonuses,
  capacity,
  approval,
  key,
  governments,
  policies,
  partner,
  quote,
  request,
  reservations,
  moveTime,
  town,
  workTime,
  works,
} from './civic'

function tick(s: Game, seconds: number) {
  for (let t = 0; t < seconds; t++) {
    s.sec++
    s.tick += 10
    civicTick(s)
  }
}
describe('Cities and councils', () => {
  test('opening yield, sustainable idle growth and research scaling', () => {
    const s = newGame()
    expect(civicOutput(s)).toMatchObject({
      food: 4,
      wood: 6,
      stone: 5,
      iron: 2,
      gold: 5,
      culture: 1,
      knowledge: 6,
    })
    expect(civicOutput(s).water).toBeCloseTo(4)
    tick(s, 900)
    expect(s.cities[0].pop).toBe(16)
    expect(s.res.food).toBeGreaterThan(90)
    expect(s.res.water).toBeGreaterThan(100)
    s.age = 6
    expect(civicOutput(s).knowledge).toBe(96)
  })
  test('assignment preserves population and an empty store does not trap the player', () => {
    const s = newGame(),
      home = s.cities[0],
      city = key(home)
    for (let i = 0; i < 6; i++) civicCommand(s, 'transfer', { city, from: 0, to: 1 })
    expect(town(s, home).workers).toEqual([0, 5, 1, 2, 3, 1])
    s.res.food = 0
    tick(s, 240)
    expect(s.res.food).toBe(0)
    expect(home.pop).toBe(12)
    civicCommand(s, 'governor', { city, name: 'Granary' })
    tick(s, 240)
    expect(s.res.food).toBeGreaterThan(12)
    expect(home.pop).toBeGreaterThan(12)
  })
  test('households reserve a single bed, cross a save, and consume that reservation once', () => {
    const s = newGame(),
      origin = s.cities[0],
      destination = { x: 28, y: 16, pop: 15, name: 'Oak Park', owner: 0 }
    s.cities.push(destination)
    const payload = { city: key(origin), to: key(destination) }
    civicCommand(s, 'relocate', payload)
    civicCommand(s, 'relocate', payload)
    expect(reservations(s, destination)).toHaveLength(1)
    expect(origin.pop).toBe(11)
    expect(s.res.food).toBe(88)
    tick(s, 10)
    const next = JSON.parse(JSON.stringify(s))
    tick(next, moveTime(origin, destination))
    tick(s, moveTime(origin, destination))
    expect(s).toEqual(next)
    expect(destination.pop).toBe(16)
    expect(reservations(s, destination)).toHaveLength(0)
    s.sites.push({ x: 27, y: 16, kind: 'house', level: 2 })
    expect(capacity(s, destination)).toBe(32)
    expect(capacity(s, origin)).toBe(16)
  })
  test('policies are unique by slot, era gates and reform timers are binding', () => {
    const s = newGame()
    expect(policies).toHaveLength(40)
    expect(governments).toHaveLength(12)
    s.res.culture = 25
    civicCommand(s, 'reform', { id: 3 })
    expect(s.civic.gov).toBe(0)
    civicCommand(s, 'reform', { id: 1 })
    civicCommand(s, 'reform', { id: 0 })
    expect(s.civic.gov).toBe(1)
    expect(s.res.culture).toBe(17)
    for (const id of [0, 1, 10, 20, 30, 29]) civicCommand(s, 'policy', { id })
    expect(s.civic.policy).toEqual([1, 10, 20, 30])
    expect(approval(s)).toEqual([65, 65, 85, 65])
    expect(civicBonus(s, 'supply')).toBeCloseTo(0.17)
    expect(bonuses(s).supply).toBeCloseTo(0.17)
    tick(s, 180)
    civicCommand(s, 'reform', { id: 0 })
    expect(s.civic.gov).toBe(0)
  })
  test('the six commissions pay once and can finish without a religion', () => {
    const s = newGame()
    for (const k of Object.keys(s.res)) s.res[k] = 1000
    s.res.mana = 0
    s.age = 6
    for (const [id, w] of works.entries()) {
      const stock = s.res.culture
      civicCommand(s, 'commission', { id, alternative: true })
      civicCommand(s, 'commission', { id, alternative: true })
      expect(s.res.culture).toBe(stock - w.cost.culture)
      tick(s, workTime(id))
      expect(s.civic.masterpieces).toBe(id + 1)
    }
    civicCommand(s, 'commission', { id: 0 })
    expect(s.civic.work).toBe(-1)
    expect(s.civic.disciplines).toBe(3)
    expect(s.res.mana).toBe(0)
  })
  test('requested cargo is priced at dispatch and credited only once on arrival', () => {
    const s = newGame(),
      c = s.cities[6],
      city = key(c),
      good = request(s, c)
    const q = quote(s, c, good, false)
    const stock = s.res[good]
    for (let i = 0; i < 2; i++) civicCommand(s, 'trade', { city, good, repeat: true })
    expect(s.res[good]).toBe(stock - 10)
    tick(s, q.eta - 1)
    expect(partner(s, c).favor).toBe(10)
    const gold = s.res.gold
    civicCommand(s, 'stop', { city })
    tick(s, 1)
    expect(s.res.gold - gold).toBeCloseTo(q.price + 5 / 60)
    expect(partner(s, c).order).toBeUndefined()
    expect(partner(s, c).trust).toBe(8)
    expect(partner(s, c).favor).toBe(20)
    expect(quote(s, c, good, false).price).toBeLessThan(q.price)
  })
  test('six endorsements require six different independent councils', () => {
    const s = newGame()
    s.res.gold = 600
    s.res.culture = 100
    for (let round = 0; round < 4; round++) {
      for (const c of s.cities.slice(6, 12)) civicCommand(s, 'gift', { city: key(c) })
      tick(s, 90)
    }
    for (const c of s.cities.slice(6, 12)) {
      civicCommand(s, 'endorse', { city: key(c) })
      civicCommand(s, 'endorse', { city: key(c) })
    }
    expect(s.civic.endorsements).toBe(6)
  })
  test('suspended trade holds cargo until recalled or protected by a treaty', () => {
    const s = newGame(),
      c = s.cities[1],
      city = key(c)
    const good = 'iron'
    civicCommand(s, 'trade', { city, good, buying: true })
    const row = partner(s, c),
      price = row.order!.price,
      end = row.order!.end
    const seat = s.army.locations[0]
    seat.assault = 200
    seat.by = c.owner
    tick(s, 5)
    expect(row.order!.end).toBe(end + 5)
    const gold = s.res.gold
    civicCommand(s, 'recall', { city })
    civicCommand(s, 'recall', { city })
    expect(s.res.gold).toBeCloseTo(gold + price)
    seat.assault = 0
    civicCommand(s, 'trade', { city, good })
    seat.assault = 200
    row.favor = 40
    civicCommand(s, 'pact', { city })
    expect(civicPact(s, c.owner)).toBe(true)
    tick(s, end)
    expect(row.order).toBeUndefined()
    seat.assault = 0
    tick(s, 300)
    expect(civicPact(s, c.owner)).toBe(false)
  })
})
