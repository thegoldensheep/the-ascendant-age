import { test, expect } from 'vitest'
import { apply, advance, newGame } from './engine'
import { outposts } from './routes'
import { placeIssue } from './atlas'
const t = { x: 24, y: 14 }
test('expedition, haul, conservation, next shipment to factory, retirement', () => {
  const s = newGame()
  expect(apply(s, 'routes/start', t)).toContain('Survey')
  apply(s, 'map/explore', t)
  advance(s, 100)
  expect(apply(s, 'routes/start', t)).toContain('commissioned')
  const r = outposts(s)[0]
  expect(placeIssue(s, t, 'farm')).toContain('occupied')
  advance(s, 500)
  expect(r.trip?.qty).toBe(8)
  expect(r.total - r.left).toBeLessThanOrEqual(8)
  expect(apply(s, 'routes/abandon', t)).toContain('Wait')
  apply(s, 'routes/goods', t)
  advance(s, 600)
  expect(r.delivered).toBe(8)
  expect(r.trip?.stock).toBe(true)
  const copy = JSON.parse(JSON.stringify(s))
  apply(s, 'routes/pause', t)
  apply(copy, 'routes/pause', t)
  advance(s, 600)
  advance(copy, 600)
  expect(s).toEqual(copy)
  expect(r.delivered).toBe(16)
  expect(apply(s, 'routes/abandon', t)).toContain('recalled')
  expect(apply(s, 'routes/start', t)).toContain('exhausted')
})
