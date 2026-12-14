import { dx, dy, point, tileAt } from './geo'
import type { Tile } from './shared'
export type View = { x: number; y: number; z: number; w: number; h: number }
export const minZoom = (v: View) => Math.max(v.w / (49 * dx), v.h / (33 * dy))
export const homeZoom = (v: View) =>
  Math.max(
    0.64,
    Math.min(
      1.4,
      v.w < 680 && v.w < v.h ? Math.min(v.w / 525, v.h / 1090) : Math.max(v.w / 1510, v.h / 1000),
    ),
  )
export function homeView(): View {
  const v = { x: 0, y: 0, z: 1, w: window.innerWidth, h: window.innerHeight }
  return { ...v, z: homeZoom(v) }
}
export function limit(v: View): View {
  const z = Math.max(minZoom(v), Math.min(2.35, v.z))
  const x = Math.max(0, dx * 24.5 - v.w / 2 / z),
    y = Math.max(0, dy * 16.5 - v.h / 2 / z)
  return { ...v, z, x: Math.max(-x, Math.min(x, v.x)), y: Math.max(-y, Math.min(y, v.y)) }
}
export function zoom(v: View, f: number, x = v.w / 2, y = v.h / 2) {
  const { z } = limit({ ...v, z: v.z * f }),
    d = 1 / v.z - 1 / z
  return limit({ ...v, z, x: v.x + (x - v.w / 2) * d, y: v.y + (y - v.h / 2) * d })
}
export function screen(v: View, p: Tile) {
  const { x, y } = point(p)
  return { x: (x - v.x) * v.z + v.w / 2, y: (y - v.y) * v.z + v.h / 2 }
}
export function screenTile(v: View, x: number, y: number) {
  return tileAt((x - v.w / 2) / v.z + v.x, (y - v.h / 2) / v.z + v.y)
}
