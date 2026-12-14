import { describe, test, expect } from 'vitest'
import { newGame, apply, advance } from './engine'
import { count, distance, type Game } from './shared'
import { terrain } from './geo'
import {
  advances,
  byName,
  commitmentTime,
  disciplines,
  hybrids,
  industryTechs,
  monuments,
  objectives,
  paths,
  planResearch,
  progressTick,
  scorecard,
  technologies,
  templates,
  totalScore,
  winThreshold,
  type ProgressState,
} from './progress'
import { catalogueGroups } from './industryCatalog'
import { schools } from './magicLore'

function seconds(s: Game, n: number) {
  for (let i = 0; i < n; i++) {
    s.sec++
    s.tick = s.sec * 10
    s.age = Math.min(6, 1 + Math.floor(s.sec / 1080))
    progressTick(s)
  }
}
function fixture(index: number) {
  const s = newGame()
  s.age = 6
  s.sec = commitmentTime
  s.tick = s.sec * 10
  const tech = byName.get(paths[index].technology)!
  s.tech = planResearch(s, tech).map((t) => t.name)
  for (const k in s.res) s.res[k] = 10000
  switch (index) {
    case 0:
      s.industry.produced = 3000
      s.sites.push({ x: 25, y: 16, kind: 'workshop', level: 3 })
      s.cities.push(...[0, 1].map((x) => ({ x, y: 1, name: 'Town ' + x, pop: 10, owner: 0 })))
      break
    case 1:
      s.army.seats = 4
      break
    case 2:
      s.magic.congregations = 12
      break
    case 3:
      s.civic.masterpieces = 6
      s.sites.push({ x: 25, y: 16, kind: 'gallery', level: 3 })
      break
    case 4:
      s.civic.endorsements = 6
      break
    case 5:
      s.magic.congregations = 6
      s.army.seats = 2
      s.industry.produced = 1200
      break
  }
  return s
}
describe('Research registry', () => {
  test('unique, reachable and aligned with the specialist systems', () => {
    expect(technologies).toHaveLength(192)
    expect(byName.size).toBe(192)
    expect(new Set(technologies.map((t) => t.id)).size).toBe(192)
    expect(industryTechs).toEqual(catalogueGroups.slice(1).map(([name]) => name))
    expect(technologies.filter((t) => t.discipline === 'Magic').map((t) => t.name)).toEqual(schools)
    const s = newGame()
    for (const t of technologies) {
      const path = planResearch(s, t)
      expect(path).toHaveLength(t.age)
      expect(
        path.every(
          (a, i) =>
            a.discipline === t.discipline && a.age === i + 1 && a.rate > 0 && s.res[a.resource] !== undefined,
        ),
      ).toBe(true)
    }
  })
  test('atomic spending, prerequisites and pause-friendly immediate commands', () => {
    const s = newGame()
    apply(s, 'progress/study', 'Industrial Ascension')
    expect(s.tech.length).toBe(0)
    apply(s, 'progress/study', 'Mining')
    expect(s.res.knowledge).toBe(2)
    apply(s, 'progress/study', 'Mining')
    apply(s, 'progress/study', 'Masonry')
    expect(s.tech).toEqual(['Mining'])
    expect(s.res.knowledge).toBe(2)
    const iron = s.res.iron
    seconds(s, 60)
    expect(s.res.iron).toBe(iron + 1)
    expect(s.res.mana).toBe(20)
  })
  test('queue routes can cross age boundaries, canceled prerequisites remove dependents', () => {
    const s = newGame()
    s.res.knowledge = 9999
    apply(s, 'progress/plan', 'Industrial Ascension')
    expect(s.progress.queue).toHaveLength(6)
    apply(s, 'progress/queue', 'Basic Channeling')
    apply(s, 'progress/remove', 'Waterpower')
    expect(s.progress.queue).toEqual(['Mining', 'Basic Channeling'])
    apply(s, 'progress/plan', 'Industrial Ascension')
    seconds(s, 120)
    expect(s.tech).toEqual(['Mining', 'Basic Channeling'])
    expect(s.res.mana).toBe(20)
    seconds(s, 5281)
    expect(s.tech).toContain('Industrial Ascension')
    expect(s.progress.queue).toHaveLength(0)
  })
  test('hybrid exchanges never break reserves, including multiple trades against the same stock', () => {
    const s = newGame()
    expect(hybrids.length).toBe(36)
    s.tech = ['Mining', 'Spirit Communion']
    s.res.knowledge = 200
    s.res.mana = 27
    s.magic.name = 'Dawn'
    apply(s, 'progress/hybrid', 0)
    apply(s, 'progress/hybrid', 1)
    seconds(s, 60)
    expect(s.res.mana).toBe(25)
    expect(s.res.iron).toBe(25)
    seconds(s, 60)
    expect(s.res.iron).toBe(25)
  })
})
describe('Victory and realms', () => {
  test('all paths can win and require a full commitment', () => {
    for (let i = 0; i < paths.length; i++) {
      const s = fixture(i)
      expect(objectives(s, i).length).toBeGreaterThanOrEqual(2)
      s.sec = commitmentTime - 1
      apply(s, 'progress/commit', i)
      expect(s.progress.active).toBe(-1)
      s.sec++
      apply(s, 'progress/commit', i)
      seconds(s, winThreshold - 1)
      expect(s.progress.winner).toBe('')
      seconds(s, 1)
      expect(s.progress.winner).toBe(s.name)
      expect(s.progress.outcome).toBe(paths[i].name)
    }
  })
  test('interruptions decay by half a second, with no double payment on resumption', () => {
    const s = fixture(1)
    apply(s, 'progress/commit', 1)
    seconds(s, 30)
    s.army.seats = 3
    seconds(s, 8)
    expect(s.progress.seconds[1]).toBe(26)
    s.army.seats = 4
    seconds(s, 30)
    expect(s.progress.seconds[1]).toBe(56)
    expect(s.res.food).toBe(9992)
    s.res.gold = 0
    seconds(s, 1)
    expect(s.progress.stalled).toBe('Missing upkeep')
    expect(s.res.food).toBe(9992)
  })
  test('simultaneous winners share victory, and scores freeze during endless play', () => {
    const s = fixture(2)
    apply(s, 'progress/commit', 2)
    const r = s.progress.rivals[0]
    r.path = 3
    r.seconds = 479
    r.research = 60
    r.score = 500
    r.start = 5400
    s.progress.seconds[2] = 479
    seconds(s, 1)
    expect(s.progress.winner).toBe(s.name + ' & ' + r.name)
    const final = JSON.stringify(s.progress.results)
    s.civic.endorsements = 6
    seconds(s, 7210)
    expect(JSON.stringify(s.progress.results)).toBe(final)
  })
  test('score verdict correct when rivals delayed past 120 and shared cap is 1000', () => {
    const s = fixture(0)
    const p = s.progress as ProgressState
    p.rivals.forEach((r) => (r.start = 7500))
    s.cities.push(...[0, 1].map((x) => ({ x, y: 3, name: 'Town ' + x, pop: 60, owner: 0 })))
    s.sites.push({ x: 1, y: 7, kind: 'well', level: 36 })
    s.army.seats = 7
    s.magic.congregations = 16
    s.civic.masterpieces = 6
    s.civic.endorsements = 9
    s.tech = technologies.slice(0, 65).map((t) => t.name)
    expect(totalScore(s)).toBe(1000)
    expect(Object.values(scorecard(s)).reduce((a, b) => a + b, 0)).toBe(1000)
    seconds(s, 1800)
    expect(p.winner).toBe(s.name)
    expect(p.outcome).toContain('Final score')
  })
  test('AI expansion does not overlap cities or the sea and preserves player domain', () => {
    const s = newGame()
    const home = s.cities[0]
    seconds(s, 5400)
    const p = s.progress as ProgressState
    expect(s.cities.length).toBeGreaterThan(15)
    for (const c of s.cities.slice(15)) {
      expect(terrain(c)).not.toBe('Sea')
      expect(distance(c, home)).toBeGreaterThan(6)
      expect(s.cities.every((other) => other === c || distance(c, other) >= 3)).toBe(true)
    }
    expect(p.rivals.every((r) => r.research > 45 && r.score > 0)).toBe(true)
    expect(p.winner).toBe('')
    seconds(s, 1800)
    expect(p.winner).toBeTruthy()
  })
  test('realm resources paid, orders honored and developments survive round trips', () => {
    const s = fixture(3)
    expect(count(s, 'gallery')).toBe(3)
    expect(templates).toHaveLength(12)
    expect(monuments).toHaveLength(15)
    expect(advances).toHaveLength(20)
    apply(s, 'progress/gate', 0)
    expect(s.progress.realms.length).toBe(0)
    apply(s, 'progress/commit', 3)
    seconds(s, 480)
    apply(s, 'progress/gate', 0)
    apply(s, 'progress/monument', 0)
    apply(s, 'progress/monument', 0)
    expect(s.progress.monuments).toHaveLength(1)
    const copy = JSON.parse(JSON.stringify(s))
    seconds(copy, 1200)
    seconds(s, 1200)
    expect(s).toEqual(copy)
    const delivered = s.progress.realms[0].delivered
    expect(delivered).toBeGreaterThan(0)
    apply(s, 'progress/toggle', 0)
    seconds(s, 60)
    expect(s.progress.realms[0].delivered).toBe(delivered)
    expect(s.progress.challenge).toBeTruthy()
    apply(s, 'progress/respond')
    expect(s.progress.challenge).toBeNull()
  })
  test('real economy supports specialization queue at minute 90', () => {
    const s = newGame()
    apply(s, 'progress/plan', 'Cultural Ascension')
    advance(s, 54010)
    expect(s.age).toBe(6)
    expect(s.tech).toHaveLength(6)
    expect(s.tech.every((name) => byName.get(name)?.discipline === disciplines[4])).toBe(true)
    expect(s.tech).toContain('Cultural Ascension')
  })
})
