import { useState } from 'react'
import { Landmark, MapPin, PenLine, ScrollText } from 'lucide-react'
import { own } from './shared'
import type { Game, PanelProps } from './shared'
import {
  accelerateCost,
  ancestries,
  charter,
  describe,
  heritageOutput,
  homelands,
  presets,
  reformCost,
  refund,
  rivalPlan,
  traditions,
  traits,
  wonders,
} from './heritage'
import type { Charter, HeritageState, Trait } from './heritage'
import { people, peopleInit, commissionCost, type Career } from './heritagePeople'
import './heritage.css'

function time(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
type Goods = Partial<Record<string, number>>
function amounts(goods: Goods) {
  return Object.entries(goods)
    .filter(([, q]) => q)
    .map(([k, n]) => Number(n!.toFixed(2)) + ' ' + k)
    .join(' · ')
}
function afford(s: Game, goods: Goods) {
  return Object.entries(goods).every(([k, v]) => (s.res[k] || 0) >= (v || 0))
}
function Cost({ s, goods }: { s: Game; goods: Goods }) {
  return (
    <div className="htGoods">
      {Object.entries(goods).map(([k, v]) => (
        <small key={k} className={s.res[k] < (v || 0) ? 'bad' : 'muted'}>
          {v} {k}
          {s.res[k] < (v || 0) ? ' (' + Math.floor(s.res[k]) + ' held)' : ''}
        </small>
      ))}
    </div>
  )
}
function Yields({ s, draft }: { s: Game; draft?: Charter }) {
  const values = heritageOutput(s, draft)
  return (
    <div>
      <small className="muted">{draft ? 'Projected' : 'Current'} heritage and wonder income per minute</small>
      <div className="htGoods">
        {Object.entries(values)
          .filter(([, v]) => v !== 0)
          .map(([k, v]) => (
            <small key={k} className={v < 0 ? 'bad' : 'good'}>
              {v > 0 ? '+' : ''}
              {Number(v.toFixed(2))} {k}
            </small>
          ))}
      </div>
    </div>
  )
}

type TraitSelectProps = {
  label: string
  options: Trait[]
  current: string
  update: (v: string) => void
  except?: string
}
function TraitSelect({ label, options, current, update, except }: TraitSelectProps) {
  return (
    <label>
      {label}
      <select value={current} onChange={(e) => update(e.target.value)}>
        {options.map((t) => (
          <option key={t.name} disabled={t.name === except}>
            {t.name}
          </option>
        ))}
      </select>
      <small className="muted">{describe(options.find((t) => t.name === current)!)}</small>
    </label>
  )
}
function Identity({ s, send, focus }: PanelProps) {
  const h: HeritageState = s.heritage
  const [draft, edit] = useState<Charter | null>(null)
  const cost = reformCost(s)
  const free = !Object.keys(cost).length
  const extra = 'Bonuses scale up to six levels. Mana and devotion require an active faith.'
  if (!draft)
    return (
      <>
        <section className="stack">
          <button
            className="htCrest"
            onClick={() => focus(s.cities[0])}
            aria-label={'Locate ' + s.cities[0].name}
          >
            <img alt="" width="60" height="60" src="./crest.png" />
            <span>
              <strong>{s.name}</strong>
              <small>
                <MapPin size={14} />
                {s.cities[0].name}
              </small>
            </span>
          </button>
          {traits(h).map((t, i) => (
            <div key={t.name}>
              <div className="row">
                <b>{t.name}</b>
                <small className="muted">{['Ancestry', 'Homeland', 'Tradition', 'Tradition'][i]}</small>
              </div>
              <small className="muted">{describe(t)}</small>
            </div>
          ))}
          <button className="primary" onClick={() => edit(charter(s))}>
            <PenLine size={17} />
            {free ? 'Customize civilization' : 'Reform charter'}
          </button>
          {free ? (
            <small className="good">One free charter change until Age II · {time(1080 - s.sec)} left</small>
          ) : (
            <Cost s={s} goods={cost} />
          )}
        </section>
        <section className="stack">
          <Yields s={s} />
          <small className="muted">{extra}</small>
        </section>
      </>
    )
  const saved = charter(s)
  const clean = { ...draft, name: draft.name.trim(), capital: draft.capital.trim() }
  const changed =
    clean.name !== saved.name ||
    clean.capital !== saved.capital ||
    clean.ancestry !== saved.ancestry ||
    clean.homeland !== saved.homeland ||
    clean.traditions.some((n) => !saved.traditions.includes(n))
  const isDuplicate = s.cities.slice(1).some((c) => c.name.toLowerCase() === clean.capital.toLowerCase())
  const pick = presets.find(
    (p) =>
      p.homeland === draft.homeland &&
      p.ancestry === draft.ancestry &&
      p.traditions.every((t) => draft.traditions.includes(t)),
  )
  return (
    <section className="stack">
      <div className="row">
        <h3>
          <ScrollText size={18} />
          Civilization charter
        </h3>
        <button onClick={() => edit(null)}>Cancel</button>
      </div>
      <label>
        Start from a preset
        <select
          value={pick?.name ?? ''}
          onChange={(e) => {
            const p = presets.find((p) => p.name === e.target.value)
            if (p) edit({ ...p })
          }}
        >
          <option disabled value="">
            Custom
          </option>
          {presets.map((p) => (
            <option key={p.name}>{p.name}</option>
          ))}
        </select>
      </label>
      <label>
        Civilization
        <input maxLength={24} value={draft.name} onChange={(e) => edit({ ...draft, name: e.target.value })} />
      </label>
      <label>
        Capital
        <input
          maxLength={18}
          value={draft.capital}
          onChange={(e) => edit({ ...draft, capital: e.target.value })}
        />
      </label>
      {isDuplicate && <small className="bad">That city name is taken.</small>}
      <TraitSelect
        label="Ancestry"
        options={ancestries}
        current={draft.ancestry}
        update={(v) => edit({ ...draft, ancestry: v })}
      />
      <TraitSelect
        label="Homeland"
        options={homelands}
        current={draft.homeland}
        update={(v) => edit({ ...draft, homeland: v })}
      />
      <TraitSelect
        label="First tradition"
        options={traditions}
        current={draft.traditions[0]}
        except={draft.traditions[1]}
        update={(v) => edit({ ...draft, traditions: [v, draft.traditions[1]] })}
      />
      <TraitSelect
        label="Second tradition"
        options={traditions}
        current={draft.traditions[1]}
        except={draft.traditions[0]}
        update={(v) => edit({ ...draft, traditions: [draft.traditions[0], v] })}
      />
      <small className="muted">{extra} The homeland changes income and leaves the map intact.</small>
      <Yields s={s} draft={draft} />
      {free ? <small>Future reforms cost gold and culture.</small> : <Cost goods={cost} s={s} />}
      <button
        className="primary"
        disabled={!changed || !afford(s, cost) || !clean.name || !clean.capital || isDuplicate}
        onClick={() => send('heritage/charter', { ...clean, quotedGold: cost.gold ?? 0 })}
      >
        {free ? 'Adopt free charter · ' + time(1080 - s.sec) + ' left' : 'Pay and reform charter'}
      </button>
    </section>
  )
}

const ages = ['I', 'II', 'III', 'IV', 'V', 'VI']
function Wonders({ s, send, focus }: PanelProps) {
  const h: HeritageState = s.heritage
  const a = h.active
  const current = wonders.find((w) => w.name === a?.id)
  const [filter, show] = useState('available')
  const [cityNo, setCity] = useState(0)
  const [confirm, setConfirm] = useState(false)
  const cities = own(s)
  const place = cities[cityNo] ?? cities[0]
  const listed = wonders.filter((w) => {
    const finished = h.won.some((v) => v.id === w.name)
    if (a?.id === w.name) return false
    if (filter === 'available') return !finished && w.age <= s.age
    if (filter === 'finished') return finished
    return w.age === Number(filter)
  })
  return (
    <>
      {current && a && (
        <section className="stack">
          <div className="row">
            <h3>
              <Landmark size={19} />
              {current.name}
            </h3>
            <strong>{time(current.duration - a.spent - a.boost)}</strong>
          </div>
          <progress
            aria-label={current.name + ' construction'}
            max={current.duration}
            value={a.spent + a.boost}
          />
          <Race s={s} w={current} />
          <small>{describe(current)}</small>
          {a.boost < 60 && current.duration - a.spent - a.boost > 30 && (
            <>
              <button
                disabled={!afford(s, accelerateCost(current))}
                onClick={() => send('heritage/accelerate', { id: a.id })}
              >
                Hire crews to save 30 seconds
              </button>
              <Cost s={s} goods={accelerateCost(current)} />
            </>
          )}
          {confirm ? (
            <>
              <small>Stop construction to recover {amounts(refund(a)) || 'no materials'}.</small>
              <div className="grid">
                <button onClick={() => setConfirm(false)}>Keep building</button>
                <button
                  className="bad"
                  onClick={() => {
                    setConfirm(false)
                    send('heritage/stop', { id: a.id })
                  }}
                >
                  Stop building
                </button>
              </div>
            </>
          ) : (
            <div className="grid">
              <button onClick={() => focus(a.location)}>Locate city</button>
              <button onClick={() => setConfirm(true)}>Cancel project</button>
            </div>
          )}
        </section>
      )}
      <section className="stack">
        <div className="row">
          <h3>World wonders</h3>
          <span className="tag">
            {h.won.filter((v) => v.owner === 0).length} of {wonders.length} built
          </span>
        </div>
        <small>
          Each wonder belongs to a single city. Losing a race returns 70% of unused materials. Income scales
          up to six levels.
        </small>
        <div className="grid">
          <label>
            Browse
            <select value={filter} onChange={(e) => show(e.target.value)}>
              <option value="available">Available</option>
              <option value="finished">Completed</option>
              {ages.map((n, i) => (
                <option key={i} value={i + 1}>
                  Age {n}
                </option>
              ))}
            </select>
          </label>
          <label>
            Build in
            <select value={cityNo} onChange={(e) => setCity(Number(e.target.value))}>
              {cities.map((c, i) => (
                <option value={i} key={i}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
        </div>
      </section>
      {!listed.length && (
        <small className="muted">
          {filter === 'finished'
            ? 'No wonders have been completed yet.'
            : 'No other projects in this selection.'}
        </small>
      )}
      {listed.map((w) => {
        const win = h.won.find((v) => v.id === w.name)
        const city = win && s.cities.find((c) => c.x === win.location.x && c.y === win.location.y)
        return (
          <section className="stack" key={w.name}>
            <div className="row">
              <h3>{w.name}</h3>
              <span className="tag">Age {ages[w.age - 1]}</span>
            </div>
            <small>{describe(w)}</small>
            {win ? (
              <button onClick={() => focus(win.location)}>
                <MapPin size={16} />
                {city?.name ?? 'Site'} · {win.owner === 0 ? 'Yours' : 'Rival wonder'}
              </button>
            ) : (
              <>
                <Race s={s} w={w} />
                <Cost s={s} goods={w.cost} />
                {w.age > s.age ? (
                  <small className="muted">Opens at minute {(w.age - 1) * 18}</small>
                ) : (
                  !a && (
                    <button
                      className="primary"
                      disabled={!afford(s, w.cost)}
                      onClick={() => {
                        setConfirm(false)
                        send('heritage/begin', { id: w.name, x: place.x, y: place.y })
                      }}
                    >
                      Build in {place.name} · {time(w.duration)}
                    </button>
                  )
                )}
              </>
            )}
          </section>
        )
      })}
    </>
  )
}
function Race({ s, w }: { s: Game; w: (typeof wonders)[number] }) {
  const race = rivalPlan(s, w)
  return race && w.age <= s.age ? (
    <small className="bad">
      Race against {race.city.name} · finishes in {time(Math.max(0, race.deadline - s.sec))}
    </small>
  ) : null
}

function People({ s, send }: PanelProps) {
  const careers: Career[] = s.heritage.people ?? peopleInit()
  const candidates = people
    .map((p, i) => {
      const c = careers[i]
      const qualifying = p.qualifies(s)
      const ready = !c.commissioned && c.seconds >= p.needed && qualifying
      const abroad = c.abroad > s.sec
      const rank = c.commissioned ? 4 : ready ? 0 : abroad ? 3 : qualifying ? 1 : 2
      return { p, c, ready, abroad, qualifying, rank, i }
    })
    .sort((a, b) => a.rank - b.rank)
  return (
    <>
      <section className="stack">
        <h3>Great people</h3>
        <small>
          Sustain a candidate’s institution to earn a commission. Progress updates every 30 seconds. A waiting
          candidate who loses their institution leaves for a rival for three minutes.
        </small>
      </section>
      {candidates.map(({ p, c, ready, abroad, qualifying, i }) => (
        <section key={p.name} className="stack">
          <div className="row">
            <h3>{p.name}</h3>
            <span className="tag">{p.role}</span>
          </div>
          <small>{p.commission}</small>
          {c.commissioned ? (
            <small className="good">Commission complete</small>
          ) : abroad ? (
            <small className="muted">Abroad · {time(c.abroad - s.sec)} remaining</small>
          ) : ready ? (
            <button
              className="primary"
              disabled={!afford(s, commissionCost(p))}
              onClick={() => send('heritage/commission', { id: i })}
            >
              Commission · {commissionCost(p).gold} gold
            </button>
          ) : (
            <>
              <div className="row">
                <small className={qualifying ? 'good' : 'muted'}>{p.source}</small>
                <small>
                  {time(c.seconds)} / {time(p.needed)}
                </small>
              </div>
              <progress aria-label={p.role + ' qualification'} value={c.seconds} max={p.needed} />
            </>
          )}
        </section>
      ))}
    </>
  )
}
export function Heritage(props: PanelProps) {
  const [view, select] = useState(props.tab === 'wonders' || props.tab === 'people' ? props.tab : 'identity')
  return (
    <div className="htPanel stack">
      <div className="tabs">
        <button className={view === 'identity' ? 'active' : ''} onClick={() => select('identity')}>
          Identity
        </button>
        <button className={view === 'wonders' ? 'active' : ''} onClick={() => select('wonders')}>
          Wonders
        </button>
        <button className={view === 'people' ? 'active' : ''} onClick={() => select('people')}>
          Great people
        </button>
      </div>
      {view === 'identity' ? (
        <Identity {...props} key={props.s.heritage.changes} />
      ) : view === 'people' ? (
        <People {...props} />
      ) : (
        <Wonders {...props} />
      )}
    </div>
  )
}
