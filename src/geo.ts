import { distance, seats, type Tile, type City } from './shared'
import colors from './terrain.json'
export const dx = 112,
  dy = 95
export const point = (p: Tile) => ({ x: (p.x - 24 + 0.5 * (p.y & 1)) * dx, y: (p.y - 16) * dy })
export const equal = (a: Tile, b: Tile) => a.x === b.x && a.y === b.y
export function tileAt(x: number, y: number) {
  let best = Infinity,
    t = { x: 0, y: 0 }
  for (let j = Math.round(y / dy) - 1; j <= Math.round(y / dy) + 1; j++) {
    const i = Math.round(x / dx - (j & 1) * 0.5)
    const d = Math.hypot(x - (i + (j & 1) * 0.5) * dx, y - j * dy)
    if (d < best) {
      best = d
      t = { x: i + 24, y: j + 16 }
    }
  }
  return t
}
export const inside = (p: Tile) =>
  Number.isInteger(p.x) && Number.isInteger(p.y) && p.x >= 0 && p.x < 48 && p.y >= 0 && p.y < 32
export const allTiles = Array.from({ length: 48 * 32 }, (_, i) => ({ x: i % 48, y: Math.floor(i / 48) }))
export const origin = { x: 24, y: 16 }
export function terrain(t: Tile) {
  const [r, g, b] = colors[t.x + t.y * 48] || [0, 0, 255]
  if (distance(t, origin) < 3) return g < 100 ? 'Forest' : 'Heartland'
  if (b > r * 1.38 && b > g * 0.96 && g > r * 1.3) return 'Sea'
  if (b > r * 1.22 && g > r * 1.6) return 'Riverlands'
  if (b > 150 && r > 130) return 'Snow peaks'
  if (r > g * 1.12 && r > 140) return 'Desert'
  if (g < 100 && g < r * 1.15) return 'Highlands'
  if (g < 114) return 'Pine forest'
  if (r < g * 0.65) return 'Woodlands'
  return 'Grassland'
}
export function rng(n: number) {
  let u = n >>> 0
  return () => {
    u = (Math.imul(u, 1664525) + 1013904223) >>> 0
    return u / 4294967296
  }
}
function landmarks() {
  const random = rng(2938),
    a: Tile[] = [
      { x: 20, y: 16 },
      { x: 28, y: 14 },
      { x: 24, y: 20 },
    ]
  for (let i = 0; i < 1000 && a.length < 30; i++) {
    const t = allTiles[Math.floor(random() * 1536)]
    if (
      terrain(t) !== 'Sea' &&
      distance(t, origin) > 6 &&
      a.every((p) => distance(p, t) > 2) &&
      !seats.some((p) => equal(p, t))
    )
      a.push(t)
  }
  return a
}
export const ruins = landmarks()
export function cities(seed: number) {
  const rand = rng(seed)
  const list: City[] = [{ ...origin, name: 'Aurelia', owner: 0, pop: 12 }]
  const names = [
    'Calder',
    'Eldermere',
    'Solara',
    'Mirath',
    'Vesper',
    'Nine Harbors',
    'Torhaven',
    'Oris',
    'Nariel',
    'Lysara',
    'Port Ciel',
    'Sylva',
    'Oathwell',
    'Korin',
  ]
  for (let i = 0; i < 14; i++) {
    const options = allTiles.filter(
      (p) =>
        terrain(p) !== 'Sea' &&
        !ruins.concat(seats).some((r) => equal(p, r)) &&
        distance(p, origin) > 6 &&
        list.every((c) => distance(c, p) >= (i < 5 ? 10 : 4)),
    )
    const t = options[Math.floor(rand() * options.length)]
    if (!t) throw Error('No free city')
    list.push({ ...t, name: names[i], owner: Math.min(6, i + 1), pop: i < 5 ? 12 : 8 })
  }
  return list
}
export const deposits = ['wood', 'stone', 'gold', 'iron', 'mana', 'knowledge', 'food'] as const
export function loot(t: Tile, seed: number) {
  const r = rng(seed + Math.imul(t.x + 48 * t.y, 4893773))
  const type = terrain(t)
  return {
    key: type.includes('forest')
      ? 'wood'
      : type.includes('peak')
        ? 'iron'
        : type === 'Sea'
          ? 'food'
          : deposits[Math.floor(r() * 7)],
    value: 6 + Math.floor(r() * 10),
  }
}
