import type { Game } from './shared'
export const difficulties = [
  {
    name: 'Story',
    reserve: 2,
    delay: 1200,
    treasury: 0,
    description: 'Double starting reserves. Rival projects wait until the score deadline.',
  },
  {
    name: 'Relaxed',
    reserve: 1.5,
    delay: 420,
    treasury: 0,
    description: '50% more starting reserves. Rivals hold back for seven extra minutes.',
  },
  {
    name: 'Standard',
    reserve: 1,
    delay: 0,
    treasury: 0,
    description: 'Balanced starting stocks and normal rival schedules.',
  },
  {
    name: 'Expert',
    reserve: 1,
    delay: -360,
    treasury: 40,
    description: 'Rivals start with 40 more gold and may commit six minutes sooner.',
  },
  {
    name: 'Ascendant',
    reserve: 1,
    delay: -720,
    treasury: 80,
    description: 'Rivals start with 80 more gold and may commit twelve minutes sooner.',
  },
]
export function scenario(s: Game, difficulty: number, workshop: boolean) {
  const level = difficulties[difficulty] || difficulties[2]
  s.atlas.difficulty = level.name
  for (const v of Object.keys(s.res)) s.res[v] = Math.round(s.res[v] * level.reserve)
  for (const rival of s.progress.rivals) {
    rival.start += level.delay
    rival.treasury += level.treasury
  }
  if (!workshop) s.industry.city['24,16'] = {}
}
