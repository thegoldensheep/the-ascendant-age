import { apply, advance, newGame } from './engine'
import type { Game } from './shared'
let s: Game | undefined,
  speed = 1,
  hidden = false,
  last = performance.now(),
  debt = 0
function emit(message = '', reason = '') {
  if (s) self.postMessage({ s, message, reason, speed })
}
function run() {
  const now = performance.now(),
    dt = now - last
  last = now
  if (!s || hidden || !speed) return
  debt += Math.min(2000, dt) * speed
  const steps = Math.floor(debt / 100)
  if (steps) {
    const before = s.sec,
      won = s.progress.winner
    debt -= steps * 100
    advance(s, steps)
    if (!won && s.progress.winner) {
      speed = 0
      emit('', 'won')
    } else if (before !== s.sec) emit()
  }
}
onmessage = ({ data: { type, payload } }) => {
  run()
  if (type === 'hidden') {
    hidden = payload
    if (hidden) emit('', 'hidden')
    return
  }
  if (type === 'load' || type === 'new') {
    try {
      const state =
        type === 'load'
          ? payload
          : typeof payload === 'object'
            ? newGame(payload.seed, payload.difficulty, payload.workshop)
            : newGame(payload)
      // Probe a copy to catch incompatible content before replacing the active game.
      advance(structuredClone(state), 10)
      s = state
      speed = type === 'load' ? 0 : 1
      debt = 0
      emit('', type)
    } catch {
      if (!s) s = newGame()
      emit('The saved world could not be restored.')
    }
    return
  }
  if (!s) return
  if (type === 'speed') {
    speed = payload
    emit()
    return
  }
  if (type === 'sync') {
    emit('', 'save')
    return
  }
  try {
    emit(apply(s, type, payload) || '', 'action')
  } catch (e) {
    console.error(e)
    emit('Order could not be completed')
  }
}
setInterval(run, 60)
