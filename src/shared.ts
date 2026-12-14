// Shared module interface. tick functions called once per simulation SECOND. Commands run immediately even while paused.
export type Tile = { x: number; y: number }
export type City = Tile & { name: string; pop: number; owner: number } // owner 0 player, 1-5 rival, 6 independent
export type Site = Tile & { kind: string; level: number } // player only. kind farm|lumber|mine|shrine|fort|workshop|house|school|market|gallery|well
export type Game = {
  atlas: {
    difficulty?: string
    trend?: Record<string, number>[]
    routes?: import('./routes').Outpost[]
    closed?: number[]
    seen: number[]
    expeditions: (Tile & { due: number })[]
    event: number
    eventsWon: number
    started: number
    builds: number
  }
  seed: number
  tick: number
  sec: number
  age: number
  sky: boolean // sec is integer elapsed seconds. age 1..6, sky Skytide
  name: string
  cities: City[]
  sites: Site[] // cities[0] is always origin {x:24,y:16}, own pop city.pop
  res: Record<string, number> // food:90,water:100,wood:70,stone:50,gold:60,iron:20,mana:20,devotion:20,knowledge:10,culture:0
  tech: string[] // names as blueprint
  log: string[]
  heritage: any
  industry: any
  magic: any
  army: any
  civic: any
  progress: any
}
export type Send = (type: string, payload?: any) => void
export type PanelProps = {
  s: Game
  send: Send
  tab: string
  focus: (p: Tile) => void
  open: (panel: string, tab?: string) => void
  selected: Tile | null
}
export const note = (s: Game, msg: string) => {
  s.log.unshift(Math.floor(s.sec / 60) + ':' + String(s.sec % 60).padStart(2, '0') + '  ' + msg)
  s.log.length = Math.min(60, s.log.length)
}
export function spend(s: Game, cost: Record<string, number>) {
  if (Object.entries(cost).some(([k, n]) => (s.res[k] || 0) < n)) return false
  for (const [k, n] of Object.entries(cost)) s.res[k] = (s.res[k] || 0) - n
  return true
}
export function own(s: Game) {
  return s.cities.filter((c) => c.owner === 0)
}
export function count(s: Game, kind: string) {
  return s.sites.filter((a) => a.kind === kind).reduce((a, b) => a + b.level, 0)
}
export function distance(a: Tile, b: Tile) {
  const dx = a.x - (a.y - (a.y & 1)) / 2 - (b.x - (b.y - (b.y & 1)) / 2),
    dy = a.y - b.y
  return Math.max(Math.abs(dx), Math.abs(dy), Math.abs(dx + dy))
}
export const seats: Tile[] = [
  { x: 22, y: 14 },
  { x: 27, y: 17 },
  { x: 20, y: 19 },
  { x: 32, y: 12 },
  { x: 13, y: 10 },
  { x: 29, y: 24 },
  { x: 9, y: 23 },
]
