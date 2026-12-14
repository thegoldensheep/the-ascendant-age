import { get, set } from 'idb-keyval'
import type { Game } from './shared'
export const slots = ['Chronicle I', 'Chronicle II', 'Chronicle III', 'Auto I', 'Auto II', 'Auto III']
export const saveData = (s: Game) => JSON.stringify({ version: 1, s })
export function readData(raw: string): Game {
  const { version, s } = JSON.parse(raw)
  if (
    version !== 1 ||
    !s.cities?.[0] ||
    !s.atlas ||
    !s.res ||
    !s.progress ||
    !Number.isInteger(s.tick) ||
    s.sec !== Math.floor(s.tick / 10)
  )
    throw Error('Invalid save')
  return s
}
type Deposit = { date: number; raw: string }
export async function loadSlot(key: string) {
  const data = await get<Deposit>('aevora:' + key)
  return data && { date: data.date, s: readData(data.raw) }
}
export async function saveSlot(key: string, s: Game) {
  await set('aevora:' + key, { date: Date.now(), raw: saveData(s) })
}
export async function autosave(s: Game) {
  const n = Number(localStorage.getItem('auto') || 0) % 3
  await saveSlot(slots[3 + n], s)
  localStorage.setItem('auto', String(n + 1))
}
export async function resume() {
  const saves = await Promise.all(slots.slice(3).map((k) => loadSlot(k).catch(() => undefined)))
  return saves.sort((a, b) => (b?.date || 0) - (a?.date || 0))[0]?.s
}
export function download(s: Game) {
  const el = document.createElement('a')
  el.href = URL.createObjectURL(new Blob([saveData(s)], { type: 'application/json' }))
  el.download = 'Aevora-' + s.seed + '-' + s.sec + '.json'
  el.click()
  setTimeout(() => URL.revokeObjectURL(el.href), 1000)
}
