import { note, own, spend, count } from './shared'
import type { Game } from './shared'
import type { Force } from './army'
import { ruins } from './geo'

type Candidate = {
  name: string
  role: string
  source: string
  needed: number
  qualifies: (s: Game) => boolean
  commission: string
  apply: (s: Game) => void
}
function candidate(
  name: string,
  role: string,
  source: string,
  minutes: number,
  qualifies: Candidate['qualifies'],
  commission: string,
  apply: Candidate['apply'],
): Candidate {
  return { name, role, source, needed: minutes * 60, qualifies, commission, apply }
}
const forces = (s: Game): Force[] => s.army.forces.filter((f: Force) => f.ids.length > 0)
const faith = (s: Game) => s.magic.congregations > 0
const books = (s: Game) => s.civic.masterpieces > 0
export const people: Candidate[] = [
  candidate(
    'Mira Fen',
    'Architect',
    'At least one Homes site',
    3,
    (s) => count(s, 'house') > 0,
    'Open a new quarry. Gain 80 stone and 40 wood.',
    (s) => {
      s.res.stone += 80
      s.res.wood += 40
    },
  ),
  candidate(
    'Beren Kol',
    'Engineer',
    'An active workshop site',
    5,
    (s) => count(s, 'workshop') > 0,
    'Deliver 30 planks and 30 iron ingots to factory stock.',
    (s) => {
      const stock = s.industry.stock
      for (const item of ['Planks', 'Iron Ingot']) stock[item] = (stock[item] || 0) + 30
    },
  ),
  candidate(
    'Zia Kes',
    'Scholar',
    'At least one library',
    4,
    (s) => count(s, 'school') > 0,
    'Publish the Atlas of Measures. Gain 60 knowledge per age.',
    (s) => {
      s.res.knowledge += 60 * s.age
    },
  ),
  candidate(
    'Nael of Oris',
    'Artist',
    'An active gallery',
    3,
    (s) => count(s, 'gallery') > 0,
    'Host the First Light exhibition. Gain 80 culture.',
    (s) => {
      s.res.culture += 80
    },
  ),
  candidate(
    'Ora Bell',
    'Composer',
    'Two or more cities',
    5,
    (s) => own(s).length >= 2,
    'Hold a concert tour. Gain 20 gold and 15 culture per city.',
    (s) => {
      s.res.gold += 20 * own(s).length
      s.res.culture += 15 * own(s).length
    },
  ),
  candidate(
    'Tomar Grey',
    'Writer',
    'One finished masterpiece',
    4,
    books,
    'Illustrate a new anthology. Each masterpiece grants 55 culture and 25 knowledge.',
    (s) => {
      s.res.culture += 55 * s.civic.masterpieces
      s.res.knowledge += 25 * s.civic.masterpieces
    },
  ),
  candidate(
    'Selda Wren',
    'Merchant',
    'An active market',
    4,
    (s) => count(s, 'market') > 0,
    'Charter the amber fleet. Gain 140 gold.',
    (s) => {
      s.res.gold += 140
    },
  ),
  candidate(
    'Ines of Lanterns',
    'Diplomat',
    'One independent council endorsement',
    4,
    (s) => s.civic.endorsements > 0,
    'Hold a summit. Gain 15 favor with each foreign city.',
    (s) => {
      for (const contact of Object.values(s.civic.relations) as { favor: number }[])
        contact.favor = Math.min(100, contact.favor + 15)
    },
  ),
  candidate(
    'Oran Kest',
    'General',
    'At least one trained army',
    6,
    (s) => forces(s).length > 0,
    'Teach an officer class. Each trained army gains 100 experience.',
    (s) => {
      for (const f of forces(s)) f.xp += 100
    },
  ),
  candidate(
    'Istara Gale',
    'Admiral',
    'Hold one strategic seat',
    5,
    (s) => s.army.seats > 0,
    'Launch a relief fleet. Gain 40 food and 25 gold per supplied seat.',
    (s) => {
      s.res.food += 40 * s.army.seats
      s.res.gold += 25 * s.army.seats
    },
  ),
  candidate(
    'Mayra Dawn',
    'Prophet',
    'An active faith',
    6,
    faith,
    'Hold a conclave. Gain 50 devotion and 20 favor with each patron.',
    (s) => {
      s.res.devotion += 50
      for (const p of s.magic.patrons) p.favor = Math.min(100, p.favor + 20)
    },
  ),
  candidate(
    'Ysolde Vale',
    'Archmage',
    'Three congregations',
    6,
    (s) => s.magic.congregations >= 3,
    'Settle the ley lines. Gain 120 mana and clear current instability.',
    (s) => {
      s.res.mana += 120
      s.magic.instability = 0
    },
  ),
  candidate(
    'Kiru Joss',
    'Explorer',
    'Five surveyed regions',
    2,
    (s) => s.atlas.seen.length >= 5,
    'Send a free expedition to the three nearest unexplored ruins.',
    (s) => {
      const sites = ruins.filter(
        (t) =>
          !s.atlas.seen.includes(t.x + 48 * t.y) &&
          !s.atlas.expeditions.some((e) => e.x === t.x && e.y === t.y),
      )
      const range = (t: { x: number; y: number }) => Math.hypot(t.x - s.cities[0].x, t.y - s.cities[0].y)
      sites.sort((a, b) => range(a) - range(b))
      for (const t of sites.slice(0, 3)) s.atlas.expeditions.push({ x: t.x, y: t.y, due: s.sec + 25 })
      if (sites.length < 3) s.res.culture += (3 - sites.length) * 15
    },
  ),
  candidate(
    'Tarin Sel',
    'Physician',
    'Twenty residents across your cities',
    5,
    (s) => own(s).reduce((n, c) => n + c.pop, 0) >= 20,
    'Stock emergency kitchens. Gain 50 food and 50 water per city.',
    (s) => {
      s.res.food += 50 * own(s).length
      s.res.water += 50 * own(s).length
    },
  ),
  candidate(
    'Orli Dun',
    'Ecologist',
    'Two farm levels and a well',
    4,
    (s) => count(s, 'farm') >= 2 && count(s, 'well') >= 1,
    'Restore the watershed. Each farm level grants 40 wood and 25 water.',
    (s) => {
      s.res.wood += 40 * count(s, 'farm')
      s.res.water += 25 * count(s, 'farm')
    },
  ),
  candidate(
    'Taya Mir',
    'Statesperson',
    'A government beyond tribal council',
    5,
    (s) => s.civic.gov > 0,
    'Bring council reforms forward. End the reform wait and gain 35 culture.',
    (s) => {
      s.civic.reform = 0
      s.res.culture += 35
    },
  ),
]
export type Career = { seconds: number; abroad: number; commissioned: boolean }
export function peopleInit(): Career[] {
  return people.map(() => ({ seconds: 0, abroad: 0, commissioned: false }))
}
export const commissionCost = (p: Candidate) => ({ gold: 5 + p.needed / 12 })
export function commission(s: Game, id: number) {
  const p = people[id],
    career = s.heritage.people?.[id] as Career | undefined
  if (
    !Number.isInteger(id) ||
    !p ||
    !career ||
    career.commissioned ||
    career.seconds < p.needed ||
    !p.qualifies(s)
  )
    return 'Candidate unavailable'
  if (!spend(s, commissionCost(p))) return 'More gold required'
  p.apply(s)
  career.commissioned = true
  note(s, p.name + ' joined the court. ' + p.commission)
  return p.role + ' commissioned'
}
export function peopleTick(s: Game) {
  const rows: Career[] = (s.heritage.people ??= peopleInit())
  for (const [i, p] of people.entries()) {
    const item = rows[i]
    if (item.commissioned || item.abroad > s.sec) continue
    if (p.qualifies(s)) {
      if (item.seconds >= p.needed) continue
      item.seconds += 30
      if (item.seconds === p.needed) note(s, p.name + ' can be commissioned in Great people.')
    } else if (item.seconds >= p.needed) {
      item.seconds = 0
      item.abroad = s.sec + 180
      const rival = s.progress.rivals[(Math.abs(s.seed) + i) % s.progress.rivals.length]
      if (rival) {
        rival.treasury += 20
        note(s, p.name + ' left for ' + rival.name + '. Restore their conditions to attract them again.')
      }
    }
  }
}
