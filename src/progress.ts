import {
  type Crossing,
  frontCost,
  worldChart,
  frontierOrder,
  completeSurvey,
  exportsAndStrain,
  effects as islandEffects,
} from './progressWorld'
import { count, note, own, spend, distance, seats } from './shared'
import { terrain, ruins } from './geo'
import { blessings, schools, effects } from './magicLore'
import type { Game } from './shared'

export const disciplines = ['Civilization', 'Industry', 'Military', 'Magic', 'Culture', 'Diplomacy'] as const
type Discipline = (typeof disciplines)[number]
const trees: Record<Discipline, string[]> = {
  Civilization: [
    'Agriculture, Masonry, Pottery, Animal Husbandry, Basic Medicine, Settlement Planning',
    'Writing, Currency, Public Law, Irrigation, Urban Planning, Formal Education',
    'Civil Engineering, Banking, Public Sanitation, Regional Administration, Scientific Method, Mass Education',
    'Public Healthcare, Telecommunications, Urban Transit, Modern Government, Civil Statistics, Social Welfare',
    'Automated Administration, Advanced Medicine, Climate Adaptation, Predictive Planning, Global Communication, Sustainable Cities',
    'Post-Scarcity Governance, Conscious Architecture, Cosmic Citizenship, Eternal Archives, Planetary Coordination, Civil Ascension',
  ],
  Industry: [
    'Mining, Smelting, Mechanical Transfer, Conveyor Craft, Basic Manufacturing, Controlled Heat',
    'Waterpower, Precision Crafting, Advanced Metallurgy, Mechanical Assembly, Industrial Agriculture, Warehousing',
    'Steam Engineering, Rail Transport, Fluid Systems, Industrial Chemistry, Heavy Manufacturing, Mass Production',
    'Electrical Engineering, Circuitry, Petroleum Processing, Programmable Control, Robotics, Industrial Recycling',
    'Microelectronics, Advanced Robotics, Composite Materials, Quantum Computing, Exotic Extraction, Autonomous Production',
    'Matter Compilation, Molecular Assembly, Infinite Logistics, Stellar Energy, Reality Engineering, Industrial Ascension',
  ],
  Military: [
    'Organized Service, Cohort Training, Exploration Doctrine, Field Support, Regional Watch, Command Standards',
    'Professional Service, Military Administration, Organized Mobility, Maritime Command, Fortified Settlements, Officer Education',
    'Modern Formations, Expedition Logistics, Combined Organization, Field Medicine, Naval Engineering, Strategic Planning',
    'Mechanized Movement, Aerial Operations, Electronic Coordination, Rapid Deployment, Advanced Recovery, Theater Command',
    'Autonomous Formations, Predictive Strategy, Sky Fleets, Adaptive Organization, Exotic Mobility, Advanced Command',
    'Interrealm Operations, Ascendant Formations, Quantum Coordination, Strategic Worldships, Eternal Service, Military Ascension',
  ],
  Magic: [
    'Spirit Communion, Sacred Rituals, Basic Channeling, Natural Essence, Divine Patronage, Spiritual Symbols',
    'Organized Worship, Priesthood, Divine Covenants, Alchemy, Sacred Architecture, Pilgrimage',
    'Ley Engineering, Runic Writing, Spell Composition, Enchantment, Summoning, Ritual Geometry',
    'Advanced Pantheons, Magical Automation, Astral Projection, Divine Manifestation, Essence Synthesis, Arcane Networks',
    'Temporal Studies, Spatial Folding, Living Magic, Divine Engineering, Cosmic Revelation, Reality Stabilization',
    'World Rituals, Cosmic Laws, Godhood, Dimensional Travel, Eternal Enchantment, Magical Ascension',
  ],
  Culture: [
    'Oral Traditions, Music, Ceremonial Art, Storytelling',
    'Literature, Theater, Monumental Art, Festivals',
    'Printing, Museums, Public Libraries, Cultural Exchange',
    'Mass Communication, Cinema, International Exhibitions, Cultural Preservation',
    'Immersive Art, Collective Memory, Universal Translation, Living Heritage',
    'Eternal Masterpieces, Planetary Identity, Conscious Art, Cultural Ascension',
  ],
  Diplomacy: [
    'Gift Exchange, Hospitality, Border Agreements, Tribal Cooperation',
    'Embassies, Trade Treaties, Arbitration, Alliances',
    'International Law, Commercial Leagues, Intelligence Networks, Peace Conferences',
    'Global Organizations, International Aid, Collective Security, Economic Cooperation',
    'Planetary Assembly, Predictive Diplomacy, Universal Charters, Global Projects',
    'Unified World Council, Interrealm Diplomacy, Cosmic Federation, Diplomatic Ascension',
  ],
}
const researchPrices = [
  [8, 16, 28],
  [16, 30, 48],
  [30, 50, 80],
  [55, 90, 140],
  [95, 150, 230],
  [160, 250, 400],
]
const techYields: Record<Discipline, string[]> = {
  Civilization: ['food', 'stone', 'gold', 'water', 'culture', 'knowledge'],
  Industry: ['iron', 'wood', 'gold', 'knowledge', 'food', 'stone'],
  Military: ['iron', 'knowledge', 'gold', 'food', 'water', 'culture'],
  Magic: ['devotion', 'mana', 'knowledge', 'mana', 'culture', 'devotion'],
  Culture: ['culture', 'gold', 'culture', 'knowledge'],
  Diplomacy: ['gold', 'food', 'culture', 'gold'],
}
const unlocks: Record<string, string> = {
  'Mechanical Transfer': 'sorters',
  'Electrical Engineering': 'solar array',
  'Conveyor Craft': 'splitters and tunnels',
  Warehousing: 'import hopper',
  'Rail Transport': 'freight',
  'Fluid Systems': 'piping',
  'Programmable Control': 'thresholds',
  Robotics: 'auto exchange',
  Waterpower: 'water power',
  'Steam Engineering': 'steam power',
  'Stellar Energy': 'stellar power',
}
function perk(d: Discipline, i: number, name: string) {
  switch (d) {
    case 'Civilization':
      return '+1% tax income'
    case 'Industry':
      return '6 factory recipes' + (unlocks[name] ? ' · ' + unlocks[name] : '')
    case 'Military':
      return [
        '+6% power',
        '+2 command capacity',
        '+8% speed',
        '+5% supply efficiency',
        '+10% recovery',
        '−5% training time',
      ][i]
    case 'Magic': {
      const [k, n] = blessings[schools.indexOf(name)]
      return (
        effects[k] +
        ' +' +
        Math.round(100 * n) +
        '%' +
        (name === 'Ley Engineering' ? ' · extended range' : '')
      )
    }
    case 'Culture':
      return '+1% culture output'
    case 'Diplomacy':
      return '+1% favor'
  }
}
export type Tech = {
  id: string
  name: string
  age: number
  discipline: Discipline
  cost: number
  tier: string
  requiresAny: string[]
  resource: string
  rate: number
  perk: string
}
export const technologies: Tech[] = disciplines.flatMap((d) =>
  trees[d].flatMap((row, a) => {
    const names = row.split(', ')
    return names.map((name, i) => {
      const tier = i === names.length - 1 ? 2 : i < names.length / 2 ? 0 : 1
      return {
        id: name.toLowerCase().replace(/[^a-z]+/g, '_'),
        name,
        age: a + 1,
        discipline: d,
        cost: researchPrices[a][tier],
        tier: ['Minor', 'Major', 'Keystone'][tier],
        requiresAny: a === 0 ? [] : trees[d][a - 1].split(', '),
        resource: techYields[d][i],
        rate: Math.ceil((a + 1) * (1 + tier * 0.5)),
        perk: perk(d, i, name),
      }
    })
  }),
)
export const industryTechs = technologies.filter((t) => t.discipline === 'Industry').map((t) => t.name)
export const byName = new Map(technologies.map((t) => [t.name, t]))
export function ready(t: Tech, known: string[]) {
  return !t.requiresAny.length || t.requiresAny.some((k) => known.includes(k))
}

type Bundle = Record<string, number>
type Objective = {
  name: string
  discipline: Discipline
  technology: string
  supply: Bundle
  description: string
}
export const paths: Objective[] = [
  {
    name: 'The Infinite Engine',
    discipline: 'Industry',
    technology: 'Industrial Ascension',
    supply: { iron: 8, wood: 4 },
    description: 'Power a network of cities with your factories.',
  },
  {
    name: 'The Sovereign Banner',
    discipline: 'Military',
    technology: 'Military Ascension',
    supply: { food: 8, gold: 4 },
    description: 'Keep a majority of the seven seats supplied.',
  },
  {
    name: 'The Apotheosis',
    discipline: 'Magic',
    technology: 'Magical Ascension',
    supply: { mana: 10, devotion: 4 },
    description: 'Unite your congregations in a world ritual.',
  },
  {
    name: 'The Eternal Legacy',
    discipline: 'Culture',
    technology: 'Cultural Ascension',
    supply: { culture: 8 },
    description: 'Curate an exhibition to endure through the ages.',
  },
  {
    name: 'The Concord of Nations',
    discipline: 'Diplomacy',
    technology: 'Diplomatic Ascension',
    supply: { gold: 12 },
    description: 'Convene six independent councils in a world assembly.',
  },
  {
    name: 'The Heart of Aevora',
    discipline: 'Civilization',
    technology: 'Civil Ascension',
    supply: { iron: 4, mana: 6, food: 6 },
    description: 'Bind matter, will and belief in a single great work.',
  },
]
export const winThreshold = 480
export const endTime = 7200
export const commitmentTime = 5400

export type Rival = {
  id: number
  name: string
  score: number
  path: number
  start: number
  seconds: number
  delays: number
  style: string
  treasury: number
  research: number
  influence: number
  settlements: number
  funding: number
}
export type Realm = Crossing
export type ProgressState = {
  queue: string[]
  yields: Bundle
  active: number
  seconds: number[]
  prepaid: number[]
  stalled: string
  winner: string
  outcome: string
  finishedAt: number
  rivals: Rival[]
  results: { name: string; score: number }[]
  hybrids: number[]
  activeHybrids: number[]
  realms: Realm[]
  infinite: number[]
  monuments: number[]
  nextChallenge: number
  challenge: { due: number; resource: string; amount: number; title: string; reward: number } | null
}
export function progressInit(): ProgressState {
  return {
    queue: [],
    yields: {},
    active: -1,
    seconds: paths.map(() => 0),
    prepaid: paths.map(() => 0),
    stalled: '',
    winner: '',
    outcome: '',
    finishedAt: 0,
    rivals: [],
    results: [],
    hybrids: [],
    activeHybrids: [],
    realms: [],
    infinite: advances.map(() => 0),
    monuments: [],
    nextChallenge: 0,
    challenge: null,
  }
}
export type Check = { label: string; value: number; target: number; less?: boolean }
export const passes = (c: Check) => (c.less ? c.value < c.target : c.value >= c.target)
export function objectives(s: Game, i: number): Check[] {
  const checks: Check[] = [
    { label: paths[i].technology, value: +s.tech.includes(paths[i].technology), target: 1 },
  ]
  switch (i) {
    case 0:
      checks.push(
        { label: 'Cities', value: own(s).length, target: 3 },
        { label: 'Workshop levels', value: count(s, 'workshop'), target: 3 },
        { label: 'Factory output', value: s.industry.produced, target: 3000 },
      )
      break
    case 1:
      checks.push({ label: 'Supplied seats', value: s.army.seats, target: 4 })
      break
    case 2:
      checks.push(
        { label: 'Congregations', value: s.magic.congregations, target: 12 },
        { label: 'Instability', value: s.magic.instability, target: 75, less: true },
      )
      break
    case 3:
      checks.push(
        { label: 'Masterpieces', value: s.civic.masterpieces, target: 6 },
        { label: 'Gallery levels', value: count(s, 'gallery'), target: 3 },
      )
      break
    case 4:
      checks.push({ label: 'Council endorsements', value: s.civic.endorsements, target: 6 })
      break
    case 5:
      checks.push(
        { label: 'Factory output', value: s.industry.produced, target: 1200 },
        { label: 'Supplied seats', value: s.army.seats, target: 2 },
        { label: 'Congregations', value: s.magic.congregations, target: 6 },
        { label: 'Instability', value: s.magic.instability, target: 75, less: true },
      )
      break
  }
  return checks
}

const bounded = (n: number) => Math.min(1, Math.max(0, n || 0))
export function scorecard(s: Game) {
  const pillars: [string, number][] = [
    ['Industry', bounded(s.industry.produced / 3000)],
    ['Military', bounded(s.army.seats / 4)],
    ['Magic', bounded(s.magic.congregations / 12)],
  ]
  const cities = own(s)
  const score: Bundle = {
    Prosperity: Math.round(
      125 * bounded(cities.reduce((sum, c) => sum + c.pop, 0) / 100) + 25 * bounded(s.res.gold / 600),
    ),
    Infrastructure: Math.round(
      50 * bounded(cities.length / 5) + 50 * bounded(s.sites.reduce((sum, site) => sum + site.level, 0) / 36),
    ),
    Culture: Math.round(100 * bounded(s.civic.masterpieces / 6)),
    Diplomacy: Math.round(100 * bounded(s.civic.endorsements / 6)),
    'Research & wonders': Math.round(
      100 *
        bounded(
          (s.tech.length + 2 * (s.heritage?.won?.filter((x: { owner: number }) => !x.owner).length || 0)) /
            60,
        ),
    ),
  }
  pillars.sort((a, b) => b[1] - a[1]).forEach(([k, v], i) => (score[k] = Math.round([300, 100, 50][i] * v)))
  return score
}
export const totalScore = (s: Game) => Object.values(scorecard(s)).reduce((v, n) => v + n, 0)
export function ensureRivals(s: Game) {
  const p: ProgressState = s.progress
  if (p.rivals.length) return
  const styles = [
    'Industrial Magnate',
    'Imperial Unifier',
    'Divine Visionary',
    'Cultural Patron',
    'Diplomatic Architect',
    'Balanced Steward',
  ]
  for (let id = 1; id <= 5; id++) {
    const c = s.cities.find((x) => x.owner === id)
    if (!c) continue
    const seed = (Math.abs(s.seed) + id * 113) % 997
    const path = (id - 1 + Math.abs(s.seed)) % 6
    p.rivals.push({
      id,
      name: c.name,
      path,
      style: styles[path],
      score: 0,
      start: 6150 + ((seed * 73) % 1200),
      seconds: 0,
      delays: 0,
      treasury: 60,
      research: 0,
      influence: 0,
      settlements: 1,
      funding: 0,
    })
  }
}
function settle(s: Game, r: Rival) {
  const c = s.cities.find((c) => c.owner === r.id)
  if (!c) return false
  for (let j = 0; j < 143; j++) {
    const i = ((Math.abs(s.seed) % 997) + r.id * 53 + j * 73) % 143
    const tile = { x: c.x + (i % 13) - 6, y: c.y + Math.floor(i / 13) - 5 }
    if (tile.x < 0 || tile.x > 47 || tile.y < 0 || tile.y > 31 || terrain(tile) === 'Sea') continue
    if (s.cities.some((a) => distance(a, tile) < (a.owner === 0 ? 7 : 3))) continue
    if ([...s.sites, ...(s.atlas.routes || []), ...ruins, ...seats].some((a) => distance(a, tile) === 0))
      continue
    const name = ['Northgate', 'Dawn', 'Watch'][r.settlements - 1] + ' of ' + c.name
    s.cities.push({ ...tile, name, owner: r.id, pop: 6 })
    note(s, name + ' founded')
    return true
  }
  return false
}
// Spending on seats uses the same public claims the player can see in Command.
// Only unclaimed and completely vacant seats are available to a new garrison.
type Seat = { owner: number; control: number; assault: number; guard: number }
const seatsFor = (s: Game, r: Rival) =>
  (s.army.locations as Seat[]).filter((seat) => seat.owner === r.id).length
const seatTarget = (r: Rival) => (r.path === 1 ? 4 : r.path === 5 ? 2 : 0)
export function rivalObstacle(s: Game, r: Rival) {
  if (!r.score || r.research < 45) return 'Research incomplete'
  if (seatTarget(r) > seatsFor(s, r)) return 'Needs ' + seatTarget(r) + ' seats'
  if (r.path === 0 && r.settlements < 3) return 'Needs three cities'
  if (r.funding <= 0 && r.treasury < 12) return 'Needs 12 gold'
  return ''
}
function settleSeat(s: Game, r: Rival) {
  if (
    !seatTarget(r) ||
    s.sec < 4500 ||
    s.sec % 300 !== 0 ||
    r.treasury < 50 ||
    seatsFor(s, r) >= seatTarget(r)
  )
    return
  const free = (s.army.locations as Seat[]).find(
    (seat, i) =>
      seat.owner === -1 &&
      !seat.control &&
      !seat.assault &&
      !s.army.forces.some((f: { x: number; y: number }) => distance(f, seats[i]) === 0),
  )
  if (!free) return
  free.owner = r.id
  free.guard = 100
  r.treasury -= 50
  note(s, r.name + ' established a garrison at a neutral seat.')
}
function rivalMinute(s: Game, r: Rival) {
  const cities = s.cities.filter((c) => c.owner === r.id)
  if (!cities.length) {
    r.score = 0
    return
  }
  if (s.sec % 180 === 0) for (const c of cities) c.pop = Math.min(4 + s.age * 12, c.pop + 1)
  const population = cities.reduce((a, c) => a + c.pop, 0)
  // Governors invest revenue in exploration, institutions and the declared path.
  r.treasury += Math.round(8 + s.age + population / 4)
  if (r.treasury > 80 && r.settlements < Math.min(4, s.age) && settle(s, r)) {
    r.settlements++
    r.treasury -= 75
  } else if (r.treasury >= 14 && r.research < s.age * 12) {
    r.research++
    r.treasury -= 14
  }
  settleSeat(s, r)
  if (r.treasury >= 12) {
    r.influence += (r.path < 3 ? 1.25 : 1.5) + r.settlements * 0.12
    r.treasury -= 12
  }
  r.score = Math.round(
    20 +
      Math.min(145, population + 14 * r.settlements) +
      Math.min(100, 1.6 * r.research) +
      Math.min(340, r.influence * 1.8) +
      Math.min(40, r.treasury / 20),
  )
}

function updateRace(s: Game, p: ProgressState) {
  const winners: string[] = [],
    reasons: string[] = []
  for (let i = 0; i < paths.length; i++) {
    if (p.active === i) {
      const checks = objectives(s, i)
      const missing = checks.find((c) => !passes(c))
      const paid = !missing && (p.prepaid[i] > 0 || spend(s, paths[i].supply))
      const reason = missing ? missing.label : !paid ? 'Missing upkeep' : ''
      if (reason !== p.stalled) note(s, paths[i].name + (reason ? ' interrupted · ' + reason : ' resumes'))
      p.stalled = reason
      if (paid) {
        if (!p.prepaid[i]) p.prepaid[i] = 60
        p.prepaid[i]--
        p.seconds[i]++
      } else p.seconds[i] = Math.max(0, p.seconds[i] - 0.5)
      if (p.seconds[i] >= winThreshold) {
        winners.push(s.name)
        reasons.push(paths[i].name)
      }
    } else p.seconds[i] = Math.max(0, p.seconds[i] - 0.5)
  }
  for (const r of p.rivals) {
    if (s.sec === r.start - 120) note(s, r.name + ' plans to start ' + paths[r.path].name + ' in 2 minutes')
    if (s.sec < r.start) continue
    if (rivalObstacle(s, r)) {
      r.seconds = Math.max(0, r.seconds - 0.5)
      continue
    }
    if (!r.seconds) note(s, r.name + ' starts ' + paths[r.path].name + '. Respond in Rivals.')
    if (r.funding <= 0) {
      r.treasury -= 12
      r.funding = 60
    }
    r.funding--
    r.seconds++
    if (r.seconds >= winThreshold) {
      winners.push(r.name)
      reasons.push(paths[r.path].name)
    }
  }
  if (!winners.length && s.sec < endTime) return
  p.results = [
    { name: s.name, score: totalScore(s) },
    ...p.rivals.map(({ name, score }) => ({ name, score })),
  ].sort((a, b) => b.score - a.score)
  if (!winners.length) {
    winners.push(...p.results.filter((x) => x.score === p.results[0].score).map((x) => x.name))
    reasons.push('Final score · ' + p.results[0].score + '/1,000')
  }
  p.winner = winners.join(' & ')
  p.outcome = [...new Set(reasons)].join(' & ')
  p.finishedAt = s.sec
  p.nextChallenge = s.sec + 1200
  note(s, 'Victory · ' + p.winner + ' · ' + p.outcome + '. Endless realms are now open.')
}

// Every hybrid is an optional standing exchange. Only stock above the player's reserve is spent.
const hybridFamilies: [Discipline, Discipline, string, string[], string[]][] = [
  [
    'Industry',
    'Magic',
    'mana',
    [
      'Enchanted Furnace',
      'Living Belt',
      'Rune Processor',
      'Mana Dynamo',
      'Crystal Battery',
      'Weather Engine',
      'Spirit Automaton',
      'Arcane Refinery',
      'Portal Warehouse',
      'Temporal Assembler',
      'Reality Compiler',
      'Aether Loom',
    ],
    [
      'iron',
      'wood',
      'knowledge',
      'gold',
      'culture',
      'water',
      'food',
      'iron',
      'stone',
      'knowledge',
      'gold',
      'iron',
    ],
  ],
  [
    'Industry',
    'Military',
    'iron',
    [
      'Standard Equipment',
      'Modular Transport',
      'Mobile Workshop',
      'Fleet Provision',
      'Rail Mobilization',
      'Production Contracts',
      'Recovery Corps',
      'Auto Quartermaster',
      'Autonomous Supply',
      'Expeditionary Academy',
      'Sky Supply',
      'Stellar Arsenal',
    ],
    [
      'food',
      'wood',
      'stone',
      'water',
      'gold',
      'culture',
      'knowledge',
      'food',
      'gold',
      'culture',
      'food',
      'knowledge',
    ],
  ],
  [
    'Military',
    'Magic',
    'devotion',
    [
      'Pilgrim Escort',
      'Spirit Watch',
      'Sacred Standard',
      'Guardian Covenant',
      'Healing Sanctuary',
      'Ancestor Academy',
      'Divine Guard',
      'Arcane Cohort',
      'Ethereal Transport',
      'Celestial Command',
      'Realm Pilots',
      'Ascendant Standard',
    ],
    [
      'gold',
      'knowledge',
      'culture',
      'stone',
      'food',
      'knowledge',
      'iron',
      'mana',
      'gold',
      'culture',
      'water',
      'knowledge',
    ],
  ],
]
export const hybrids = hybridFamilies.flatMap(([first, second, consume, names, results]) =>
  names.map((name, i) => {
    const age = Math.floor(i / 2) + 1
    return {
      first,
      second,
      name,
      age,
      price: researchPrices[age - 1][1],
      input: { [consume]: age + 1 },
      output: { [results[i]]: age + 4 + (i % 2) },
    }
  }),
)
export function hybridNeeds(s: Game, i: number) {
  const b = hybrids[i]
  return [b.first, b.second].filter(
    (d) =>
      !s.tech.some((k) => {
        const t = byName.get(k)
        return t?.discipline === d && t.age === b.age
      }),
  )
}

// Realm terrain determines both demands and exports. A new crossing always needs paid construction.
export const templates: [string, string, string, string][] = [
  ['Verdant Expanse', 'Living forests overgrow every clearing.', 'stone', 'wood'],
  ['Ash Dominion', 'Furnace valleys need cooling water.', 'water', 'iron'],
  ['Crystal Sea', 'The sea has swallowed the granaries.', 'food', 'mana'],
  ['Iron Labyrinth', 'Endless mechanical bridges need timber.', 'wood', 'knowledge'],
  ['Skybound Reaches', 'Floating steppes are rich in rare dyes.', 'iron', 'culture'],
  ['Spirit Wilds', 'Wild courts trade blessings for stories.', 'culture', 'devotion'],
  ['Frozen Eternity', 'Sealed greenhouses keep winter at bay.', 'iron', 'food'],
  ['Dream Archive', 'Its historians collect tribute.', 'gold', 'knowledge'],
  ['Hollow Deep', 'Miners rely on imported food.', 'food', 'stone'],
  ['Clockwork Heaven', 'Machines polish every coin.', 'stone', 'gold'],
  ['Divine Court', 'Faith nourishes the sky gardens.', 'devotion', 'food'],
  ['Unwritten Realm', 'Charts become new wells.', 'knowledge', 'water'],
]
export const climates = ['Quiet', 'Wild', 'Mirrored', 'Shattered']
export const advances: [string, string][] = [
  ['Machine productivity', 'iron'],
  ['Manufacturing speed', 'wood'],
  ['Storage density', 'stone'],
  ['Transport capacity', 'gold'],
  ['Energy efficiency', 'iron'],
  ['Recycling recovery', 'wood'],
  ['Administrative capacity', 'gold'],
  ['Population health', 'food'],
  ['Research efficiency', 'knowledge'],
  ['Military coordination', 'iron'],
  ['Formation endurance', 'food'],
  ['Recovery rate', 'water'],
  ['Magical conductivity', 'mana'],
  ['Mana storage', 'mana'],
  ['Divine capacity', 'devotion'],
  ['Spell efficiency', 'mana'],
  ['Instability reduction', 'stability'],
  ['Portal throughput', 'output'],
  ['Realm stability', 'cost'],
  ['Cultural influence', 'culture'],
]
export const monuments: [string, string][] = [
  ['Artificial sun', 'food'],
  ['Planetary ring', 'stone'],
  ['Interrealm railway', 'output'],
  ['Floating continent', 'water'],
  ['Living world tree', 'wood'],
  ['Infinite library', 'knowledge'],
  ['Divine metropolis', 'devotion'],
  ['Civilization ark', 'culture'],
  ['Artificial moon', 'mana'],
  ['Stellar harvest network', 'gold'],
  ['World sanctuary', 'stability'],
  ['Planetary factory', 'iron'],
  ['Cosmic parliament', 'cost'],
  ['Reality loom', 'output'],
  ['Newborn universe', 'knowledge'],
]
const challenges: [string, string][] = [
  ['Refugees at the World Gate', 'food'],
  ['Repair the Clockwork Sky', 'iron'],
  ['Rebuild the shattered colony', 'stone'],
  ['Translate the Book of Stars', 'knowledge'],
  ['Reopen the cosmic fair', 'gold'],
  ['Plant the world tree', 'water'],
  ['Restore the floating city', 'wood'],
  ['Preserve a lost language', 'culture'],
]
export const advanceCost = (level: number) => Math.round(160 * 1.28 ** level)
export const gateCost = (current: number) => ({
  gold: 150 + current * 25,
  stone: 80 + current * 10,
  knowledge: 100 + current * 20,
})
export const colonyCost = frontCost
export const monumentCost = (count: number) => ({
  gold: 400 + count * 100,
  iron: 200 + count * 30,
  knowledge: 350 + count * 80,
})
export const realmSavings = (p: ProgressState) =>
  Math.min(0.75, p.infinite[18] * 0.035 + p.monuments.filter((i) => monuments[i][1] === 'cost').length * 0.15)
export function realmFlows(p: ProgressState, r: Realm) {
  const [, , input, output] = templates[r.type]
  const gates = p.monuments.filter((i) => monuments[i][1] === 'output').length
  const bonus = islandEffects(r)
  const factor = (bonus.restored ? 1.5 : 1) * ((r.frontier?.strain ?? 0) >= 70 ? 0.5 : 1)
  const take = Math.max(r.level, Math.ceil((5 + r.variant) * (1 - realmSavings(p)) * r.level) - bonus.depots)
  const give = Math.floor(
    ((16 + r.variant * 4) * (1 + gates * 0.25 + p.infinite[17] * 0.05) * r.level + bonus.works) * factor,
  )
  const result: Bundle = { [output]: give }
  if (bonus.archive) result.knowledge = (result.knowledge || 0) + Math.floor(bonus.archive * factor)
  return { input: { [input]: take }, output: result }
}
export const costText = (goods: Bundle) =>
  Object.entries(goods)
    .map(([k, v]) => v + ' ' + k)
    .join(' · ')
export const available = (s: Game, goods: Bundle) =>
  Object.entries(goods).every(([k, v]) => (s.res[k] || 0) >= v)
export const secular = (s: Game, resource: string) =>
  !s.magic?.name && (resource === 'mana' || resource === 'devotion')
function gain(s: Game, goods: Bundle) {
  for (const [k, v] of Object.entries(goods)) {
    if (secular(s, k)) continue
    if (k === 'stability') s.magic.instability = Math.max(0, s.magic.instability - v)
    else if (k !== 'cost' && k !== 'output') s.res[k] = (s.res[k] || 0) + v
  }
}
export function exchangeReady(s: Game, b: { input: Bundle; output: Bundle }) {
  return (
    Object.entries(b.input).every(([k, v]) => s.res[k] >= 25 + v) &&
    Object.keys(b.output).every((k) => !secular(s, k))
  )
}
function trade(s: Game, b: { input: Bundle; output: Bundle }) {
  if (!exchangeReady(s, b) || !spend(s, b.input)) return false
  gain(s, b.output)
  return true
}
function endless(s: Game, p: ProgressState) {
  p.realms.forEach((r, i) => completeSurvey(s, r, i))
  if (s.sec % 60 === 0) {
    p.infinite.forEach((level, i) => {
      if (level) gain(s, { [advances[i][1]]: level * 2 })
    })
    p.monuments.forEach((i) => gain(s, { [monuments[i][1]]: 25 }))
    p.realms.forEach((r, i) => {
      const flows = realmFlows(p, r)
      const traded = r.active && trade(s, flows)
      if (traded) r.delivered += flows.output[templates[r.type][3]]
      exportsAndStrain(s, r, i, traded)
    })
  }
  if (p.nextChallenge <= s.sec) {
    const round = Math.abs(Math.floor(s.sec / 60) + s.seed)
    const [title, resource] = challenges[round % challenges.length]
    p.challenge = {
      title,
      resource,
      amount: 200 + 50 * p.realms.length,
      reward: 350 + 100 * p.realms.length,
      due: s.sec + 360,
    }
    p.nextChallenge = s.sec + 1200 + (round % 21) * 60
    note(s, 'Realm request · ' + title + ' · 6 minutes left')
  }
  if (p.challenge && p.challenge.due <= s.sec) {
    note(s, 'The realm request expired · ' + p.challenge.title)
    p.challenge = null
  }
}

function discover(s: Game, p: ProgressState, t: Tech) {
  if (s.tech.includes(t.name)) return 'Already discovered'
  if (t.age > s.age) return 'Opens in age ' + t.age
  if (!ready(t, s.tech)) return 'Study any age ' + (t.age - 1) + ' ' + t.discipline + ' technology first'
  if (!spend(s, { knowledge: t.cost })) return 'Need ' + t.cost + ' knowledge'
  s.tech.push(t.name)
  p.queue = p.queue.filter((k) => k !== t.name)
  p.yields[t.resource] = (p.yields[t.resource] || 0) + t.rate
  note(s, 'Discovered ' + t.name + ' · +' + t.rate + ' ' + t.resource + '/min')
  return ''
}
function processQueue(s: Game, p: ProgressState) {
  // Never let a queued future age block another ready discipline.
  const next = p.queue
    .map((k) => byName.get(k))
    .find((t): t is Tech => !!t && t.age <= s.age && ready(t, s.tech))
  if (next && s.res.knowledge >= next.cost) discover(s, p, next)
}
export function progressTick(s: Game) {
  const p: ProgressState = s.progress
  ensureRivals(s)
  if (s.sec > 0 && s.sec % 60 === 0) {
    gain(s, p.yields)
    p.activeHybrids.forEach((i) => trade(s, hybrids[i]))
    if (!p.winner) for (const r of p.rivals) rivalMinute(s, r)
  }
  if (p.queue.length) processQueue(s, p)
  if (p.winner) endless(s, p)
  else if (s.sec >= commitmentTime) updateRace(s, p)
}

const validIndex = (idx: unknown, arr: readonly unknown[]): idx is number =>
  typeof idx === 'number' && Number.isInteger(idx) && idx >= 0 && idx < arr.length
export const contestCost = (r: Rival) => ({ gold: 125 * (1 + r.delays), culture: 50 * (1 + r.delays) })
// Suggest the lowest-cost path through earlier ages, without overriding explicit player picks.
export function planResearch(s: Game, t: Tech) {
  const queue: string[] = s.progress.queue
  const known = [...s.tech, ...queue],
    missing: Tech[] = []
  while (!known.includes(t.name)) {
    missing.unshift(t)
    if (ready(t, known)) break
    const prev = byName.get(t.requiresAny[0])
    if (!prev) throw Error('Invalid prerequisite for ' + t.name)
    t = prev
  }
  return missing
}
export function progressCommand(s: Game, a: string, data: unknown): string {
  const p: ProgressState = s.progress
  if (typeof data === 'string' && (a === 'study' || a === 'queue' || a === 'remove' || a === 'plan')) {
    const t = byName.get(data)
    if (!t) return 'Unknown technology'
    if (a === 'study') return discover(s, p, t) || t.name + ' discovered'
    if (a === 'plan') {
      const needs = planResearch(s, t)
      if (!needs.length) return 'Already scheduled or known'
      if (p.queue.length + needs.length > 12) return 'Not enough room in research queue'
      p.queue.push(...needs.map((x) => x.name))
      return needs.length + ' queued for research'
    }
    if (a === 'remove') {
      const old = p.queue
      p.queue = []
      for (const k of old) if (k !== data && ready(byName.get(k)!, [...s.tech, ...p.queue])) p.queue.push(k)
      return old.length - p.queue.length > 1
        ? 'Removed research and dependent entries'
        : 'Removed from the research queue'
    }
    if (p.queue.includes(data) || s.tech.includes(data)) return 'Already scheduled or known'
    if (!ready(t, [...s.tech, ...p.queue])) return 'Queue a prerequisite first'
    if (p.queue.length >= 12) return 'Research queue is full'
    p.queue.push(t.name)
    return 'Queued ' + t.name
  }
  if (a === 'hybrid' && validIndex(data, hybrids)) {
    const h = hybrids[data]
    if (!p.hybrids.includes(data)) {
      if (s.age < h.age || hybridNeeds(s, data).length) return 'Research both disciplines first'
      if (!spend(s, { knowledge: h.price })) return 'Need ' + h.price + ' knowledge'
      p.hybrids.push(data)
      note(s, 'Opened exchange · ' + h.name)
    }
    if (p.activeHybrids.includes(data)) {
      p.activeHybrids = p.activeHybrids.filter((k) => k !== data)
      return h.name + ' paused'
    }
    p.activeHybrids.push(data)
    return h.name + ' active'
  }
  if (!p.winner && a === 'commit' && validIndex(data, paths)) {
    if (s.sec < commitmentTime) return 'Commitments open at minute 90'
    if (p.active === data) {
      p.active = -1
      p.stalled = ''
      return 'Commitment suspended'
    }
    if (!objectives(s, data).every(passes)) return 'Requirements are incomplete'
    if (!p.prepaid[data] && !available(s, paths[data].supply)) return 'Gather the first minute of supplies'
    p.active = data
    p.stalled = ''
    note(s, 'Began ' + paths[data].name)
    return paths[data].name + ' announced'
  }
  if (!p.winner && a === 'contest') {
    const r = p.rivals.find((x) => x.id === data)
    if (!r || r.seconds <= 0 || r.delays >= 2) return 'No appeal available'
    if (!spend(s, contestCost(r))) return 'Insufficient resources'
    r.delays++
    r.seconds = Math.max(0, r.seconds - 90)
    r.start = s.sec + 30
    note(s, r.name + ' faces a 30-second council inquiry')
    return 'Inquiry granted · up to 90 seconds of progress reversed'
  }
  if (!p.winner) return 'Conclude the match to visit other realms'
  if (a === 'island') return frontierOrder(s, p.realms, data)
  if (a === 'gate' && validIndex(data, templates)) {
    if (secular(s, templates[data][3])) return 'Found a faith to use this gate'
    if (!spend(s, gateCost(p.realms.length))) return 'Gather the gate components first'
    const variant = (Math.abs(s.seed) + p.realms.length * 31 + data * 17) % climates.length
    p.realms.push({
      type: data,
      variant,
      level: 1,
      active: true,
      delivered: 0,
      frontier: worldChart(s.seed, p.realms.length, data),
    })
    note(s, 'Opened ' + climates[variant] + ' ' + templates[data][0])
    return 'A new colony awaits'
  }
  if (a === 'expand' && validIndex(data, p.realms)) return 'Choose an island to settle'
  if (a === 'toggle' && validIndex(data, p.realms)) {
    const realm = p.realms[data]
    realm.active = !realm.active
    return realm.active ? 'Convoys resumed' : 'Convoys suspended'
  }
  if (a === 'advance' && validIndex(data, advances)) {
    if (advances[data][1] === 'cost' && realmSavings(p) >= 0.75) return 'Realm savings are capped'
    if (secular(s, advances[data][1])) return 'Found a faith first'
    if (!spend(s, { knowledge: advanceCost(p.infinite[data]) })) return 'Not enough knowledge'
    p.infinite[data]++
    return advances[data][0] + ' · Level ' + p.infinite[data]
  }
  if (a === 'monument' && validIndex(data, monuments)) {
    if (p.monuments.includes(data)) return 'Already built'
    if (secular(s, monuments[data][1])) return 'Found a faith first'
    if (!p.realms.length) return 'Establish a colony first'
    if (!spend(s, monumentCost(p.monuments.length))) return 'Not enough supplies'
    p.monuments.push(data)
    return monuments[data][0] + ' completed'
  }
  if (a === 'respond' && p.challenge && p.challenge.due > s.sec) {
    const c = p.challenge
    if (!spend(s, { [c.resource]: c.amount })) return 'Not enough supplies'
    gain(s, { gold: c.reward, knowledge: c.reward })
    p.challenge = null
    note(s, 'Realm request fulfilled · ' + c.title)
    return 'Received ' + c.reward + ' gold and knowledge'
  }
  return 'Unavailable command'
}
