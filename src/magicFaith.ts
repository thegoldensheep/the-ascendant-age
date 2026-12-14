import { note, spend, type City, type Game, type Tile } from './shared'
import { gods } from './magicLore'

export const holidays = [
  ['First dawn', '+6 devotion', 'devotion', 6, 120],
  ['Lantern vigil', '−12 tension', 'tension', 12, 300],
  ['Starfall', '+8 mana', 'mana', 8, 420],
] as const
export const dilemmas = [
  [
    'The borrowed bell',
    'A neighboring faith asks to share the bell tower.',
    'Build a second tower',
    'stone',
    'Reserve it for worship',
    'devotion',
  ],
  [
    'The bread line',
    'The granary council asks to feed pilgrims of all traditions.',
    'Open the granary',
    'food',
    'Serve the initiated',
    'gold',
  ],
  [
    'Script in exile',
    'Foreign teachers arrive with a rival translation.',
    'Sponsor their school',
    'knowledge',
    'Canonize our texts',
    'culture',
  ],
  [
    'Festival of sparks',
    'The guilds want an open holiday during the busiest week.',
    'Pay the guilds',
    'gold',
    'Bless the workshops',
    'iron',
  ],
  [
    'Water at the gate',
    'Travelers ask to bathe in the cloistered spring.',
    'Fill the public baths',
    'water',
    'Guard the spring',
    'mana',
  ],
  [
    'A second altar',
    'A splinter group seeks its own place of worship.',
    'Raise a chapel',
    'wood',
    'Unify the altars',
    'devotion',
  ],
] as const
type District = { share: number; conviction: number }
export type Society = {
  emblem: number
  tint: number
  day: number
  names: Record<number, string>
  districts: Record<string, District>
  tension: number
  issue: number
  next: number
  holyAt: number
}
export type Design = Pick<Society, 'emblem' | 'tint' | 'day' | 'names'>
const coord = (p: Tile) => p.x + ',' + p.y
const valid = (n: number, max: number) => Number.isInteger(n) && n >= 0 && n < max
const clip = (n: number) => Math.max(0, Math.min(100, n))
export const holyDelay = (s: Game, day: number) => (holidays[day][4] - (s.sec % 540) + 540) % 540 || 540
export function createSociety(s: Game, d?: Design): Society {
  const emblem = d && valid(d.emblem, 12) ? d.emblem : s.magic.patrons[0]?.god || 0
  const tint = d && valid(d.tint, 12) ? d.tint : 6
  const day = d && valid(d.day, 3) ? d.day : 0
  const names: Record<number, string> = {}
  for (const { god } of s.magic.patrons) {
    const n = d?.names?.[god]
    if (typeof n === 'string' && n.trim()) names[god] = n.trim().slice(0, 22)
  }
  const districts: Record<string, District> = {}
  for (const c of s.magic.flocks) districts[coord(c)] = { share: 100, conviction: 100 }
  return {
    emblem,
    tint,
    day,
    names,
    districts,
    tension: 0,
    issue: -1,
    next: s.sec + 480,
    holyAt: s.sec + holyDelay(s, day),
  }
}
export const society = (s: Game): Society => s.magic.society ?? createSociety(s)
export const godName = (s: Game, i: number) => s.magic.society?.names[i] || gods[i][0]
export function district(s: Game, c: City) {
  const record = society(s).districts[coord(c)]
  const share = record?.share || 0
  const faithful = Math.min(c.pop, Math.round((c.pop * share) / 100))
  const conviction = record?.conviction || 0
  const sect = s.magic.split >= 0 ? Math.round(faithful * (1 - conviction / 100) * 0.65) : 0
  return { faithful, locals: c.pop - faithful, sect, conviction, share }
}
export function festival(s: Game, b: Society) {
  if (s.sec >= b.holyAt) {
    const [name, , k, n] = holidays[b.day]
    if (k === 'tension') b.tension = clip(b.tension - n)
    else s.res[k] += n
    b.holyAt = s.sec + 540
    note(s, name + ' · ' + holidays[b.day][1])
  }
  if (s.sec >= b.next && b.issue === -1) {
    b.issue = Math.abs(s.seed + Math.floor(s.sec / 540)) % dilemmas.length
    note(s, dilemmas[b.issue][0] + ' · A dilemma awaits in Creed.')
  }
  if (s.sec % 60 !== 0) return
  const m = s.magic
  const prior = b.tension
  b.tension = clip(b.tension + (m.instability >= 75 ? 3 : -1))
  if (Math.max(prior, b.tension) >= 75 && m.split < 0) {
    const rows = [...m.patrons].sort((a, b) => a.favor - b.favor)
    m.split = rows[0].god
    note(s, 'Tension sparked a schism under ' + godName(s, m.split) + '. Open Creed.')
  }
  for (const t of m.flocks) {
    const key = coord(t)
    const r = (b.districts[key] ??= { share: 100, conviction: 100 })
    const shift = m.split >= 0 ? -3 : Math.max(prior, b.tension) >= 50 ? -1 : 3
    r.conviction = clip(r.conviction + shift)
    r.share = Math.min(100, Math.max(50, r.share + (r.conviction >= 50 ? 4 : -2)))
  }
}
export function faithCommand(s: Game, a: string, p: any) {
  const b: Society = (s.magic.society ??= createSociety(s))
  if (a === 'identity') {
    if (!p || typeof p !== 'object') return 'Choose an emblem.'
    const { emblem, tint, day, names } = createSociety(s, p)
    if (day !== b.day) {
      const proposed = s.sec + holyDelay(s, day)
      b.holyAt = proposed + Math.max(0, Math.ceil((b.holyAt - proposed) / 540)) * 540
    }
    Object.assign(b, { emblem, tint, day, names })
    return 'Tradition updated.'
  }
  if (a === 'dilemma') {
    const q = dilemmas[b.issue]
    if (!q || p?.id !== b.issue || ![0, 1].includes(p.choice)) return 'No matching dilemma.'
    if (p.choice === 0) {
      if (!spend(s, { [q[3]]: 12 })) return 'Need 12 ' + q[3] + '.'
      b.tension = clip(b.tension - 18)
      for (const d of Object.values(b.districts)) d.conviction = clip(d.conviction + 12)
    } else {
      s.res[q[5]] += 24
      b.tension = clip(b.tension + 24)
      for (const d of Object.values(b.districts)) d.conviction = clip(d.conviction - 6)
    }
    note(s, q[0] + ' · ' + q[p.choice === 0 ? 2 : 4])
    b.issue = -1
    b.next = s.sec + 540
    return 'Council decision recorded.'
  }
  return ''
}
