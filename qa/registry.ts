// Run with npx tsx qa/registry.ts [--test] from the project root.
// Use simulation exports, never the design tables, for the playable handoff.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, writeFileSync, readFileSync, rmSync } from 'node:fs'
import { strict as assert } from 'node:assert'
import { newGame } from '../src/engine'
import { seats } from '../src/shared'
import { ages, labels, goods, plots } from '../src/atlas'
import { ruins, origin, allTiles, terrain } from '../src/geo'
import * as routes from '../src/routes'
import * as gear from '../src/industry'
import * as rules from '../src/industryRules'
import { recipes as catalogue, byName, validateCatalogue } from '../src/industryCatalog'
import { methods } from '../src/industryProcesses'
import * as army from '../src/army'
import * as gov from '../src/civic'
import * as heritage from '../src/heritage'
import { commissionCost, people } from '../src/heritagePeople'
import * as arc from '../src/magic'
import * as lore from '../src/magicLore'
import * as faith from '../src/magicFaith'
import * as science from '../src/progress'
import * as realm from '../src/progressWorld'
import * as incidents from '../src/events'

const game = newGame()
const version = 1
const { technologies, disciplines, hybrids, paths, templates, climates, advances, monuments } = science
const unique = (keys: (string | number)[], family: string) => {
  assert(keys.length && keys.every((k) => k !== '' && k != null), family + ' has an empty key')
  assert.equal(new Set(keys).size, keys.length, 'Duplicate key in ' + family)
}
const nameKeys = (rows: { name: string }[], family: string) =>
  unique(
    rows.map((r) => r.name),
    family,
  )
const resources = new Set(Object.keys(labels))
const good = (id: string) => assert(resources.has(id), 'Unknown civic resource ' + id)
function bundle(b: Partial<Record<string, number>>, signed = false) {
  for (const [key, n] of Object.entries(b)) {
    good(key)
    assert(n != null && Number.isFinite(n) && (signed || n >= 0), 'Invalid amount for ' + key)
  }
}
const tech = (name: string) =>
  assert(name === 'Founding' || science.byName.has(name), 'Unknown technology ' + name)
const skill = (id: string) => assert(Object.hasOwn(lore.effects, id), 'Unknown magical effect ' + id)
const age = (n: number) => assert(ages[n - 1], 'Invalid age ' + n)
const slug = (name: string) =>
  name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
const numbered = <T extends object>(array: T[]) => array.map((obj, id) => ({ id, ...obj }))
const registry: Record<string, { source: string[]; data: object }> = {}
function add(name: string, source: string[], data: object) {
  registry[name] = { source: source.map((file) => 'src/' + file + '.ts'), data }
}

nameKeys(technologies, 'technology names')
unique(
  technologies.map((t) => t.id),
  'technology IDs',
)
const discovered = new Set<string>()
for (const t of technologies) {
  age(t.age)
  good(t.resource)
  assert(t.cost > 0 && disciplines.includes(t.discipline), 'Invalid research ' + t.name)
  t.requiresAny.forEach(tech)
}
for (let i = 0; i < technologies.length; i++) {
  const before = discovered.size
  for (const t of technologies)
    if (!t.requiresAny.length || t.requiresAny.some((name) => discovered.has(name))) discovered.add(t.name)
  if (discovered.size === before) break
}
assert.equal(discovered.size, technologies.length, 'Technology graph has unreachable nodes')
nameKeys(hybrids, 'hybrid technologies')
for (const t of hybrids) {
  age(t.age)
  for (const d of [t.first, t.second])
    assert(
      technologies.some((k) => k.age === t.age && k.discipline === d),
      'Unreachable hybrid ' + t.name,
    )
  bundle(t.input)
  bundle(t.output)
}
add('technologies', ['progress'], {
  disciplines,
  technologies,
  hybridRule: 'One discovery in each named discipline in the hybrid’s age.',
  hybrids: numbered(hybrids),
})

validateCatalogue()
const items = catalogue.map(({ name, raw, fluid, tech: unlock, buyer, value, lot, age }) => {
  tech(unlock)
  good(buyer)
  return {
    id: name,
    raw,
    fluid,
    age,
    technology: unlock,
    exchange: { lot, resource: buyer, amount: value },
  }
})
const recipes = Object.values(methods)
  .flat()
  .map((r) => {
    const required = [
      ...new Set([r.tech, r.unlock, ...Object.keys(r.cost).map((item) => byName[item].tech)]),
    ].filter((k) => k !== 'Founding')
    required.forEach(tech)
    for (const [item, n] of Object.entries(r.cost))
      assert(byName[item] && n > 0, 'Invalid input ' + item + ' for ' + r.name)
    assert(byName[r.name] && r.seconds > 0 && r.batch > 0 && r.draw > 0, 'Invalid recipe for ' + r.name)
    return {
      id: slug(r.name) + '.' + (r.id || 'standard'),
      method: r.id,
      label: r.label,
      device: r.raw ? 'gather' : 'mill',
      requiresAll: required,
      inputs: r.cost,
      outputs: { [r.name]: r.batch },
      baseSeconds: r.seconds,
      power: r.draw,
    }
  })
unique(
  recipes.map((r) => r.id),
  'recipes',
)
const producible = new Set<string>()
for (let i = 0; i < items.length; i++) {
  const before = producible.size
  for (const r of recipes)
    if (Object.keys(r.inputs).every((x) => producible.has(x)))
      for (const x of Object.keys(r.outputs)) producible.add(x)
  if (before === producible.size) break
}
assert(
  items.every((i) => producible.has(i.id)),
  'Unproducible items in the factory graph',
)
add('items', ['atlas', 'industryCatalog'], {
  resources: [...resources].map((id) => ({
    id,
    label: labels[id],
    icon: goods[id],
    startingAmount: game.res[id],
  })),
  items,
})
add('recipes', ['industryCatalog', 'industryProcesses'], { recipes })
const devices = Object.entries(gear.devices).map(([id, d]) => ({ id, ...d }))
const sites = Object.entries(plots).map(([id, p]) => ({
  id,
  ...p,
  civicIncomePerMinute: gov.yields[id] || {},
}))
for (const d of devices) {
  bundle(d.cost)
  tech(d.tech)
}
for (const s of sites) {
  bundle(s.cost)
  bundle(s.civicIncomePerMinute)
}
for (const p of gear.defaultPlans)
  for (const { config: c } of p.parts) {
    assert(Object.hasOwn(gear.devices, c.kind), 'Bad blueprint device ' + c.kind)
    if (c.item) assert(byName[c.item], 'Bad blueprint item ' + c.item)
  }
add('buildings', ['atlas', 'industry', 'industryRules', 'civic'], {
  sites,
  devices,
  floorWidth: gear.width,
  directions: gear.directions,
  blueprints: gear.defaultPlans,
  controllers: {
    signals: rules.signals,
    outputs: rules.outputs,
    options: rules.options,
    comparisons: rules.comparisons,
  },
})

nameKeys(army.roster, 'units')
unique(
  army.roster.map((u) => u.id),
  'unit IDs',
)
unique(
  army.promotions.map((p) => p.id),
  'promotion IDs',
)
for (const unit of army.roster) {
  age(unit.age)
  bundle(unit.cost)
  bundle(unit.upgradeCost)
  assert(army.trait[unit.role], 'Unknown unit role')
}
const formations = ages.map((_, i) => ({ age: i + 1, plans: army.presetPlans({ ...game, age: i + 1 }) }))
for (const { age: n, plans } of formations)
  for (const plan of plans) {
    for (const id of plan.ids) assert(army.roster[id]?.age <= n, 'Plan refers to unavailable unit')
    assert(army.stances.includes(plan.stance), 'Invalid stance')
  }
for (const aim of army.aims) {
  bundle(aim.cost)
  assert(
    army.settlements.some((p) => p.name === aim.goal),
    'Unknown campaign outcome',
  )
}
add('units', ['army', 'shared'], {
  units: army.roster,
  traits: army.trait,
  ranks: army.ranks,
  promotions: army.promotions,
  stances: army.stanceHint,
  officers: army.officerNames,
  banners: army.banners,
  formations,
  aims: army.aims,
  settlements: army.settlements,
  seats: seats.map((tile, id) => ({ id, name: army.seatNames[id], ...tile })),
})

const { governments, policies, slots, blocs, works, jobs } = gov
nameKeys(governments, 'governments')
nameKeys(policies, 'policies')
for (const g of [...governments, ...policies]) {
  age(g.age)
  assert(blocs[g.bloc], 'Unknown political bloc')
}
for (const job of jobs) bundle(job.makes)
for (const ids of Object.values(gov.governors)) for (const id of ids) assert(jobs[id], 'Unknown job ID')
for (const w of works) {
  bundle(w.cost)
  age(w.age)
  assert(gov.disciplines[w.school], 'Unknown cultural discipline')
}
add('policies', ['civic'], {
  jobs: numbered(jobs),
  governors: gov.governors,
  blocs,
  slots,
  approvalPerks: gov.approvalPerks,
  statLabels: gov.labels,
  governments: numbered(governments),
  policies: numbered(policies).map((p) => ({ ...p, slot: slots[p.bloc] })),
  culturalDisciplines: gov.disciplines,
  masterpieces: numbered(works).map((w) => ({ ...w, baseSeconds: gov.workTime(w.id) })),
  tradePrices: gov.goods,
  personalities: gov.personalities,
  diplomaticCosts: {
    gift: gov.giftCost,
    league: gov.leagueCost,
    patronage: gov.patronCost,
    pact: gov.pactCost,
  },
})
const { ancestries, homelands, traditions, presets, wonders } = heritage
for (const list of [ancestries, homelands, traditions, presets, wonders])
  nameKeys(list, 'civilization registry')
for (const p of presets)
  assert(heritage.traits(p).every(Boolean) && new Set(p.traditions).size === 2, 'Invalid preset ' + p.name)
for (const t of [...ancestries, ...homelands, ...traditions, ...wonders]) bundle(t.flow, true)
for (const w of wonders) {
  age(w.age)
  bundle(w.cost)
}
add('civilization', ['heritage', 'heritagePeople'], {
  startingCharter: heritage.charter(game),
  ancestries,
  homelands,
  traditions,
  presets,
  wonders,
  people: people.map((p, id) => ({
    id,
    name: p.name,
    role: p.role,
    condition: p.source,
    requiredSeconds: p.needed,
    commission: p.commission,
    cost: commissionCost(p),
  })),
})

const gods = lore.gods.map(([name, domain, effect, offering, lesser, greater], id) => {
  skill(effect)
  good(offering)
  return { id, name, domain, effect, offering, lesser, greater }
})
const doctrines = lore.tenets.map(([name, effect, bonus], id) => {
  skill(effect)
  return { id, name, domain: lore.domains[Math.floor(id / 4)], effect, bonus }
})
const magicalStudies = lore.schools.map((technology, id) => {
  tech(technology)
  const [effect, bonus] = lore.blessings[id]
  skill(effect)
  return { technology, effect, bonus }
})
const rituals = Array.from({ length: 2 * gods.length }, (_, id) => {
  const { d, name, gift, essence, grid, gifts, seconds, strain, time, age } = arc.mystery(game, id)
  bundle(gift)
  assert(
    grid.every((n) => arc.runes[n]) && name === (id < 12 ? gods[d].lesser : gods[d].greater),
    'Unresolved rite ' + name,
  )
  return {
    id,
    name,
    age,
    god: d,
    grid,
    offering: gift,
    essence,
    baseEffects: gifts,
    durationSeconds: seconds,
    strain,
    preparationSeconds: time,
  }
})
const study = newGame()
const quests = gods.flatMap(({ id }) =>
  lore.commissionNames[id].map((name, stage) => {
    study.magic.quests[id] = stage
    const q = arc.commission(study, id)
    assert(q && q.name === name, 'Unresolved commission ' + name)
    bundle(q.cost)
    bundle(q.reward)
    return { god: id, name, stage, age: q.age, task: q.label, goal: q.goal, cost: q.cost, reward: q.reward }
  }),
)
const aspects = (list: lore.Aspect[]) =>
  list.map(([name, effect, manaFactor, intensityFactor], id) => {
    skill(effect)
    return { id, name, effect, manaFactor, intensityFactor }
  })
const modifiers = lore.modifiers.map(([name, cost, intensity, duration, strain, effect], id) => {
  if (effect) skill(effect)
  return { id, name, cost, intensity, duration, strain, effect: effect ?? null }
})
const durations = [30, 60, 120, 300]
const spells = gods.flatMap(({ id: god }) =>
  Array.from({ length: lore.forms.length + 1 }, (_, n) => {
    const echo = n === lore.forms.length ? (god + 1) % gods.length : -1
    const weave = {
      god,
      echo,
      form: n % lore.forms.length,
      target: (god + n) % lore.targets.length,
      modifier: (god * 3 + n) % modifiers.length,
      duration: durations[(god + n) % 4],
      level: 1 + (n % 5),
    }
    const state = {
      ...game,
      age: 6,
      magic: {
        ...game.magic,
        patrons: [god, echo].filter((v) => v !== -1).map((god) => ({ god, favor: 0 })),
      },
    }
    assert(!arc.weaveError(state, weave), 'Invalid example weave')
    return { id: arc.bookID(weave), weave, base: arc.weaveInfo(state, weave) }
  }),
)
unique(
  spells.map((w) => w.id),
  'example spell IDs',
)
nameKeys(quests, 'divine commissions')
add('faith', ['magicLore', 'magic', 'magicFaith'], {
  effects: lore.effects,
  gods,
  doctrines,
  magicalStudies,
  rituals,
  quests,
  runes: arc.runes,
  shrineModes: arc.flowModes,
  holidays: faith.holidays.map(([name, label, key, amount, offsetSeconds], id) => ({
    id,
    name,
    label,
    key,
    amount,
    offsetSeconds,
  })),
  dilemmas: faith.dilemmas.map(([name, story, a, resourceA, b, resourceB], id) => ({
    id,
    name,
    story,
    choices: [
      { label: a, cost: { [resourceA]: 12 }, tension: -18, conviction: 12 },
      { label: b, gain: { [resourceB]: 24 }, tension: 24, conviction: -6 },
    ],
  })),
  forms: aspects(lore.forms),
  targets: aspects(lore.targets),
  modifiers,
  durations,
})
add('spell-examples', ['magicLore', 'magic'], {
  reference:
    'Generated combinations at zero favor without other buffs. Echo -1 denotes a single patron. A player must acquire the indicated patrons.',
  spells,
})

const victories = paths.map((p, id) => {
  tech(p.technology)
  bundle(p.supply)
  const checks = science
    .objectives(game, id)
    .map(({ label, target, less }) => ({ label, comparison: less ? '<' : '>=', target }))
  return { id, ...p, checks }
})
add('victory', ['progress'], {
  commitmentSeconds: science.commitmentTime,
  deadlineSeconds: science.endTime,
  qualifyingSeconds: science.winThreshold,
  victories,
})
assert.equal(templates.length, realm.frontiers.length)
const realms = templates.map(([name, description, input, output], id) => {
  good(input)
  good(output)
  const { title, task, landmark } = realm.frontiers[id]
  return { id, name, description, input, output, frontier: { title, task, landmark } }
})
for (const b of realm.buildings) bundle(b.cost)
for (const [, key] of [...advances, ...monuments])
  if (!['stability', 'cost', 'output'].includes(key)) good(key)
add('realms', ['progress', 'progressWorld'], {
  realms,
  climates,
  terrain: realm.terrainNames,
  buildings: realm.buildings,
  firstColonyCost: realm.frontCost(1),
  firstGateCost: science.gateCost(0),
  chart: realm.chart.map(({ q, r }, id) => ({
    id,
    q,
    r,
    adjacent: realm.border[id],
    survey: realm.surveyCost(id),
  })),
  center: realm.center,
  advances: advances.map(([name, effect], id) => ({ id, name, effect })),
  monuments: monuments.map(([name, effect], id) => ({ id, name, effect })),
})
for (const vehicle of routes.vehicles) {
  bundle(vehicle.cost)
  if (vehicle.tech) tech(vehicle.tech)
}
const products = new Map<string, string>()
for (const tile of allTiles) {
  const { key, stock } = routes.field(game, tile)
  good(key)
  assert(byName[stock], 'Unknown outpost product ' + stock)
  products.set(key, stock)
}
add('world', ['atlas', 'geo', 'engine', 'routes'], {
  outposts: {
    vehicles: routes.vehicles,
    permit: routes.permits,
    methods: routes.methods,
    stockByDeposit: Object.fromEntries(products),
  },
  ages,
  standardSeed: game.seed,
  standardStart: { cities: game.cities, sites: game.sites },
  origin,
  ruins,
  tiles: allTiles.map((t) => ({ ...t, terrain: terrain(t) })),
})

const events = incidents.events.map(([name, spec], id) => {
  const season = incidents.seasons[spec.season]
  assert(
    season && incidents.scenarios[spec.family]?.names[spec.season] === name,
    'Unknown family for ' + name,
  )
  for (const k of [spec.cost, spec.reward, season.aid, season.gift, season.atRisk]) good(k)
  assert(plots[season.helper], 'Undefined seasonal helper')
  const outcomes = ages.map((_, i) => {
    const context = { ...game, age: i + 1, atlas: { ...game.atlas, event: id } }
    const { condition, relief, rescue, amount, dividend } = incidents.eventView(context)
    assert(condition.target > 0 && condition.label, 'Missing service for ' + name)
    bundle(relief)
    bundle(rescue)
    return {
      age: i + 1,
      requirement: condition.label,
      target: condition.target,
      relief,
      rescue,
      amount,
      dividend,
    }
  })
  return { id, name, ...spec, outcomes }
})
nameKeys(events, 'seasonal incidents')
add('events', ['events'], { seasons: incidents.seasons, decisionSeconds: incidents.decisionWindow, events })

const counts: Record<string, number> = {
  Ages: ages.length,
  'World hexes': allTiles.length,
  'Treasury resources': resources.size,
  'Factory items': items.length,
  'Production recipes': recipes.length,
  'Alternate recipes': recipes.length - items.length,
  'Strategic build actions (including new settlement)': sites.length,
  'Factory devices': devices.length,
  'Regional vehicles': routes.vehicles.length,
  'Factory blueprints': gear.defaultPlans.length,
  'Automation signals': Object.keys(rules.signals).length,
  Technologies: technologies.length,
  'Hybrid projects': hybrids.length,
  Cohorts: army.roster.length,
  Promotions: army.promotions.length,
  'Formation templates per age': formations[0].plans.length,
  'Government types': governments.length,
  Policies: policies.length,
  'Political blocs': blocs.length,
  Masterpieces: works.length,
  'Civilization presets': presets.length,
  Ancestries: ancestries.length,
  Homelands: homelands.length,
  Traditions: traditions.length,
  Wonders: wonders.length,
  'Great people': people.length,
  Patrons: gods.length,
  Doctrines: doctrines.length,
  'Divine commissions': quests.length,
  Rituals: rituals.length,
  'Spell forms': lore.forms.length,
  'Spell modifiers': modifiers.length,
  'Generated spell examples': spells.length,
  Dilemmas: faith.dilemmas.length,
  'Event scenarios': incidents.scenarios.length,
  'Seasonal event variants': events.length,
  'Victory paths': victories.length,
  'Realm templates': realms.length,
  'Realm buildings': realm.buildings.length,
  'Endless advancements': advances.length,
  Megastructures: monuments.length,
}
function json(content: unknown) {
  return (
    JSON.stringify(
      content,
      (key, v) => {
        if (typeof v === 'number') assert(Number.isFinite(v), 'Nonfinite value in ' + key)
        assert(
          typeof v !== 'function' && !(v instanceof Map || v instanceof Set),
          'Unexpected runtime-only value ' + key,
        )
        return v
      },
      2,
    ) + '\n'
  )
}
const entries = Object.entries(registry).map(([family, { source, data }]) => {
  const file = family + '.json'
  const content = json({ version, family, source, data })
  const sha256 = createHash('sha256').update(content).digest('hex')
  return { file, sha256, source, content }
})
const manifest = json({
  version,
  game: 'The Ascendant Age',
  counts,
  files: entries.map(({ file, sha256, source }) => ({ file, sha256, source })),
})
let tests =
  'No simulation tests requested for this export. Run `npx tsx qa/registry.ts --test` to include the current Vitest results.'
if (process.argv.includes('--test')) {
  mkdirSync('design/data', { recursive: true })
  const file = 'design/data/.test-' + process.pid + '.json'
  let report
  try {
    execFileSync(
      process.execPath,
      ['node_modules/vitest/vitest.mjs', 'run', '--reporter=json', '--outputFile=' + file],
      { stdio: 'inherit' },
    )
    report = JSON.parse(readFileSync(file, 'utf8'))
  } finally {
    rmSync(file, { force: true })
  }
  assert(report.success && report.numTotalTests > 0, 'Vitest did not pass')
  tests =
    'Vitest passed ' +
    report.numPassedTests +
    ' of ' +
    report.numTotalTests +
    ' tests across ' +
    report.testResults.length +
    ' files during this export. This run covers the simulation and content logic. Browser and device checks are separate.'
}
const guide = [
  '# The Ascendant Age content registry',
  '',
  'Read [manifest.json](data/manifest.json) first. Load the JSON families relevant to the task. Each file identifies the version, family, TypeScript sources and its own data. The manifest includes the SHA-256 digest of each UTF-8 file. Version 1 describes the export format.',
  '',
  'The running game reads TypeScript content definitions. Change those sources and run `npx tsx qa/registry.ts --test` to regenerate these documents. Omit `--test` for content validation only. Generated files overwrite previous exports.',
  '',
  '## Validation',
  '',
  'Passed. The exporter checks identifiers, technology prerequisites, production reachability, construction costs, unit and formation references, presets, magical effects and recipes, quest names, seasonal costs, realm connections to objectives and victory prerequisites. Passing these structural checks leaves economic balance and human playtime to playtesting.',
  '',
  tests,
  '',
  '## Reading the data',
  '',
  '- Treasury resources use lower-case keys. Factory stocks use item names. Each item’s exchange rate converts one lot into the listed treasury amount. A production recipe uses all listed inputs and requires all listed technologies. Basic production has an empty method code in the simulation.',
  '- IDs follow the running simulation. Numeric references are zero-based indexes within the relevant family. Ages start at 1. Technologies are referenced by name. The Founding marker means no research is needed.',
  '- Durations use simulation seconds unless a property specifies another unit. The world file records the standard seed and starting cities. Other seeds vary city locations. The world and realms use different grids.',
  '- The spell file contains generated examples, separate from authored content. Use the indexed forms, targets, patrons and modifiers in faith.json to interpret the weave fields. Ritual gifts reflect the base effect without patronage.',
  '- Formation templates resolve actual unit IDs separately for each age. Seasonal events expand the underlying scenario families by season. Site actions, devices, wonders and realm structures are different categories.',
  '- Costs and action effects that depend on current game state still require the simulation code. For instance, the colony cost in a realm scales with level, while city needs depend on workers, household counts and policies. These exports contain data and reference cases, with no executable callbacks.',
  '',
  '## Data families',
  '',
  ...entries.map((e) => '- [' + e.file + '](data/' + e.file + ')'),
  '',
  '## Record counts',
  '',
  '| Category | Count |',
  '| --- | ---: |',
  ...Object.entries(counts).map(([name, n]) => '| ' + name + ' | ' + n + ' |'),
  '',
].join('\n')
mkdirSync('design/data', { recursive: true })
for (const entry of entries) writeFileSync('design/data/' + entry.file, entry.content)
writeFileSync('design/data/manifest.json', manifest)
writeFileSync('design/registry.md', guide)
console.log('Validated and wrote', entries.length, 'registry families and manifest.')
console.table(counts)
console.log(tests)
