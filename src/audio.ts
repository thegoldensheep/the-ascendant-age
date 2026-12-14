let ctx: AudioContext | undefined
const tones = [0, 7, 12, 14, 15, 19, 24, 22, 19, 15, 14, 7, 10, 17, 19, 12]
export function chime(n: number, long = false) {
  try {
    ctx ??= new AudioContext()
    const t = ctx.currentTime
    if (ctx.state === 'suspended') void ctx.resume()
    for (const [octave, vol] of [
      [1, 1],
      [2, 0.28],
      [3, 0.08],
    ]) {
      const note = ctx.createOscillator(),
        amp = ctx.createGain()
      note.frequency.value = (long ? 130.8 : 261.6) * octave * Math.pow(2, tones[n % tones.length] / 12)
      note.type = 'sine'
      const duration = long ? 4 : 0.4
      amp.gain.setValueAtTime(0, t)
      amp.gain.linearRampToValueAtTime(vol * (long ? 0.036 : 0.04), t + (long ? 0.18 : 0.01))
      amp.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      note.connect(amp).connect(ctx.destination)
      note.start(t)
      note.stop(t + duration + 0.02)
    }
  } catch {}
}
