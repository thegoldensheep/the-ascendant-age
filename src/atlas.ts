import { distance, own, seats, type Game, type Tile } from './shared'
import { equal, inside, terrain, ruins } from './geo'
export const ages = ['The Hearth', 'The Crown', 'The Engine', 'The Current', 'The Aether', 'The Ascendant']
export const roman = ['I', 'II', 'III', 'IV', 'V', 'VI']
export const time = (seconds: number) =>
  Math.floor(seconds / 60)
    .toString()
    .padStart(2, '0') +
  ':' +
  Math.max(0, Math.floor(seconds % 60))
    .toString()
    .padStart(2, '0')
export const title = (x: string) => x[0].toUpperCase() + x.slice(1)
export const goods: Record<string, number> = {
  food: 0,
  wood: 1,
  stone: 2,
  gold: 3,
  mana: 4,
  iron: 5,
  water: 6,
  knowledge: 7,
  culture: 13,
  devotion: 11,
}
export const labels: Record<string, string> = {
  food: 'Food',
  wood: 'Timber',
  stone: 'Stone',
  gold: 'Gold',
  iron: 'Iron',
  mana: 'Mana',
  devotion: 'Devotion',
  knowledge: 'Knowledge',
  water: 'Water',
  culture: 'Culture',
}
export type Plot = {
  name: string
  icon: number
  cost: Record<string, number>
  effect: string
  panel: string
  tab?: string
}
export const plots: Record<string, Plot> = {
  workshop: {
    name: 'Workshop',
    icon: 9,
    cost: { wood: 15, stone: 8 },
    effect: '+8% factory speed (up to 80%), +1 timber & iron/min',
    panel: 'industry',
  },
  farm: {
    name: 'Farm',
    icon: 1,
    cost: { wood: 10, stone: 3 },
    effect: '+4 food/min',
    panel: 'civic',
    tab: 'Ledger',
  },
  lumber: {
    name: 'Sawmill',
    icon: 2,
    cost: { wood: 5, stone: 8 },
    effect: '+4 timber/min',
    panel: 'civic',
    tab: 'Ledger',
  },
  mine: {
    name: 'Quarry',
    icon: 3,
    cost: { wood: 15, stone: 4 },
    effect: '+3 stone and +1 iron/min',
    panel: 'civic',
    tab: 'Ledger',
  },
  house: { name: 'Homes', icon: 10, cost: { wood: 16, stone: 6 }, effect: '+8 housing', panel: 'civic' },
  well: {
    name: 'Well',
    icon: 14,
    cost: { wood: 4, stone: 6 },
    effect: '+5 water/min',
    panel: 'civic',
    tab: 'Ledger',
  },
  shrine: {
    name: 'Shrine',
    icon: 4,
    cost: { stone: 16, gold: 5 },
    effect: 'Channels mana for your pantheon',
    panel: 'magic',
  },
  fort: {
    name: 'Watch fort',
    icon: 5,
    cost: { wood: 20, stone: 15, iron: 4 },
    effect: 'Supports your command',
    panel: 'army',
  },
  school: {
    name: 'Library',
    icon: 11,
    cost: { wood: 18, stone: 10, gold: 8 },
    effect: 'At least +4 knowledge/min',
    panel: 'progress',
  },
  market: {
    name: 'Market',
    icon: 12,
    cost: { wood: 12, stone: 8 },
    effect: '+4 gold/min',
    panel: 'civic',
    tab: 'Diplomacy',
  },
  gallery: {
    name: 'Gallery',
    icon: 13,
    cost: { wood: 16, stone: 10, gold: 5 },
    effect: '+2 culture/min',
    panel: 'civic',
    tab: 'Culture',
  },
  city: {
    name: 'New settlement',
    icon: 6,
    cost: { wood: 50, food: 60, stone: 35, gold: 20 },
    effect: 'Settle 3–10 hexes away from your nearest city',
    panel: 'civic',
  },
}
export function costOf(kind: string, level = 1) {
  return Object.fromEntries(Object.entries(plots[kind].cost).map(([k, v]) => [k, level * v]))
}
export function affordable(s: Game, cost: Record<string, number>) {
  return Object.entries(cost).every(([k, v]) => s.res[k] >= v)
}
export function placeIssue(s: Game, p: Tile, k: string) {
  if (!p || !inside(p) || !Object.hasOwn(plots, k)) return 'Outside the atlas'
  if (
    s.atlas.routes?.some((t) => equal(p, t)) ||
    s.cities.some((t) => equal(p, t)) ||
    s.sites.some((t) => equal(p, t)) ||
    seats.some((t) => equal(p, t)) ||
    ruins.some((t) => equal(p, t))
  )
    return 'This hex is occupied'
  if (terrain(p) === 'Sea') return 'Choose a land hex'
  const d = Math.min(...own(s).map((t) => distance(t, p)))
  if (k === 'city') {
    if (s.cities.some((t) => distance(t, p) < 3)) return 'Keep at least 3 hexes between cities'
    if (d > 10) return 'Beyond caravan range (10 hexes)'
  } else if (d > 3) return 'Choose a hex within your gold border'
  return ''
}
