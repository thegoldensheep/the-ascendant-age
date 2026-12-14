import { scenario } from './scenario'
import { eventsCommand, eventsTick } from './events'
import { routesTick, routesCommand } from './routes'
import { armyCommand, armyInit, armyTick } from './army'
import { civicCommand, civicInit, civicTick } from './civic'
import { progressCommand, progressInit, progressTick, ensureRivals } from './progress'
import { magicCommand, magicInit, magicTick } from './magic'
import { industryCommand, industryInit, industryTick } from './industry'
import { heritageCommand, heritageInit, heritageTick } from './heritage'
import { ages, plots, costOf, placeIssue, labels } from './atlas'
import { cities, ruins, loot, equal, inside } from './geo'
import { distance, spend, own, note, type Game, type Tile } from './shared'
export function newGame(seed = 27451, difficulty = 2, workshop = true): Game {
  const s: Game = {
    name: 'The Dawnlands',
    seed,
    tick: 0,
    sec: 0,
    age: 1,
    sky: false,
    cities: cities(seed),
    sites: [
      { x: 22, y: 15, kind: 'farm', level: 1 },
      { x: 22, y: 17, kind: 'lumber', level: 1 },
      { x: 25, y: 17, kind: 'mine', level: 1 },
      { x: 25, y: 15, kind: 'shrine', level: 1 },
    ],
    res: {
      food: 90,
      water: 100,
      wood: 70,
      stone: 50,
      iron: 20,
      gold: 60,
      mana: 20,
      devotion: 20,
      knowledge: 10,
      culture: 0,
    },
    tech: [],
    log: [],
    atlas: { seen: [], expeditions: [], event: -1, eventsWon: 0, started: 0, builds: 0 },
    civic: civicInit(),
    industry: industryInit(),
    magic: magicInit(),
    army: armyInit(),
    progress: progressInit(),
    heritage: heritageInit(),
  }
  ensureRivals(s)
  scenario(s, difficulty, workshop)
  s.atlas.trend = [{ ...s.res }]
  note(s, 'Aurelia is founded. Select a hex to survey the valley or open Build to expand.')
  return s
}
const modules: Record<string, (s: Game, a: string, p: any) => string> = {
  events: eventsCommand,
  routes: routesCommand,
  army: armyCommand,
  civic: civicCommand,
  magic: magicCommand,
  industry: industryCommand,
  progress: progressCommand,
  heritage: heritageCommand,
}
export function apply(s: Game, type: string, p: any = {}) {
  const [m, a] = type.split('/')
  if (Object.hasOwn(modules, m)) return modules[m](s, a, p)
  if (m !== 'map') return 'Unknown action'
  const { x, y, kind } = p
  const site = s.sites.find((t) => equal(t, p))
  switch (a) {
    case 'build': {
      const error = placeIssue(s, p, kind)
      if (error) return error
      if (!spend(s, costOf(kind))) return 'More supplies needed'
      if (kind === 'city') {
        const name = (
          String(p.name || '').trim() ||
          ['Highgarden', 'Mistfall', 'Ravenna', 'Aether Bay', 'Silverspring', 'Oakwatch', 'New Dawn'][
            own(s).length - 1
          ] ||
          'Colony ' + own(s).length
        ).slice(0, 22)
        s.cities.push({ name, x, y, pop: 6, owner: 0 })
        note(s, name + ' joins the realm.')
      } else s.sites.push({ kind, x, y, level: 1 })
      s.atlas.builds++
      return plots[kind].name + ' built'
    }
    case 'upgrade': {
      if (!site || site.level >= s.age + 2) return 'Maximum level for this age'
      if (!spend(s, costOf(site.kind, site.level + 1))) return 'More supplies needed'
      site.level++
      return plots[site.kind].name + ' reached level ' + site.level
    }
    case 'demolish': {
      if (!site) return 'No building here'
      for (let i = 1; i <= site.level; i++)
        for (const [key, value] of Object.entries(costOf(site.kind, i))) s.res[key] += Math.floor(value * 0.5)
      s.sites.splice(s.sites.indexOf(site), 1)
      return 'Site cleared · materials salvaged'
    }
    case 'explore': {
      if (!inside(p) || s.atlas.seen.includes(x + y * 48) || s.atlas.expeditions.some((t) => equal(t, p)))
        return 'Already surveyed or underway'
      if (s.atlas.expeditions.length >= s.age + 1) return 'All survey crews are away'
      if (!spend(s, { food: 3 })) return 'Need 3 food for the expedition'
      s.atlas.expeditions.push({ x, y, due: s.sec + surveyTime(s, p) })
      return 'Expedition dispatched'
    }
  }
  return ''
}
export function surveyTime(s: Game, p: Tile) {
  return (
    4 + Math.min(...own(s).map((t) => distance(t, p))) * (s.tech.includes('Exploration Doctrine') ? 1 : 2)
  )
}
function resolveWorld(s: Game) {
  const age = Math.min(6, 1 + Math.floor(s.sec / 1080)),
    sky = s.sec % 540 >= 360
  if (age !== s.age) note(s, 'The Great Turning · ' + ages[age - 1] + ' begins.')
  if (s.sky !== sky)
    note(s, sky ? 'Skytide · Mana generation rises by 30%.' : 'Groundtide · The valley is calm again.')
  s.age = age
  s.sky = sky
  eventsTick(s)
  const a = s.atlas
  for (let i = a.expeditions.length - 1; i >= 0; i--) {
    const t = a.expeditions[i]
    if (t.due > s.sec) continue
    a.seen.push(t.x + t.y * 48)
    const { key, value } = loot(t, s.seed)
    const ruin = ruins.some((r) => equal(r, t))
    const n = value * (ruin ? 3 : 1)
    s.res[key] += n
    if (ruin) s.res.culture += 15
    note(s, 'Survey ' + t.x + ', ' + t.y + ' · +' + n + ' ' + labels[key] + (ruin ? ' and +15 culture' : ''))
    a.expeditions.splice(i, 1)
  }
}
export function advance(s: Game, n: number) {
  const end = s.tick + n
  while (s.tick < end) {
    s.tick = Math.min(end, (s.sec + 1) * 10)
    if (s.tick % 10) break
    s.sec++
    resolveWorld(s)
    routesTick(s)
    industryTick(s)
    magicTick(s)
    civicTick(s)
    heritageTick(s)
    armyTick(s)
    progressTick(s)
    if (s.sec % 30 === 0) {
      const data = (s.atlas.trend ??= [])
      data.push({ ...s.res })
      if (data.length > 241) data.shift()
    }
  }
}
