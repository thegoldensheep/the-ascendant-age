import { describe, test, expect } from 'vitest'
import { newGame, advance, apply } from './engine'
import { cities } from './geo'
import { distance } from './shared'
describe('The Ascendant Age', () => {
  test('seeds are playable', () => {
    for (let i = 0; i < 60; i++) {
      const cs = cities(i)
      expect(cs).toHaveLength(15)
      expect(cs.slice(1, 6).every((t) => distance(cs[0], t) >= 9)).toBe(true)
    }
  })
  test('worker checkpoints remain identical during travel', () => {
    const s = newGame()
    apply(s, 'map/explore', { x: 20, y: 16 })
    advance(s, 19)
    const copy = JSON.parse(JSON.stringify(s))
    advance(s, 5000)
    advance(copy, 36)
    advance(copy, 4964)
    expect(s).toEqual(copy)
    expect(s.atlas.seen).toContain(788)
  })
  test('no double spend or double refunds', () => {
    const s = newGame()
    const p = { x: 24, y: 15, kind: 'farm' }
    apply(s, 'map/build', p)
    apply(s, 'map/build', p)
    expect(s.res.wood).toBe(60)
    apply(s, 'map/demolish', p)
    apply(s, 'map/demolish', p)
    expect(s.res.wood).toBe(65)
  })
  test('full length idle match, recovery and endless', () => {
    const s = newGame()
    advance(s, 36000)
    expect(s.age).toBe(4)
    const copy = JSON.parse(JSON.stringify(s))
    advance(s, 36000)
    advance(copy, 36000)
    expect(s.age).toEqual(6)
    expect(s.progress.winner).toBeTruthy()
    expect(s).toEqual(copy)
    for (const r of Object.values(s.res)) {
      expect(Number.isFinite(r)).toBe(true)
      expect(r).toBeGreaterThanOrEqual(0)
    }
    advance(s, 1200)
    expect(s.sec).toBe(7320)
  }, 20000)
})
test('new-world presets change the opening and keep repeatable schedules', () => {
  const story = newGame(41, 0, false),
    normal = newGame(41),
    expert = newGame(41, 3, false)
  expect(Object.keys(story.industry.city['24,16'])).toHaveLength(0)
  expect(expert.progress.rivals[1].start).toEqual(normal.progress.rivals[1].start - 360)
  expect(story.res.food).toBe(normal.res.food * 2)
  expect(story.progress.rivals[0].start).toBeGreaterThan(7200)
})
