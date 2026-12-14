import { expect, test } from 'vitest'
import { newGame, apply, advance } from './engine'
import { at, defaultPlans, blankConfig } from './industry'
import { allTiles } from './geo'
import { placeIssue } from './atlas'
import { byName, paths, objectives } from './progress'
import { seats } from './shared'

// Command-level runs. No fixture resource grants, clock jumps, imported inventories or manipulated flags.
for (const [idx, path] of paths.entries()) {
  test(
    'command-only match · ' + path.name,
    () => {
      const s = newGame()
      const atMinute = (time: number) => advance(s, Math.round(time * 600) - s.tick)
      const acts = (name: string, payload: any) => apply(s, name, payload)
      const build = (kind: string) => {
        const tile = allTiles.find((p) => !placeIssue(s, p, kind))
        if (!tile) throw Error('No available site')
        expect(acts('map/build', { kind, ...tile })).toContain('built')
      }
      const hybrid = idx === 5,
        industry = idx === 0 || hybrid,
        military = idx === 1 || hybrid,
        faith = idx === 2 || hybrid
      if (!industry) {
        for (const pos of Object.keys(s.industry.city['24,16']))
          acts('industry/pause', { city: '24,16', pos: +pos })
      }
      acts('progress/plan', path.technology)
      if (faith) {
        acts('magic/found', { name: 'Morning Sun', god: 0, tenets: [1, 12] })
        build('shrine')
        build('shrine')
      }
      if (industry) {
        atMinute(10)
        for (let n = 0; n < 3; n++) build('workshop')
        for (let n = 0; n < 8; n++) {
          if (n === 3) atMinute(25)
          const parts = [...defaultPlans[0].parts, { x: 5, y: 0, config: blankConfig('wind') }]
          expect(acts('industry/stamp', { city: '24,16', pos: at(4, 2 + n), parts })).toContain('placed')
        }
        atMinute(45)
        if (!hybrid) {
          build('city')
          build('city')
        }
      }
      if (faith) {
        atMinute(50)
        for (let i = 0; i < (hybrid ? 2 : 4); i++) {
          s.cities
            .slice(i * 3 + 1, i * 3 + 4)
            .forEach((c) => expect(acts('magic/pilgrim', c)).toContain('begun'))
          atMinute(60 + i * 10)
        }
      }
      if (military) {
        atMinute(75)
        build('fort')
        build('fort')
        const size = hybrid ? 2 : 4
        for (let i = 0; i < size; i++) {
          expect(acts('army/recruit', { ids: [48, 48, 48] })).toContain('ready')
        }
        atMinute(81)
        for (let i = 0; i < size; i++) {
          acts('army/move', { id: s.army.forces[i].id, ...seats[i] })
        }
      }
      if (idx === 3) {
        build('gallery')
        build('gallery')
        build('gallery')
        for (const [id, time] of [18, 24, 36, 54, 72, 90].entries()) {
          atMinute(time)
          expect(acts('civic/commission', { id, alternative: true })).toContain('commissioned')
        }
      }
      if (idx === 4) {
        atMinute(40)
        build('market')
        build('gallery')
        const council = s.cities
          .filter((c) => c.owner === 6)
          .slice(0, 6)
          .map((c) => ({ city: c.x + ',' + c.y }))
        for (let pass = 0; pass < 4; pass++) {
          atMinute(60 + 4 * pass)
          council.forEach((p) => expect(acts('civic/gift', p)).toContain('welcomed'))
        }
        atMinute(85)
        council.forEach((p) => expect(acts('civic/endorse', p)).toContain('sealed'))
      }
      atMinute(96)
      expect(s.tech.every((t) => byName.get(t)?.discipline === path.discipline)).toBe(true)
      if (!industry) expect(s.industry.produced).toBe(0)
      if (!faith) expect(s.magic.name).toBe('')
      if (!military) expect(s.army.forces).toHaveLength(0)
      expect(acts('progress/commit', idx), JSON.stringify(objectives(s, idx))).toContain('announced')
      atMinute(104)
      expect(s.progress.winner, JSON.stringify([s.progress.seconds, s.progress.stalled, s.res])).toBe(s.name)
      expect(s.progress.outcome).toBe(path.name)
    },
    20000,
  )
}
