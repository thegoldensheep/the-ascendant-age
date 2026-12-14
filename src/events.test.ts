import { describe, expect, test } from 'vitest'
import { newGame } from './engine'
import { events, eventsCommand, eventsTick, eventIndex, eventView, scenarios, seasons } from './events'
import type { Game } from './shared'

function tick(s: Game, seconds: number) {
  for (let i = 0; i < seconds; i++) {
    s.sec++
    s.tick += 10
    eventsTick(s)
  }
}
function order(s: Game) {
  return { event: s.atlas.event, started: s.atlas.started, phase: eventView(s).phase }
}

describe('Regional events', () => {
  test('108 unique titles, complete seasonal cycle and payable responses', () => {
    expect(events).toHaveLength(108)
    expect(new Set(events.map(([title]) => title)).size).toBe(108)
    expect(new Set(Array.from({ length: 108 }, (_, i) => eventIndex(-19, i))).size).toBe(108)
    const source = newGame()
    for (let id = 0; id < events.length; id++) {
      const s = structuredClone(source)
      s.age = 6
      for (const k of Object.keys(s.res)) s.res[k] = 1000
      s.atlas.event = id
      const v = eventView(s)
      expect(v.season).toBe(seasons[Math.floor(id / scenarios.length)])
      expect(v.seconds).toBe(180)
      const result = eventsCommand(s, 'aid', order(s))
      expect(result).toBe('Council response accepted')
      expect(s.atlas.eventsWon).toBe(1)
      expect(s.atlas.event).toBe(-1)
      expect(Object.values(s.res).every((n) => n >= 0 && Number.isFinite(n))).toBe(true)
    }
  })

  test('local services answer a threat once and pay three dividends through a saved game', () => {
    const s = newGame(0)
    tick(s, 180)
    const v = eventView(s)
    expect(v.eligible).toBe(true)
    const answer = order(s)
    expect(eventsCommand(s, 'local', answer)).toBe('Council response accepted')
    const stock = s.res[v.season.gift]
    eventsCommand(s, 'aid', answer)
    expect(s.atlas.eventsWon).toBe(1)
    tick(s, 59)
    expect(s.res[v.season.gift]).toBe(stock)
    const saved = JSON.parse(JSON.stringify(s))
    tick(s, 125)
    tick(saved, 125)
    expect(saved).toEqual(s)
    expect(s.res[v.season.gift]).toBe(stock + v.dividend * 3)
  })

  test('a local site halves exposure and a timely response restores all stranded goods once', () => {
    const s = newGame(0)
    s.res.wood = 50
    tick(s, 180)
    const expired = order(s)
    expect(eventView(s).risk).toBe(12)
    s.sites.push({ kind: 'well', level: 1, x: 24, y: 15 })
    expect(eventView(s).risk).toBe(6)
    tick(s, 180)
    expect(s.res.wood).toBe(44)
    expect(eventsCommand(s, 'local', expired)).toBe('The situation has changed')
    expect(s.res.wood).toBe(44)
    const current = order(s)
    eventsCommand(s, 'recover', current)
    eventsCommand(s, 'recover', current)
    expect(s.res.wood).toBe(50)
    expect(s.atlas.eventsWon).toBe(1)
  })

  test('a timeout grants exactly one partial recovery before the next warning', () => {
    const s = newGame(0)
    s.res.wood = 50
    tick(s, 180)
    const first = s.atlas.event
    tick(s, 359)
    expect(s.res.wood).toBe(38)
    expect(s.log[0]).toContain('30 seconds')
    tick(s, 1)
    expect(s.res.wood).toBe(44)
    expect(s.atlas.event).not.toBe(first)
    expect(s.atlas.started).toBe(540)
    expect(eventView(s).phase).toBe('warning')
    expect(s.atlas.eventsWon).toBe(0)
  })

  test('insufficient funds leave the request open and missed opportunities award 5 gold', () => {
    const s = newGame(2)
    s.res.wood = 0
    tick(s, 180)
    const before = JSON.stringify(s)
    eventsCommand(s, 'local', order(s))
    eventsCommand(s, 'aid', order(s))
    expect(JSON.stringify(s)).toBe(before)
    const gold = s.res.gold
    tick(s, 180)
    expect(s.res.gold).toBe(gold + 5)
    expect(s.atlas.event).toBe(-1)
  })

  test('idle game cycles into endless play without emptying the treasury', () => {
    const s = newGame(5)
    tick(s, 108 * 360 + 180)
    expect(s.atlas.event).toBe(eventIndex(s.seed, 0))
    expect(seasons.every(({ atRisk }) => s.res[atRisk] > 0 && Number.isFinite(s.res[atRisk]))).toBe(true)
  })
})
