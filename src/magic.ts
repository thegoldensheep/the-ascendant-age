import { createSociety, faithCommand, festival, godName, society, type Society } from './magicFaith'
import { distance, note, own, spend, type Game, type Tile } from './shared'
import {
  commissionNames,
  commissionRewards,
  commissionOfferings,
  effects,
  gods,
  tenets,
  forms,
  targets,
  modifiers,
  schools,
  blessings,
  type Key,
} from './magicLore'

export type Weave = {
  god: number
  echo: number
  form: number
  target: number
  level: number
  duration: number
  modifier: number
}
export const freshWeave: Weave = { god: 0, echo: -1, form: 0, target: 0, level: 1, duration: 60, modifier: 0 }
type Gifts = Partial<Record<Key, number>>
type Aura = { source: string; name: string; until: number; gifts: Gifts }
type Patron = { god: number; favor: number; giftAt: number; auto: boolean }
type Rite = { id: number; run: number; repeat: boolean }
type Pilgrim = Tile & { progress: number; stopped: boolean }
type Memory = {
  society?: Society
  arcane?: number[]
  name: string
  patrons: Patron[]
  tenets: number[]
  instability: number
  congregations: number
  essence: number
  links: Record<string, number>
  rites: Rite | null
  missions: Pilgrim[]
  flocks: Tile[]
  auras: Aura[]
  auto: Weave[]
  book: Weave[]
  reserve: number
  charge: number
  rupture: number
  completed: number
  works: number[]
  quests: number[]
  casts: number
  reformAt: number
  split: number
  councils: number
}
export function magicInit(): any {
  const m: Memory = {
    works: Array(24).fill(0),
    quests: Array(12).fill(0),
    name: '',
    patrons: [],
    tenets: [],
    instability: 0,
    congregations: 0,
    essence: 0,
    links: {},
    rites: null,
    missions: [],
    flocks: [],
    auras: [],
    auto: [],
    book: [],
    reserve: 0,
    charge: 0,
    rupture: 0,
    completed: 0,
    casts: 0,
    reformAt: 0,
    split: -1,
    councils: 0,
  }
  return m
}
export const arts = (s: Game): number[] =>
  Array.from(new Set<number>([...(s.magic.arcane || []), ...s.magic.patrons.map((p: Patron) => p.god)]))
export const mem = (s: Game): Memory => s.magic
export const coord = (p: Tile) => p.x + ',' + p.y
export const same = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y
const index = (i: number, n: number) => Number.isInteger(i) && i >= 0 && i < n
const cap = (n: number) => Math.min(100, Math.max(-100, n))
const add = (g: Gifts, k: Key, n: number) => {
  g[k] = (g[k] || 0) + n
}
export const giftText = (g: Gifts) =>
  Object.entries(g)
    .map(([k, v]) => effects[k as Key] + ' ' + (v >= 0 ? '+' : '') + Math.round(v * 100) + '%')
    .join(' · ')
export const priceText = (cost: Record<string, number>) =>
  Object.entries(cost)
    .map(([k, n]) => n + ' ' + k)
    .join(' · ')
export const patronGift = (p: Patron) => (p.favor < 0 ? p.favor * 0.001 : 0.04 + p.favor * 0.0016)
export function magicBonus(s: Game, key: string) {
  if (!s.magic?.name && !s.magic?.arcane?.length) return 0
  const m = mem(s)
  let value = 0
  for (const t of m.tenets) if (tenets[t][1] === key) value += tenets[t][2]
  for (const p of m.patrons) if (gods[p.god][2] === key) value += patronGift(p)
  for (const tech of s.tech) {
    const b = blessings[schools.indexOf(tech)]
    if (b?.[0] === key) value += b[1]
  }
  let strongest = 0
  for (const a of m.auras) if (a.until > s.sec) strongest = Math.max(strongest, a.gifts[key as Key] || 0)
  return value + strongest
}
export const techGifts = (s: Game) => {
  const g: Gifts = {}
  for (const tech of s.tech) {
    const b = blessings[schools.indexOf(tech)]
    if (b) add(g, b[0], b[1])
  }
  return g
}
export const allGifts = (s: Game) => {
  const g: Gifts = {}
  for (const k of Object.keys(effects) as Key[]) {
    const v = magicBonus(s, k)
    if (v) add(g, k, v)
  }
  return g
}
export const offering = (p: Patron) => ({ [gods[p.god][3]]: gods[p.god][3] === 'iron' ? 3 : 8 })
export const protection = (s: Game) => Number(s.army?.seats || 0) * 0.05
export const flowModes = ['Conduit', 'Distill', 'Reservoir', 'Hallow']
export const sameFaith = (s: Game, p: Tile) => mem(s).flocks.some((c) => same(c, p))
export const shrines = (s: Game) => s.sites.filter((x) => x.kind === 'shrine')
export const flowMode = (s: Game, p: Tile) => mem(s).links[coord(p)] || 0
export function flows(s: Game) {
  const m = mem(s)
  const nodes = shrines(s)
  const range = s.tech.includes('Ley Engineering') ? 4 : 2
  // Flood from the temples in our cities. A temple beyond relay range
  // still produces locally but transmits only half its output.
  const homes = own(s)
  const reached = new Set(nodes.filter((n) => homes.some((t) => distance(t, n) <= range)))
  for (const p of reached)
    for (const n of nodes) if (!reached.has(n) && distance(p, n) <= range) reached.add(n)
  let mana = 0,
    essence = 0,
    stored = 0,
    hallowed = 0,
    capacity = 0
  for (const n of nodes) {
    const factor = n.level * (reached.has(n) ? 1 : 0.5)
    capacity += 20 * factor
    const mode = flowMode(s, n)
    if (mode === 1) essence += factor * 1.5
    else if (mode === 2) {
      stored += factor * 2
      capacity += 40 * factor
    } else if (mode === 3) hallowed += factor * 1.5
    else mana += factor * 2
    essence += 0.25 * factor
  }
  const strife = m.rupture > s.sec ? 0.25 : m.split >= 0 ? 0.65 : 1
  const surge = (s.sky ? 1.3 : 1) * strife
  const divine = (key: Key) => (m.name || m.arcane?.length ? surge * (1 + magicBonus(s, key)) : 0)
  const rate = divine('mana')
  const census = m.name ? society(s).districts : {}
  const households = homes.reduce((v, c) => v + (c.pop * (census[coord(c)]?.share || 0)) / 100, 0)
  const faithful = m.flocks.reduce((v, c) => v + 0.5 + (census[coord(c)]?.conviction ?? 100) / 200, 0)
  const devotion = m.name ? (households * 0.15 + faithful * 0.65 + hallowed) * divine('devotion') : 0
  return {
    nodes,
    reached,
    range,
    mana: mana * rate,
    devotion,
    essence: essence * divine('essence'),
    capacity,
    stored: stored * rate,
    recovery: (m.split >= 0 ? 0.5 : 1) * (1 + magicBonus(s, 'calm')) * 1.5,
  }
}
export const bookID = (w: Weave) =>
  [w.god, w.echo, w.form, w.target, w.level, w.duration, w.modifier].join('/')
export function weaveInfo(s: Game, w: Weave) {
  const m = mem(s)
  const g = gods[w.god],
    echo = gods[w.echo],
    f = forms[w.form],
    t = targets[w.target],
    x = modifiers[w.modifier]
  const favor = m.patrons.find((p) => p.god === w.god)?.favor || 0
  const intensity = 0.06 * w.level * f[3] * t[3] * x[2] * (1 + magicBonus(s, 'might')) * (1 + favor * 0.002)
  const gifts: Gifts = {}
  add(gifts, g[2], intensity)
  if (echo) add(gifts, echo[2], intensity * 0.75)
  add(gifts, f[1], intensity * 0.7)
  add(gifts, t[1], intensity * 0.7)
  if (x[5]) add(gifts, x[5], intensity * 0.7)
  // A composed miracle cannot amplify later spells unboundedly.
  for (const key of Object.keys(gifts) as Key[]) gifts[key] = Math.min(2, gifts[key]!)
  const cost = Math.ceil(
    10 * w.level ** 1.4 * f[2] * t[2] * (w.duration / 60) ** 0.75 * x[1] * (echo ? 1.3 : 1),
  )
  const seconds = Math.max(1, Math.round(w.duration * x[3] * (1 + magicBonus(s, 'duration'))))
  const strain = Math.ceil(w.level * 4 * x[4]) + (echo ? 3 : 0)
  return {
    name: g[1] + (echo ? ' & ' + echo[1] : '') + ' ' + f[0] + ' · ' + t[0],
    cost,
    seconds,
    strain,
    gifts,
  }
}
export function weaveError(s: Game, w: Weave) {
  const has = (id: number) => arts(s).includes(id)
  if (
    !w ||
    !index(w.god, 12) ||
    !has(w.god) ||
    !index(w.target, targets.length) ||
    !index(w.modifier, modifiers.length) ||
    !index(w.form, forms.length) ||
    ![30, 60, 120, 300].includes(w.duration)
  )
    return 'Choose a valid spell.'
  if (w.echo !== -1 && (!index(w.echo, 12) || !has(w.echo) || w.echo === w.god))
    return 'Choose two distinct patrons.'
  if (!index(w.level - 1, Math.min(5, s.age))) return 'Magnitude unlocks with each age.'
  return ''
}
export const until = (s: Game, id: string) =>
  Math.max(0, (mem(s).auras.find((a) => a.source === id)?.until || 0) - s.sec)
function activate(s: Game, source: string, name: string, seconds: number, gifts: Gifts) {
  const m = mem(s)
  m.auras = m.auras.filter((a) => a.source !== source && a.until > s.sec)
  m.auras.push({ source, name, until: s.sec + seconds, gifts })
}
function strain(s: Game, n: number) {
  const m = mem(s)
  m.instability = Math.max(0, Math.min(100, m.instability + n))
  if (m.instability >= 100 && s.sec >= m.rupture) {
    m.rupture = s.sec + 120
    m.instability = 80
    m.auras = []
    note(s, 'A rift dispelled your miracles. Flow falls to 25% for 2 minutes.')
  }
}
export function castError(s: Game, w: Weave, automated = false) {
  const m = mem(s)
  const invalid = weaveError(s, w)
  if (invalid) return invalid
  if (m.rupture > s.sec) return 'The rift blocks spellcasting.'
  const info = weaveInfo(s, w)
  if (automated && m.instability + info.strain >= 75) return 'Waiting for stability.'
  if (s.res.mana < info.cost + (automated ? m.reserve : 0))
    return automated ? 'Waiting for surplus mana.' : 'Insufficient mana.'
  if (until(s, bookID(w))) return 'Already active.'
  return ''
}
function cast(s: Game, w: Weave, automated = false) {
  const err = castError(s, w, automated)
  if (err) return err
  const m = mem(s),
    info = weaveInfo(s, w)
  spend(s, { mana: info.cost })
  activate(s, bookID(w), info.name, info.seconds, info.gifts)
  m.casts++
  strain(s, info.strain)
  return m.rupture > s.sec ? 'Rift opened. All effects ended.' : info.name + ' · ' + info.seconds + 's'
}
export const runes = ['Empty', 'Earth', 'Wind', 'Star', 'Focus']
export function mystery(s: Game, id: number) {
  const d = id % 12,
    g = gods[d],
    high = id >= 12,
    level = high ? 2 : 1
  const patron = mem(s).patrons.find((p) => p.god === d)
  // Eight positions, clockwise from the top left.
  const grid = [0, 0, 0, 0, 4, 0, 0, 0, 0],
    ring = [0, 1, 2, 5, 8, 7, 6, 3]
  for (let i = 0; i < (high ? 6 : 3); i++) grid[ring[(d + i * 3) % 8]] = 1 + ((d + i) % 3)
  const gifts: Gifts = {}
  add(gifts, g[2], (patron ? 0.35 : 0.25) * level)
  add(gifts, gods[(d + (high ? 7 : 5)) % 12][2], 0.15 * level)
  return {
    id,
    d,
    name: g[high ? 5 : 4],
    gift: { mana: level * 12, devotion: level * 6 },
    essence: level * 3,
    patron,
    gifts,
    grid,
    seconds: level * 240,
    strain: level * 7,
    time: level * 60,
    age: high ? 4 : 1,
  }
}
export function riteError(s: Game, id: number) {
  if (!index(id, 24)) return 'Unknown rite.'
  const m = mem(s),
    r = mystery(s, id)
  if (s.age < r.age) return 'Greater rites unlock in age IV.'
  if (m.rupture > s.sec) return 'Rift in progress.'
  if (m.essence < r.essence || s.res.mana < r.gift.mana || s.res.devotion < r.gift.devotion)
    return 'Waiting for offerings.'
  return ''
}
function startRite(s: Game, id: number, repeat: boolean) {
  const err = riteError(s, id)
  if (err) return err
  const m = mem(s),
    r = mystery(s, id)
  m.essence -= r.essence
  spend(s, r.gift)
  m.rites = { id, run: 0, repeat }
  return r.name + ' underway.'
}
export function pilgrimage(s: Game, t: Tile) {
  const m = mem(s)
  const city = s.cities.find((c) => same(c, t))
  const length = m.flocks.reduce((n, c) => Math.min(n, distance(c, t)), 100)
  const seconds = (city?.owner === 0 ? 50 : city?.owner === 6 ? 90 : 150) + length * 10
  const speed = (1 + protection(s)) * (1 + magicBonus(s, 'mission')) * (m.instability >= 75 ? 0.5 : 1)
  const cost = { food: 5 + length, devotion: Math.ceil(seconds / 20) }
  return { cost, seconds, speed }
}
export const missionLimit = (s: Game) => Math.min(s.age + 1, shrines(s).length)
export const activeMissions = (s: Game) => mem(s).missions.filter((p) => !p.stopped)
export function magicTick(s: Game) {
  const m = mem(s)
  if (!m.name && !m.arcane?.length) return
  if (m.name) festival(s, (m.society ??= createSociety(s)))
  m.auras = m.auras.filter((a) => a.until > s.sec)
  if (s.sec % 10 === 0) {
    m.flocks = m.flocks.filter((p) => s.cities.some((c) => same(p, c)))
    m.congregations = m.flocks.length
    m.missions = m.missions.filter((p) => s.cities.some((c) => same(p, c)))
    for (const id of Object.keys(m.links)) if (!shrines(s).some((n) => coord(n) === id)) delete m.links[id]
  }
  const flow = flows(s)
  s.res.devotion += flow.devotion / 60
  s.res.mana += flow.mana / 60
  m.essence += flow.essence / 60
  m.charge = Math.min(flow.capacity, m.charge + flow.stored / 60)
  strain(s, -flow.recovery / 60)
  if (s.sec % 60 === 0) {
    for (const p of m.patrons) {
      p.favor = cap(p.favor - 1)
      if (p.auto && p.favor <= 35 && s.sec >= p.giftAt && spend(s, offering(p))) gift(s, p)
      if (p.favor <= -35 && m.split === -1) {
        m.split = p.god
        note(s, godName(s, p.god) + ' called a schism. Convene a council in Creed.')
      }
    }
  }
  if (m.rites && m.rupture <= s.sec) {
    const job = m.rites,
      r = mystery(s, job.id)
    if (job.run < r.time) {
      job.run += 1 + magicBonus(s, 'ritual')
      if (job.run >= r.time) {
        activate(s, 'rite' + r.id, r.name, r.seconds, r.gifts)
        if (r.patron) r.patron.favor = cap(r.patron.favor + 10)
        m.completed++
        m.works[r.id]++
        note(s, r.name + ' complete. ' + giftText(r.gifts))
        strain(s, r.strain)
        if (!job.repeat) m.rites = null
      }
    } else if (!job.repeat) m.rites = null
    else if (
      until(s, 'rite' + r.id) === 0 &&
      m.instability + r.strain < 75 &&
      s.res.mana - r.gift.mana >= m.reserve
    )
      startRite(s, r.id, true)
  }
  for (const p of activeMissions(s).slice(0, Math.min(s.age + 1, flow.nodes.length))) {
    const route = pilgrimage(s, p)
    p.progress += route.speed / route.seconds
    const b = m.society!
    if (p.progress > 0.6) {
      const phase = Math.min(1, (p.progress - 0.6) / 0.4)
      b.districts[coord(p)] = { share: phase * 50, conviction: phase * 65 }
    }
    if (p.progress >= 1) {
      m.flocks.push({ x: p.x, y: p.y })
      b.tension = Math.min(100, b.tension + 3)
      m.congregations = m.flocks.length
      m.missions.splice(m.missions.indexOf(p), 1)
      note(s, 'A congregation opens in ' + s.cities.find((c) => same(c, p))?.name + '.')
    }
  }
  if (s.sec % 5 === 0) for (const w of m.auto) cast(s, w, true)
}
function gift(s: Game, p: Patron) {
  p.favor = cap(p.favor + Math.round(20 * (1 + magicBonus(s, 'grace'))))
  p.giftAt = s.sec + 60
  // Opposite patrons compete for allegiance.
  const other = mem(s).patrons.find((q) => q.god === (p.god + 6) % 12)
  if (other) other.favor = cap(other.favor - 4)
}
export const newPatronCost = (s: Game) => mem(s).patrons.length * 15
export function commission(s: Game, d: number) {
  const m = mem(s),
    stage = m.quests[d],
    name = commissionNames[d][stage]
  if (stage >= 5) return null
  const age = [1, 1, 2, 3, 4][stage]
  const cost: Record<string, number> = {}
  let label = '',
    current = 0,
    goal = 1
  switch (stage) {
    case 0: {
      const k = gods[d][3]
      cost[k] = k === 'iron' ? 6 : 15
      label = 'Carry an offering to ' + godName(s, d)
      current = Number(s.res[k] >= cost[k])
      break
    }
    case 1:
      label = 'Complete ' + gods[d][4]
      current = m.works[d]
      break
    case 2: {
      const trials: [string, number, number][] = [
        ['Total population', own(s).reduce((n, c) => n + c.pop, 0), 18],
        ['Casts', m.casts, 8],
        ['Stored shrine mana', m.charge, 20],
        ['Linked shrines', flows(s).reached.size, 3],
        ['Active pilgrimages', activeMissions(s).length, 2],
        ['Essence', m.essence, 18],
        ['Congregations', m.congregations, 5],
        [
          'Foreign congregations',
          m.flocks.filter((t) => s.cities.some((c) => same(c, t) && c.owner !== 0)).length,
          4,
        ],
        ['Magic discoveries', s.tech.filter((t) => schools.includes(t)).length, 3],
        ['Active miracles', m.auras.length, 2],
        ['Culture', s.res.culture, 75],
        ['Completed rites', m.completed, 10],
      ]
      ;[label, current, goal] = trials[d]
      break
    }
    case 3: {
      const k = commissionOfferings[d]
      cost[k] = k === 'iron' ? 30 : 60
      label = 'Dedicate a treasury to ' + gods[d][1]
      current = Number(s.res[k] >= cost[k])
      break
    }
    case 4:
      label = 'Complete ' + gods[d][5]
      current = m.works[12 + d]
      break
  }
  const reward: Record<string, number> = { [commissionRewards[d]]: [6, 12, 24, 36, 60][stage] }
  const favor = m.patrons.some((p) => p.god === d) ? 10 : 0
  return {
    name,
    stage,
    age,
    label,
    current,
    goal,
    cost,
    reward,
    favor,
    ready: age <= s.age && current + 1e-8 >= goal,
  }
}
export function magicCommand(s: Game, a: string, p: any): string {
  const m = mem(s)
  const validCreed = (t: number[]) =>
    Array.isArray(t) &&
    t.length >= 2 &&
    t.length <= s.age + 1 &&
    t.every((i) => index(i, 40)) &&
    new Set(t.map((i) => Math.floor(i / 4))).size === t.length
  if (a === 'found' && !m.name) {
    if (
      !index(p?.god, 12) ||
      !validCreed(p?.tenets) ||
      p.tenets.length !== 2 ||
      typeof p.name !== 'string' ||
      !p.name.trim()
    )
      return 'Name a faith and choose two distinct traditions.'
    const c = own(s)[0]
    if (!c) return 'A holy city is needed.'
    if (!spend(s, { devotion: 20 })) return 'Founding needs 20 devotion.'
    m.name = p.name.trim().slice(0, 32)
    m.patrons.push({ god: p.god, favor: 40, giftAt: 0, auto: false })
    m.tenets = p.tenets.slice()
    m.flocks.push({ x: c.x, y: c.y })
    m.congregations = 1
    m.society = createSociety(s, p.design)
    note(s, m.name + ' founded in ' + c.name + ' under ' + godName(s, p.god) + '.')
    return 'Your first congregation has opened.'
  }
  if (!m.name && a === 'academy') {
    const existing = m.arcane || []
    if (!index(p, 12) || existing.includes(p) || existing.length >= s.age) return 'One arcane school per age.'
    if (!spend(s, { knowledge: 8 * (existing.length + 1) })) return 'Need more knowledge.'
    m.arcane = [...existing, p]
    note(s, 'Secular academy · ' + gods[p][1] + ' unlocked.')
    return 'Arcane school opened.'
  }
  if (
    !m.name &&
    (!m.arcane?.length ||
      !['calm', 'cast', 'inscribe', 'auto', 'reserve', 'mode', 'release', 'distill'].includes(a))
  )
    return 'Found a faith first.'
  if (m.name) {
    m.society ??= createSociety(s)
    if (a === 'identity' || a === 'dilemma') return faithCommand(s, a, p)
  }
  switch (a) {
    case 'quest': {
      if (!index(p?.god, 12)) return 'Choose a patron.'
      const q = commission(s, p.god)
      if (!q || q.stage !== p.stage || !q.ready || !spend(s, q.cost)) return 'Quest incomplete.'
      for (const [k, v] of Object.entries(q.reward)) s.res[k] += v
      const patron = m.patrons.find((t) => t.god === p.god)
      if (patron) patron.favor = cap(patron.favor + q.favor)
      m.quests[p.god]++
      note(s, q.name + ' · Received ' + priceText(q.reward) + '.')
      return 'Quest complete.'
    }
    case 'join':
      if (m.patrons.length >= s.age || !index(p, 12) || m.patrons.some((q) => q.god === p))
        return 'One patron per age.'
      if (!spend(s, { devotion: newPatronCost(s) })) return 'Need more devotion.'
      m.patrons.push({ god: p, favor: 25, giftAt: 0, auto: false })
      note(s, gods[p][0] + ' joins ' + m.name + '.')
      return 'Patron welcomed.'
    case 'autoGift':
    case 'gift': {
      const q = m.patrons.find((q) => q.god === p)
      if (!q) return 'Choose an active patron.'
      if (a === 'autoGift') {
        q.auto = !q.auto
        return ''
      }
      if (q.giftAt > s.sec || q.favor === 100) return 'Wait before another offering.'
      if (!spend(s, offering(q))) return 'Not enough goods.'
      gift(s, q)
      return 'Offering accepted.'
    }
    case 'reform':
      if (!validCreed(p) || m.reformAt > s.sec) return 'Choose a valid creed after the cooldown.'
      if (!spend(s, { devotion: 15 })) return 'Need 15 devotion.'
      m.tenets = p.slice()
      m.society!.tension = Math.min(100, m.society!.tension + 12)
      m.reformAt = s.sec + 180
      strain(s, 6)
      return 'New tenets enacted.'
    case 'council': {
      if (m.split < 0) return 'No schism.'
      const patron = m.patrons.find((q) => q.god === m.split)!
      if (p === 'restore') {
        if (!spend(s, { devotion: 10 })) return 'Need 10 devotion.'
        patron.favor = Math.max(patron.favor, 20)
      } else {
        patron.favor = Math.max(patron.favor, 0)
        strain(s, 15)
      }
      m.society!.tension = p === 'restore' ? 10 : 30
      m.split = -1
      m.councils++
      return 'Schism resolved.'
    }
    case 'calm':
      if (!m.instability || !spend(s, { water: 10, [m.name ? 'devotion' : 'knowledge']: 5 }))
        return 'Purification needs water, devotion and instability.'
      strain(s, -20)
      return 'Instability reduced.'
    case 'cast':
      return cast(s, p)
    case 'inscribe':
    case 'auto': {
      const error = weaveError(s, p)
      if (error) return error
      const list = a === 'auto' ? m.auto : m.book
      const i = list.findIndex((w) => bookID(w) === bookID(p))
      if (i !== -1) list.splice(i, 1)
      else {
        if (list.length >= (a === 'auto' ? s.age : 24)) return 'No free slots.'
        list.push({ ...p })
      }
      return ''
    }
    case 'reserve':
      if (index(p, 1001)) m.reserve = p
      return ''
    case 'mode':
      if ((!m.name && p?.mode === 3) || !index(p?.mode, 4) || !shrines(s).some((n) => same(n, p)))
        return 'Shrine not found.'
      m.links[coord(p)] = p.mode
      return ''
    case 'release':
      if (m.charge > 0) {
        s.res.mana += m.charge
        m.charge = 0
      }
      return ''
    case 'distill':
      if (!spend(s, { mana: 8 })) return 'Need 8 mana.'
      m.essence += 3
      return 'Distilled 3 essence.'
    case 'ritual':
      if (m.rites) return 'Finish the current ritual first.'
      if (
        !index(p?.id, 24) ||
        !Array.isArray(p.grid) ||
        mystery(s, p.id).grid.some((v, i) => p.grid[i] !== v)
      )
        return 'Check the glyph positions.'
      return startRite(s, p.id, !!p.repeat)
    case 'repeat':
      if (m.rites) m.rites.repeat = !m.rites.repeat
      return ''
    case 'pilgrim': {
      const c = p && s.cities.find((c) => same(c, p))
      if (!c || sameFaith(s, c)) return 'Choose a new city.'
      const existing = m.missions.find((q) => same(q, c))
      if (existing && !existing.stopped) {
        existing.stopped = true
        return 'Mission paused.'
      }
      if (activeMissions(s).length >= missionLimit(s)) return 'Add a shrine or wait for a free route.'
      if (existing) {
        existing.stopped = false
        return 'Mission resumed.'
      }
      if (!spend(s, pilgrimage(s, c).cost)) return 'Need provisions and devotion.'
      m.missions.push({ x: c.x, y: c.y, progress: 0, stopped: false })
      return 'Pilgrimage begun.'
    }
  }
  return ''
}
