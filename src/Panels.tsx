import { difficulties } from './scenario'
import { EventCard } from './EventCard'
import { Field } from './Routes'
import { useState, useRef, useEffect } from 'react'
import {
  Trophy,
  Crown,
  BookOpen,
  ChevronRight,
  Compass,
  HandCoins,
  Landmark,
  Scroll,
  Users,
  Globe,
  Settings,
  Flag,
  Save,
  FileUp,
  Download,
  Trash2,
  Music,
  MapPin,
  ChartNoAxesCombined,
} from 'lucide-react'
import { type PanelProps, seats, distance, own, type Game, type Send } from './shared'
import { Sprite, Art } from './Map'
import { plots, goods, labels, affordable, costOf, placeIssue, time } from './atlas'
import { terrain, equal, loot, ruins } from './geo'
import { slots, readData, saveSlot, loadSlot, download } from './persistence'
import { surveyTime } from './engine'
import { seatNames, markers } from './army'
import { totalScore } from './progress'

export function Price({ s, cost }: { s: Game; cost: Record<string, number> }) {
  return (
    <span className="price">
      {Object.entries(cost).map(([k, n]) => (
        <span className={s.res[k] < n ? 'bad' : ''} key={k} title={labels[k]}>
          <Art id={goods[k]} size={20} />
          {n}
        </span>
      ))}
    </span>
  )
}
export function Build({
  s,
  choose,
  open,
}: {
  s: Game
  choose: (k: string) => void
  open: PanelProps['open']
}) {
  return (
    <div className="stack">
      <button className="row jump" onClick={() => open('industry')}>
        <Art id={10} size={34} />
        <span className="grow">
          Factory floor<small>Machines, belts, power and blueprints</small>
        </span>
        <ChevronRight size={18} />
      </button>
      <h3>Settlement buildings</h3>
      <div className="catalog">
        {Object.entries(plots).map(([k, p]) => (
          <button className="row" key={k} onClick={() => choose(k)} disabled={!affordable(s, p.cost)}>
            <Sprite id={p.icon} size={62} />
            <span className="grow">
              <strong>{p.name}</strong>
              <small>{p.effect}</small>
              <Price s={s} cost={p.cost} />
            </span>
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
    </div>
  )
}
export function Inspect({
  s,
  selected,
  open,
  send,
  choose,
  close,
}: PanelProps & { choose: (k: string) => void; close: () => void }) {
  const [sure, confirm] = useState(false)
  const t = selected!,
    site = s.sites.find((a) => equal(a, t)),
    city = s.cities.find((a) => equal(a, t))
  const idx = seats.findIndex((a) => equal(a, t)),
    ruin = ruins.some((a) => equal(a, t)),
    seen = s.atlas.seen.includes(t.x + t.y * 48),
    trip = s.atlas.expeditions.find((a) => equal(t, a))
  const data = site ? plots[site.kind] : null,
    exp = loot(t, s.seed)
  const upgrade = site ? costOf(site.kind, site.level + 1) : {}
  const list = markers(s).filter((m) => !m.enemy),
    distanceFrom = Math.min(...own(s).map((c) => distance(c, t)))
  const icon = city
    ? city.owner === 0
      ? 0
      : city.owner === 6
        ? 6
        : 8
    : data
      ? data.icon
      : ruin
        ? 7
        : idx >= 0
          ? 5
          : exp.key === 'mana'
            ? 16
            : 17
  return (
    <div className="stack">
      <div className="row">
        <Sprite id={icon} size={85} />
        <div className="grow">
          <h3>
            {city?.name || data?.name || (ruin ? 'Ancient ruins' : idx >= 0 ? seatNames[idx] : terrain(t))}
          </h3>
          <small>
            {t.x}, {t.y} · {terrain(t)} · {distanceFrom === 0 ? 'City center' : distanceFrom + ' hexes away'}
          </small>
          {city && (
            <p>
              {city.owner === 0 ? s.name : city.owner === 6 ? 'Independent city' : 'Rival civilization'} ·{' '}
              {city.pop} households
            </p>
          )}
          {site && (
            <p>
              Level {site.level} · {data?.effect}
            </p>
          )}
        </div>
      </div>
      {site && data && (
        <>
          <button className="primary" onClick={() => open(data.panel, data.tab)}>
            Manage{' '}
            {
              (
                {
                  industry: 'factory',
                  magic: 'worship',
                  army: 'forces',
                  civic: 'economy',
                  progress: 'research',
                } as Record<string, string>
              )[data.panel]
            }
          </button>
          <button
            disabled={site.level >= s.age + 2 || !affordable(s, upgrade)}
            className="row"
            onClick={() => send('map/upgrade', t)}
          >
            {site.level >= s.age + 2 ? 'Age limit reached' : 'Upgrade to level ' + (site.level + 1)}
            {site.level < s.age + 2 && <Price s={s} cost={upgrade} />}
          </button>
          <button
            onClick={() => {
              if (!sure) confirm(true)
              else {
                send('map/demolish', t)
                close()
              }
            }}
            className="danger"
          >
            <Trash2 size={15} /> {sure ? 'Confirm removal · salvage up to 50%' : 'Dismantle'}
          </button>
        </>
      )}
      {city &&
        (city.owner === 0 ? (
          <>
            <button className="primary" onClick={() => open('civic')}>
              Manage city
            </button>
            <div className="grid">
              <button onClick={() => open('industry')}>Factory floor</button>
              <button onClick={() => open('heritage')}>Civilization</button>
            </div>
          </>
        ) : (
          <button className="primary" onClick={() => open('civic', 'Diplomacy')}>
            Open diplomacy
          </button>
        ))}
      {seen && !ruin && !city && !site && idx < 0 && (
        <Field {...{ s, send, selected, open, tab: '', focus: () => {} }} />
      )}
      {idx >= 0 && (
        <>
          <p>This is a strategic seat. Supply four to pursue the Sovereign Banner.</p>
          <button onClick={() => open('army', 'seats')}>Strategic seats</button>
        </>
      )}
      {!city && !site && (
        <>
          <section>
            <h3>{seen ? 'Survey complete' : trip ? 'Survey underway' : 'Survey the land'}</h3>
            <p>
              {seen
                ? 'Your crew has returned with the local resources.'
                : trip
                  ? 'Your expedition will return in ' + (trip.due - s.sec) + 's.'
                  : 'Recover ' +
                    exp.value * (ruin ? 3 : 1) +
                    ' ' +
                    labels[exp.key] +
                    (ruin ? ' and 15 culture' : '') +
                    ' in ' +
                    surveyTime(s, t) +
                    ' seconds.'}
            </p>
            {!seen && !trip && (
              <button className="primary" disabled={s.res.food < 3} onClick={() => send('map/explore', t)}>
                Send expedition · 3 food
              </button>
            )}
          </section>
          {!ruin && idx === -1 && (
            <div className="grid">
              <button disabled={!!placeIssue(s, t, 'farm')} onClick={() => open('build')}>
                Build here
              </button>
              <button disabled={!!placeIssue(s, t, 'city')} onClick={() => choose('city')}>
                Settle here
              </button>
            </div>
          )}
        </>
      )}
      {!!list.length && (
        <section>
          <h3>Orders</h3>
          {list.map((m) => (
            <button
              className="row full"
              key={m.id}
              onClick={() => {
                send('army/move', { ...t, id: m.id })
                close()
              }}
            >
              <Flag size={16} /> Send {m.name} here
            </button>
          ))}
        </section>
      )}
    </div>
  )
}
export function Menu({ s, open }: PanelProps) {
  const links = [
    ['progress', 'victory', 'Paths to victory', Trophy],
    ['progress', 'rivals', 'Rival empires', Flag],
    ['heritage', 'identity', 'Civilization', Crown],
    ['heritage', 'wonders', 'World wonders', Landmark],
    ['heritage', 'people', 'Great people', Users],
    ['civic', 'Diplomacy', 'Diplomacy', HandCoins],
    ['civic', 'Council', 'Government', Scroll],
    ['civic', 'Culture', 'Culture', Music],
    ['civic', 'Ledger', 'Resource ledger', ChartNoAxesCombined],
    ['log', '', 'Chronicle', BookOpen],
    ['progress', 'realms', 'Endless realms', Globe],
    ['routes', '', 'Outposts', MapPin],
    ['help', '', 'How to play', Compass],
    ['save', '', 'Save & load', Save],
    ['settings', '', 'Game settings', Settings],
  ] as const
  return (
    <div className="stack">
      <div className="row">
        <h3>{s.name}</h3>
        <span className="tag">{totalScore(s)} points</span>
      </div>
      <div className="grid menu">
        {links.map(([k, t, name, Icon]) => (
          <button key={name} onClick={() => open(k, t)}>
            <Icon size={19} />
            {name}
          </button>
        ))}
      </div>
    </div>
  )
}
export function Log({ s, send, open }: PanelProps) {
  return (
    <div className="stack">
      <EventCard s={s} send={send} open={open} />
      <button className="row jump" onClick={() => open('help')}>
        <Compass size={22} />
        Field guide
        <ChevronRight size={18} />
      </button>
      {s.log.map((msg, i) => (
        <div className="entry" key={i}>
          <small>{msg.split(' ')[0]}</small>
          <span>{msg.slice(msg.indexOf(' '))}</span>
        </div>
      ))}
    </div>
  )
}
export function Guide({ open }: PanelProps) {
  return (
    <div className="stack guide">
      <h3>Found your civilization</h3>
      <p>
        You rule Aurelia. Your first four sites already serve the city. Pan and pinch to explore, or use the
        globe to cross the continent. Select any hex to see its actions.
      </p>
      {(
        [
          [
            14,
            'Choose your heritage',
            'Give your people a name and pick their traditions before the first Turning.',
            'heritage',
            'identity',
          ],
          [
            9,
            'Develop the valley',
            'Choose a building and tap a free hex inside your border. Open an existing site to upgrade it. Found another city 3–10 hexes away.',
            'build',
            '',
          ],
          [
            10,
            'Automate production',
            'Use the factory floor to connect gatherers, mills and depots. Inspect the starter line, place blueprints and sell your surplus.',
            'industry',
            '',
          ],
          [
            11,
            'Write a living faith',
            'Choose a patron, name your faith and choose two tenets. Channel mana through shrines, design spells and send pilgrims.',
            'magic',
            '',
          ],
          [
            12,
            'Raise your banners',
            'Recruit a company and maintain its supply. Select a destination on the map or dispatch a company from Seats.',
            'army',
            '',
          ],
          [
            13,
            'Discover new technologies',
            'Spend knowledge in any discipline. Each Great Turning opens another age, every 18 minutes through minute 90.',
            'progress',
            'research',
          ],
          [
            8,
            'Govern and trade',
            'Set household assignments, choose laws, commission masterpieces and negotiate with rival cities.',
            'civic',
            '',
          ],
          [
            7,
            'Claim victory',
            'Each path can be pursued independently. At 90 minutes commit to a victory project for eight minutes. Otherwise score decides at 120. Continue in endless realms.',
            'progress',
            'victory',
          ],
        ] as const
      ).map(([icon, title, text, key, tab]) => (
        <button key={title} className="row jump" onClick={() => open(key, tab)}>
          <Art id={icon} size={32} />
          <span className="grow">
            {title}
            <small>{text}</small>
          </span>
          <ChevronRight size={15} />
        </button>
      ))}
      <p>
        Tap the time controls to pause and keep giving orders. Groundtide lasts six minutes. During the three
        minutes of Skytide, mana generation rises by 30%. Watch the bell for time-limited decisions.
      </p>
    </div>
  )
}
export function SavePanel({
  s,
  send,
  open,
  toast,
}: {
  s: Game
  send: Send
  open: PanelProps['open']
  toast: (msg: string) => void
}) {
  const [rows, setRows] = useState<Awaited<ReturnType<typeof loadSlot>>[]>([])
  const [confirm, setConfirm] = useState(''),
    [seed, setSeed] = useState(String(Math.floor(Math.random() * 1e7)))
  const [difficulty, level] = useState(2),
    [workshop, setWorkshop] = useState(true)
  const file = useRef<HTMLInputElement>(null)
  function refresh() {
    Promise.all(slots.map((k) => loadSlot(k).catch(() => undefined))).then(setRows)
  }
  useEffect(refresh, [])
  function ask(key: string, fn: () => void) {
    if (confirm !== key) return setConfirm(key)
    setConfirm('')
    fn()
  }
  return (
    <div className="stack">
      <small>
        World seed {s.seed} · {s.atlas.difficulty || 'Standard'} · Automatic saves rotate every simulation
        minute. Export for a permanent copy.
      </small>
      {slots.map((k, i) => {
        const row = rows[i]
        const save = async () => {
          try {
            await saveSlot(k, s)
            refresh()
            toast('Chronicle saved')
          } catch {
            toast('Save failed. Export your game instead.')
          }
        }
        return (
          <section key={k} className="row">
            <div className="grow">
              <b>{k}</b>
              <small style={{ display: 'block' }}>
                {row
                  ? row.s.cities[0].name +
                    ' · ' +
                    time(row.s.sec) +
                    ' · ' +
                    new Date(row.date).toLocaleTimeString()
                  : 'Empty'}
              </small>
            </div>
            {i < 3 && (
              <button onClick={() => (row ? ask('s' + i, save) : save())}>
                {confirm === 's' + i ? 'Replace?' : 'Save'}
              </button>
            )}
            {row && (
              <button onClick={() => ask('l' + i, () => send('load', row.s))}>
                {confirm === 'l' + i ? 'Confirm?' : 'Load'}
              </button>
            )}
          </section>
        )
      })}
      <div className="grid">
        <button onClick={() => download(s)}>
          <Download size={16} /> Export
        </button>
        <button onClick={() => file.current?.click()}>
          <FileUp size={16} /> Import
        </button>
      </div>
      <input
        ref={file}
        type="file"
        accept=".json"
        hidden
        onChange={async (e) => {
          const f = e.target.files?.[0]
          if (!f) return
          try {
            const raw = readData(await f.text())
            if (window.confirm('Replace your current world with this save?')) send('load', raw)
          } catch {
            toast('Unsupported or damaged save')
          }
        }}
      />
      <section className="stack">
        <h3>Start a new world</h3>
        <label>
          World seed
          <input
            inputMode="numeric"
            value={seed}
            onChange={(e) => setSeed(e.target.value.replace(/[^0-9]/g, '').slice(0, 9))}
          />
        </label>
        <label>
          Difficulty
          <select value={difficulty} onChange={(e) => level(+e.target.value)}>
            {difficulties.map((d, i) => (
              <option key={i} value={i}>
                {d.name}
              </option>
            ))}
          </select>
        </label>
        <small>{difficulties[difficulty].description}</small>
        <button role="switch" className="row" aria-checked={workshop} onClick={() => setWorkshop(!workshop)}>
          Starter production line<span className="good">{workshop ? 'On' : 'Off'}</span>
        </button>
        <button
          className="danger"
          disabled={!seed}
          onClick={() => ask('new', () => send('new', { seed: Number(seed), difficulty, workshop }))}
        >
          {confirm === 'new' ? 'Confirm new game' : 'New game'}
        </button>
      </section>
    </div>
  )
}

export function Trend({ s, id }: { s: Game; id: string }) {
  const rows = s.atlas.trend || []
  if (rows.length < 2) return null
  const data = rows.slice(-60).map((r) => r[id] || 0),
    lo = Math.min(...data),
    hi = Math.max(...data)
  const delta = data[data.length - 1] - data[0]
  const points = data
    .map((n, i) => (i * 64) / (data.length - 1) + ',' + (22 - (20 * (n - lo)) / (hi - lo || 1)))
    .join(' ')
  return (
    <svg
      width={67}
      height={24}
      viewBox="0 0 67 24"
      aria-label={'Change over ' + (data.length - 1) / 2 + ' minutes: ' + delta.toFixed(1)}
    >
      <title>
        Stock · {time((data.length - 1) * 30)} · {delta.toFixed(1)} change
      </title>
      <polyline points={points} fill="none" strokeWidth={1.6} stroke={delta >= 0 ? '#a6dda9' : '#ed9879'} />
    </svg>
  )
}
