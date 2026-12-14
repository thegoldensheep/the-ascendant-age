import { expect, test } from 'vitest'
import { advance, newGame, apply } from './engine'
import { worldChart, center, border, reach, effects } from './progressWorld'
import { realmFlows, templates } from './progress'

function endless() {
  const s = newGame()
  s.progress.winner = s.name
  for (const k in s.res) s.res[k] = 10000
  apply(s, 'progress/gate', 0)
  return s
}
test('each gate has one remote landmark with reachable resources for its objective', () => {
  for (let type = 0; type < templates.length; type++) {
    const b = worldChart(9, 0, type)
    expect(b.tiles).toHaveLength(19)
    expect(b.tiles[center]).toBe(4)
    expect(b.tiles.filter((t) => t === 3)).toHaveLength(1)
    expect(border[center]).not.toContain(b.tiles.indexOf(3))
    for (let terrain = 0; terrain <= 2; terrain++)
      expect(b.tiles.filter((t) => t === terrain).length).toBeGreaterThan(4)
    expect(b).toEqual(worldChart(9, 0, type))
    expect(b.tiles).not.toEqual(worldChart(9, 1, type).tiles)
  }
})
test('legacy gate keeps its economy, pays for every survey once, and can resume during travel', () => {
  const s = endless(),
    r = s.progress.realms[0]
  const order = (hex: number, action: string) => apply(s, 'progress/island', { hex, action, realm: 0 })
  delete r.frontier
  r.level = 4
  const original = realmFlows(s.progress, r)
  const food = s.res.food
  order(0, 'explore')
  expect(s.res.food).toBe(food)
  const spot = border[center][0]
  order(spot, 'explore')
  order(spot, 'explore')
  expect(s.res.food).toBe(food - 8)
  order(spot, 'outpost')
  expect(r.level).toBe(4)
  advance(s, 83)
  const copy = JSON.parse(JSON.stringify(s))
  advance(s, 37)
  advance(copy, 37)
  expect(s).toEqual(copy)
  expect(r.frontier.surveyed).toContain(spot)
  expect(realmFlows(s.progress, r)).toEqual(original)
  order(spot, 'outpost')
  order(spot, 'outpost')
  expect(r.level).toBe(5)
  expect(effects(r).rate).toBe(3)
  order(spot, 'clear')
  order(spot, 'clear')
  expect(r.level).toBe(4)
})
test('survey, develop, repair and run an island economy. Pausing a route relieves strain.', () => {
  const s = endless(),
    r = s.progress.realms[0],
    b = r.frontier
  const order = (hex: number, action: string) => apply(s, 'progress/island', { hex, action, realm: 0 })
  while (b.surveyed.length < 19) {
    const target = b.tiles.findIndex((_: number, i: number) => !b.surveyed.includes(i) && reach(b, i))
    expect(target).toBeGreaterThanOrEqual(0)
    order(target, 'explore')
    advance(s, 120)
  }
  const ruins = b.tiles.indexOf(3)
  order(ruins, 'monument')
  expect(effects(r).restored).toBe(false)
  const groves = b.surveyed.filter((i: number) => b.tiles[i] === 0)
  order(groves[0], 'depot')
  order(groves[1], 'depot')
  const before = realmFlows(s.progress, r)
  order(ruins, 'monument')
  order(ruins, 'clear')
  expect(effects(r).restored).toBe(true)
  const after = realmFlows(s.progress, r)
  expect(after.output.wood).toBe(before.output.wood * 1.5)
  expect(after.input.stone).toBeGreaterThanOrEqual(1)
  b.tiles.forEach((kind: number, i: number) => {
    if (kind === 1) order(i, 'mill')
  })
  for (let i = 0; i < 10; i++) {
    advance(s, 600)
  }
  const low = realmFlows(s.progress, r).output.wood
  expect(b.strain).toBeGreaterThanOrEqual(70)
  apply(s, 'progress/toggle', 0)
  const saved = r.delivered
  for (let i = 0; i < 8; i++) {
    advance(s, 600)
  }
  expect(r.delivered).toBe(saved)
  expect(realmFlows(s.progress, r).output.wood).toBeGreaterThan(low)
})
