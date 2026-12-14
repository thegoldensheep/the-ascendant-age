import { type Game, own } from './shared'
import { events } from './events'
import { type ProgressState, paths } from './progress'
import { time } from './atlas'

export function advisor(s: Game, tips: boolean): [string, string, string, string?] | null {
  const p: ProgressState = s.progress
  if (!p.winner) {
    const race = p.rivals.filter((r) => r.seconds > 0).sort((a, b) => b.seconds - a.seconds)[0]
    if (p.stalled && p.active >= 0) return ['Project stalled', p.stalled, 'progress', 'victory']
    if (race && race.seconds >= 300)
      return [
        'Rival close to victory',
        race.name + ' · ' + time(480 - race.seconds) + ' left',
        'progress',
        'rivals',
      ]
    const warning = p.rivals.find((r) => r.start >= s.sec && r.start - s.sec <= 120)
    if (warning)
      return [
        'Rival project',
        warning.name + ' · ' + time(warning.start - s.sec) + ' to start',
        'progress',
        'rivals',
      ]
  }
  if (s.atlas.event >= 0) return ['Council decision', events[s.atlas.event][0], 'log']
  if (s.magic.instability >= 75) return ['Arcane instability', 'Stabilize your network', 'magic', 'Ley lines']
  if (s.res.food < 10 || s.res.water < 10) return ['Low supplies', 'Check the city ledger', 'civic', 'Ledger']
  if (s.army.locations.some((a: { assault: number }) => a.assault > s.sec))
    return ['Contested seat', 'Review challenges', 'army', 'seats']
  if (p.winner) return tips ? ['Endless age', 'Explore new realms', 'progress', 'realms'] : null
  if (p.active >= 0)
    return [paths[p.active].name, time(480 - p.seconds[p.active]) + ' to victory', 'progress', 'victory']
  if (s.sec >= 5400) return ['The Ascendant', 'Choose a victory project', 'progress', 'victory']
  if (!tips) return null
  if (!s.atlas.builds) return ['First steps', 'Construct a building', 'build']
  if (!s.tech.length) return ['A new discovery', 'Research a technology', 'progress']
  if (!s.atlas.seen.length) return ['Beyond the walls', 'Survey a hex', 'help']
  if (own(s).length === 1) return ['Expand your realm', 'Found a second city', 'build']
  if (!p.queue.length && s.tech.length < 6)
    return ['Plan your future', 'Queue a path to victory', 'progress', 'victory']
  return null
}
