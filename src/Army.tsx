import { useState, useEffect } from 'react'
import {
  Flag,
  Castle,
  Compass,
  MapPin,
  Medal,
  Shield,
  HandHeart,
  Package,
  ChevronDown,
  Users,
  Sparkles,
  ChevronsUp,
  Landmark,
  Crown,
  Cross,
  Eye,
  Footprints,
  Cog,
} from 'lucide-react'
import { distance, seats } from './shared'
import { terrain } from './geo'
import type { PanelProps, Game, Tile } from './shared'
import {
  roster,
  stats,
  capacity,
  marchingTime,
  ranks,
  seatNames,
  promotionRank,
  price,
  presetPlans,
  nextTier,
  armyData,
  merits,
  vocation,
  stances,
  stanceHint,
  trait,
  seatStatus,
  aims,
  settlements,
  politics,
  forecast,
} from './army'
import type { Force } from './army'
import { civicPact } from './civic'
import './army.css'

const fmt = (n: number) => (n < 60 ? n + 's' : Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0'))
const show = (n: number) => Number(n.toFixed(2))
const units = (ids: number[]) =>
  Array.from(new Set(ids))
    .map((id) => {
      const n = ids.filter((i) => i === id).length
      return (n > 1 ? n + '× ' : '') + roster[id].name
    })
    .join(', ')
const icon = {
  Core: Users,
  Guard: Castle,
  Swift: Footprints,
  Guardian: Shield,
  Elite: Crown,
  Medic: Cross,
  Carrier: Package,
  Automaton: Cog,
  Mystic: Sparkles,
  Scout: Eye,
  Officer: Medal,
}
function Cost({ s, cost, time }: { s: Game; cost: Record<string, number>; time: number }) {
  return (
    <div className="army-cost">
      {Object.entries(cost).map(([k, v]) => (
        <span key={k} className={s.res[k] < v ? 'bad' : ''}>
          {v} {k === 'gold' ? 'coin' : k}
        </span>
      ))}
      <span className="muted">{fmt(time)}</span>
    </div>
  )
}
function Ready({ s, cost }: { s: Game; cost: Record<string, number> }) {
  return (
    <>
      {Object.entries(cost)
        .filter(([k, v]) => s.res[k] < v)
        .map(([k, v]) => (
          <small className="bad" key={k}>
            Need {Math.ceil(v - s.res[k])} more {k === 'gold' ? 'coin' : k}
          </small>
        ))}
    </>
  )
}
const payable = (s: Game, cost: Record<string, number>) =>
  Object.entries(cost).every(([k, v]) => s.res[k] >= v)
const tabs = ['forces', 'recruit', 'seats', 'campaigns', 'plans']
type PageProps = PanelProps & {
  go: (name: string) => void
  dispatch: (id: string) => void
  reinforce: (id: string) => void
}
function ForceCard({ props, f }: { props: PageProps; f: Force }) {
  const [expanded, setExpanded] = useState(false)
  const [quit, setQuit] = useState(false)
  const { s, focus, send, selected, dispatch, reinforce } = props
  const data = stats(s, f)
  const rank = promotionRank(f)
  const active = !f.returning
  const order = (a: string, p: Record<string, unknown> = {}) => send('army/' + a, { id: f.id, ...p })
  function mapOrder(a: string, target: Tile) {
    order(a, { x: target.x, y: target.y })
  }
  const upgrades = nextTier(s, f),
    modernize = price(s, upgrades, f, true)
  const place = seatNames[seats.findIndex((p) => distance(f, p) === 0)] ?? f.x + ', ' + f.y
  return (
    <section className="army-card">
      <div className="row">
        <strong>
          <Shield size={16} />
          {f.name}
        </strong>
        <button onClick={() => focus(f)} aria-label={'Locate ' + f.name}>
          <MapPin size={16} />
          {place}
        </button>
      </div>
      {f.training && (
        <div className="army-box">
          <div className="row">
            <small>
              {f.training.upgrade ? 'Reorganizing' : 'Training'} · {units(f.training.applied)}
            </small>
            <b>{fmt(f.training.end - s.sec)}</b>
          </div>
          <progress max={f.training.end - f.training.began} value={s.sec - f.training.began} />
        </div>
      )}
      {!!f.ids.length && (
        <>
          <small>{units(f.ids)}</small>
          <div className="army-summary">
            <span>
              <b>{data.power}</b>Power
            </span>
            <span>
              <b className={f.reserves < 60 ? 'bad' : ''}>{fmt(f.reserves)}</b>Supply
            </span>
            <span>
              <b>{Math.round(f.morale)}%</b>Morale
            </span>
          </div>
          <div className="row">
            <small className={f.action === 'Contested' ? 'bad' : 'good'}>
              {f.action}
              {f.to
                ? ' · ' +
                  f.to.x +
                  ', ' +
                  f.to.y +
                  ' · ' +
                  fmt(Math.max(1, marchingTime(f, f.to, data.perHex) - f.travel))
                : ''}
              {f.drill > s.sec ? ' · ' + fmt(f.drill - s.sec) : ''}
            </small>
            <small>
              {ranks[rank]} · {f.ids.length}/8
            </small>
          </div>
          {f.shortage && !f.convoy && <small className="bad">Supply blocked · food or coin is low</small>}
          {f.convoy && <small>Supplies en route · {fmt(f.convoy.arrive - s.sec)}</small>}
          <div className="grid">
            <button className="primary" disabled={!active} onClick={() => dispatch(f.id)}>
              <Flag size={15} />
              Send to seat
            </button>
            <button onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>
              {expanded ? 'Close' : 'Manage'}{' '}
              {rank > f.perks.length ? <Medal size={15} /> : <ChevronDown size={15} />}
            </button>
          </div>
          {expanded && (
            <>
              <h3>Orders</h3>
              {f.waypoints.length > 0 && (
                <small>Next · {f.waypoints.map((tile) => tile.x + ', ' + tile.y).join(' → ')}</small>
              )}
              <div className="row">
                <small>
                  {selected
                    ? 'Map selection · ' + selected.x + ', ' + selected.y + ' · ' + terrain(selected)
                    : 'Select a map hex to march or patrol.'}
                </small>
              </div>
              <div className="grid">
                <button
                  disabled={!active || !selected}
                  onClick={() => selected && mapOrder('move', selected)}
                >
                  March
                </button>
                <button
                  disabled={!active || !selected || distance(f, selected) === 0}
                  onClick={() => selected && mapOrder('patrol', selected)}
                >
                  Patrol
                </button>
                <button disabled={!active} onClick={() => order('hold')}>
                  Hold here
                </button>
                <button disabled={!active} onClick={() => order('home')}>
                  Return to depot
                </button>
              </div>
              {selected && f.to && (
                <button
                  disabled={!active || f.waypoints.length >= 7}
                  onClick={() => mapOrder('queue', selected)}
                >
                  Add destination to march · {1 + f.waypoints.length}/8
                </button>
              )}
              <label>
                Posture
                <select value={f.stance} onChange={(e) => order('stance', { stance: e.target.value })}>
                  {stances.map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
              <small>{stanceHint[f.stance]}</small>
              <div className="row">
                <small>
                  Health {Math.ceil(f.health)}% · Cohesion {Math.ceil(f.cohesion)}%
                </small>
                <small>{data.perHex}s / hex</small>
              </div>
              {(f.cohesion < 100 || f.morale < 100) && (
                <button disabled={armyData(s).renown < 25} onClick={() => order('emblem')}>
                  Rally +35 cohesion and morale · 25 renown
                </button>
              )}
              <h3>Command · {f.commander}</h3>
              <div className="row">
                <small>
                  {ranks[rank]} · {Math.floor(f.xp)} XP
                </small>
                <small>
                  {rank < 5 ? Math.ceil((rank + 1) * 100 - f.xp) + ' to next rank' : 'Highest rank'}
                </small>
              </div>
              <progress max={100} value={rank === 5 ? 100 : f.xp % 100} />
              {f.perks.map((i) => (
                <small className="good" key={i}>
                  {merits[i]} · {vocation(f)[i].effect}
                </small>
              ))}
              {rank > f.perks.length && (
                <>
                  <small className="good">Choose a promotion · {vocation(f)[0].role}</small>
                  <div className="grid">
                    {merits.map((m, i) =>
                      f.perks.includes(i) ? null : (
                        <button key={m} onClick={() => order('promote', { perk: i })}>
                          {vocation(f)[i].effect}
                        </button>
                      ),
                    )}
                  </div>
                </>
              )}
              <button
                disabled={!active || f.drill > s.sec || f.xp >= 500 || s.res.food < 4 || s.res.gold < 4}
                onClick={() => order('drill')}
              >
                Drill · +50 XP · 45s · 4 food + 4 coin
              </button>
              <small>Drills cancel your orders and suspend seat control.</small>
              <h3>Supply</h3>
              <small>
                Per minute · {show(data.food)} food + {show(data.gold)} coin
                <br />
                Supply run · {fmt(data.delivery)} from the nearest fort or city
              </small>
              <div className="grid">
                <button onClick={() => order('auto')}>Auto-supply {f.auto ? 'on' : 'off'}</button>
                <button onClick={() => order('convoy')} disabled={!!f.convoy || f.reserves >= 240}>
                  Top up
                </button>
              </div>
              <small>Without supplies, the company returns to recover.</small>
              <button
                disabled={f.refit > s.sec || s.res.iron < 2 * f.ids.length}
                onClick={() => order('refit')}
              >
                {f.refit > s.sec
                  ? 'Gear · ' + fmt(f.refit - s.sec) + ' left'
                  : 'Gear up · +25% power for 3 min · ' + 2 * f.ids.length + ' iron'}
              </button>
              <h3>Formation</h3>
              <div className="grid">
                <button disabled={!!f.training || f.ids.length >= 8} onClick={() => reinforce(f.id)}>
                  Add cohort
                </button>
                <button onClick={() => order('save')}>Save as plan</button>
              </div>
              {upgrades.some((id, i) => id !== f.ids[i]) && (
                <>
                  <small>Upgrade to {units(upgrades)}</small>
                  <Cost s={s} {...modernize} />
                  <button
                    disabled={!!f.training || !payable(s, modernize.cost)}
                    onClick={() => order('upgrade')}
                  >
                    Modernize company
                  </button>
                </>
              )}
              {!quit ? (
                <button disabled={!!f.training} onClick={() => setQuit(true)}>
                  Retire company
                </button>
              ) : (
                <>
                  <small>
                    Disband this company permanently and preserve {Math.floor(f.xp / 50)} knowledge?
                  </small>
                  <div className="grid">
                    <button onClick={() => setQuit(false)}>Cancel</button>
                    <button
                      className="bad"
                      disabled={!!f.training}
                      onClick={() => order('retire', { confirm: true })}
                    >
                      Disband
                    </button>
                  </div>
                </>
              )}
            </>
          )}
        </>
      )}
    </section>
  )
}
function Forces(props: PageProps) {
  const { s, go, reinforce } = props
  const a = armyData(s)
  return (
    <>
      {!a.forces.length ? (
        <section className="army-card">
          <div className="row">
            <h3>Raise your first banner</h3>
            <Shield size={23} />
          </div>
          <p>
            Recruit a company, then send it to a seat. Start with the three unclaimed seats near your capital.
          </p>
          <button className="primary" onClick={() => reinforce('')}>
            <Users size={16} />
            Recruit a company
          </button>
          <button onClick={() => go('seats')}>
            <Compass size={16} />
            Scout the seven seats
          </button>
        </section>
      ) : (
        <>
          <div className="row">
            <h3>Companies · {a.forces.length}/12</h3>
            <button onClick={() => reinforce('')}>
              <Users size={16} />
              Recruit
            </button>
          </div>
          {a.forces.map((f) => (
            <ForceCard key={f.id} props={props} f={f} />
          ))}
        </>
      )}
      <section className="army-card">
        <div className="row">
          <strong>
            <Crown size={17} />
            The Sovereign Banner
          </strong>
          <b>{a.seats}/4</b>
        </div>
        <progress max={4} value={a.seats} />
        <small>
          Hold four seats with supplied forces. Research Military Ascension in the final age to claim victory.
        </small>
        <button onClick={() => props.open('progress')}>Open research</button>
      </section>
    </>
  )
}
function Recruit({ props, to }: { props: PageProps; to: string }) {
  const { s, send, go } = props,
    a = armyData(s)
  const [target, setTarget] = useState(to)
  const [age, setAge] = useState(s.age)
  const [chosen, setChosen] = useState(-1)
  const f = a.forces.find((g) => g.id === target)
  const locked = age > s.age
  const id = chosen >= 0 ? chosen : age === 1 ? 1 : (age - 1) * 12
  const current = roster[id],
    bill = price(s, [id], f)
  const train = () => {
    if (!locked && payable(s, bill.cost)) {
      send('army/recruit', { ids: [id], id: f?.id })
      go('forces')
    }
  }
  return (
    <>
      <label>
        Assign to
        <select value={target} onChange={(e) => setTarget(e.target.value)}>
          <option value="">New company</option>
          {a.forces.map((g) => (
            <option disabled={!!g.training || g.ids.length === 8} value={g.id} key={g.id}>
              {g.name} · {g.training ? 'training' : g.ids.length + '/8'}
            </option>
          ))}
        </select>
      </label>
      <div className="army-ages">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <button
            aria-label={'Age ' + i}
            key={i}
            className={age === i ? 'primary' : ''}
            onClick={() => {
              setAge(i)
              setChosen(-1)
            }}
            aria-pressed={i === age}
          >
            {i}
          </button>
        ))}
      </div>
      <section className="army-card">
        <div className="row">
          <strong>
            Age {age} · {current.name}
          </strong>
          <span className="tag">{current.role}</span>
        </div>
        <small>{trait[current.role]}</small>
        <small>
          {current.affinity === 'Sky'
            ? 'Sky · Cross every terrain at full speed'
            : current.affinity + ' · Full travel speed and +15% power here'}
        </small>
        <div className="row">
          <small>
            {current.strength} strength · {current.protection} protection
          </small>
          <small>{current.command} command</small>
        </div>
        <small>
          Upkeep · {current.food} food + {current.gold} coin / min before bonuses
        </small>
        <Cost s={s} {...bill} />
        <Ready s={s} cost={bill.cost} />
        <button
          className="primary"
          onClick={train}
          disabled={
            locked ||
            !payable(s, bill.cost) ||
            !!f?.training ||
            (f ? f.ids.length === 8 : a.forces.length >= 12)
          }
        >
          {locked ? 'Available in Age ' + age : f ? 'Reinforce ' + f.name : 'Recruit ' + current.name}
        </button>
      </section>
      <div className="grid army-list">
        {roster
          .filter((u) => u.age === age)
          .map((u) => {
            const Icon = icon[u.role]
            return (
              <button
                className={u.id === id ? 'chosen' : ''}
                key={u.id}
                aria-pressed={u.id === id}
                onClick={(e) => {
                  setChosen(u.id)
                  const card = e.currentTarget.closest('.army-main')?.querySelector('.army-card')
                  if (card) card.scrollIntoView({ block: 'nearest' })
                }}
              >
                <Icon size={17} />
                {u.name}
              </button>
            )
          })}
      </div>
    </>
  )
}
function Seats({
  props,
  current,
  setCurrent,
}: {
  props: PageProps
  current: string
  setCurrent: (v: string) => void
}) {
  const { s, send, focus, go, reinforce } = props,
    a = armyData(s)
  const ready = a.forces.filter((f) => f.ids.length && !f.returning)
  const f = ready.find((g) => g.id === current) ?? ready[0]
  return (
    <>
      {f ? (
        <label>
          Dispatch
          <select value={f.id} onChange={(e) => setCurrent(e.target.value)}>
            {ready.map((g) => (
              <option key={g.id} value={g.id}>
                {g.name} · {stats(s, g).power} power
              </option>
            ))}
          </select>
        </label>
      ) : (
        <button className="primary" onClick={() => reinforce('')}>
          Recruit a company to claim seats
        </button>
      )}
      <small>
        Hold a seat for 30 seconds to claim it. A supplied company must stay there. Rivals signal claims three
        minutes in advance.
      </small>
      {seats.map((t, i) => {
        const l = a.locations[i]
        const data = seatStatus(s, i),
          host = s.cities.find((c) => c.owner === data.hostile)
        const time = f ? marchingTime(f, t, stats(s, f).perHex) : 0
        const expected = f ? stats(s, { ...f, ...t, to: null }).power : 0
        return (
          <section key={i} className="army-card">
            <div className="row">
              <strong>
                <Castle size={16} />
                {seatNames[i]}
              </strong>
              <button onClick={() => focus(t)}>
                <MapPin size={15} />
                {t.x}, {t.y}
              </button>
            </div>
            <div className="row">
              <small className={l.owner === 0 ? 'good' : ''}>
                {l.owner === 0 ? 'Your banner' : l.owner < 0 ? 'Unclaimed' : (host?.name ?? 'Rival')}
              </small>
              <small>
                {data.power} friendly · {data.rivalPower} rival power
              </small>
            </div>
            <small>
              {terrain(t)}
              {f && data.rivalPower > 0 && !data.forces.includes(f)
                ? ' · ' + (data.power + expected >= data.rivalPower ? 'Favorable' : 'Difficult') + ' forecast'
                : ''}
            </small>
            {data.pact && <small className="good">Pact · no contest</small>}
            {l.assault > 0 && (
              <small className="bad">
                {host?.name ?? 'Rival'}{' '}
                {l.assault > s.sec ? 'arrives in ' + fmt(l.assault - s.sec) : 'is contesting this seat'}
              </small>
            )}
            {l.assault > 0 && <button onClick={() => props.open('civic', 'Diplomacy')}>Seek a pact</button>}
            {!!data.forces.length && <small>{data.forces.map((g) => g.name).join(', ')}</small>}
            {l.guard < 100 ? (
              <>
                <small>Rival cohesion · {Math.ceil(l.guard)}%</small>
                <progress max={100} value={l.guard} />
              </>
            ) : l.control > 0 && l.control < 30 ? (
              <progress max={30} value={l.control} />
            ) : null}
            {f && (
              <button
                disabled={data.forces.includes(f)}
                onClick={() => {
                  send('army/move', { id: f.id, ...t })
                  go('forces')
                }}
              >
                {data.forces.includes(f) ? f.name + ' stationed' : 'Send ' + f.name + ' · ' + fmt(time)}
              </button>
            )}
          </section>
        )
      })}
    </>
  )
}
function Plans({ s, go, send }: PageProps) {
  const a = armyData(s),
    custom = a.templates.length
  return (
    <>
      <small>
        Raise an entire company with one order. Save custom plans in Forces → Manage. Presets use the latest
        available cohorts.
      </small>
      {[...a.templates, ...presetPlans(s)].map((t, i) => {
        const bill = price(s, t.ids)
        return (
          <section className="army-card" key={i}>
            <div className="row">
              <strong>
                <Landmark size={16} />
                {t.name}
              </strong>
              <span className="tag">{t.stance}</span>
            </div>
            <small>{units(t.ids)}</small>
            <Cost s={s} {...bill} />
            <div className="row">
              <button
                className="grow"
                disabled={a.forces.length >= 12 || !payable(s, bill.cost)}
                onClick={() => {
                  send('army/recruit', { ids: t.ids, stance: t.stance })
                  go('forces')
                }}
              >
                Raise company
              </button>
              {i < custom && <button onClick={() => send('army/removePlan', { index: i })}>Remove</button>}
            </div>
          </section>
        )
      })}
    </>
  )
}
export function Army(props: PanelProps) {
  const { s } = props
  const [tab, setTab] = useState(tabs.includes(props.tab) ? props.tab : 'forces')
  useEffect(() => setTab(tabs.includes(props.tab) ? props.tab : 'forces'), [props.tab])
  const [selected, setSelected] = useState('')
  const [target, setTarget] = useState('')
  const a = armyData(s),
    command = capacity(s)
  const pages = {
    ...props,
    go: (name: string) => {
      setTab(name)
      requestAnimationFrame(() =>
        document.querySelector('.army-main')?.closest('.sheetBody')?.scrollTo({ top: 0 }),
      )
    },
    dispatch: (id: string) => {
      setSelected(id)
      pages.go('seats')
    },
    reinforce: (id: string) => {
      setTarget(id)
      pages.go('recruit')
    },
  }
  const war = politics(s).campaign
  const alerts = a.locations.filter((l) => l.assault > 0)
  return (
    <div className="army-main">
      <div className="tabs">
        {tabs.map((t) => (
          <button
            key={t}
            className={tab === t ? 'active' : ''}
            onClick={() => (t === 'recruit' ? pages.reinforce('') : pages.go(t))}
          >
            {t[0].toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>
      <div className="row army-head">
        <small className={command.efficiency < 1 ? 'bad' : ''}>
          <ChevronsUp size={16} />
          {command.used}/{command.cap} command
        </small>
        <small>
          <Flag size={15} />
          {a.seats}/7 seats
        </small>
        <small>
          <HandHeart size={15} />
          {a.renown} renown
        </small>
      </div>
      {command.efficiency < 1 && (
        <small className="bad">
          Over capacity · {Math.round(command.efficiency * 100)}% efficiency. Build a fort for +3 command.
        </small>
      )}
      {war && tab !== 'campaigns' && (
        <button onClick={() => pages.go('campaigns')}>
          <Flag size={15} />
          {war.name} · {war.occupied ? 'Offer terms' : aims[war.aim].name} ·{' '}
          {fmt(Math.max(0, war.deadline - s.sec))}
        </button>
      )}
      {alerts.length > 0 && tab !== 'seats' && (
        <button className="bad" onClick={() => pages.go('seats')}>
          {alerts.length} rival challenge{alerts.length > 1 ? 's' : ''} · View seats
        </button>
      )}
      {tab === 'campaigns' ? (
        <Campaigns {...pages} />
      ) : tab === 'forces' ? (
        <Forces {...pages} />
      ) : tab === 'recruit' ? (
        <Recruit props={pages} to={target} />
      ) : tab === 'seats' ? (
        <Seats props={pages} current={selected} setCurrent={setSelected} />
      ) : (
        <Plans {...pages} />
      )}
    </div>
  )
}

function Campaigns({ s, send, focus, go, selected }: PageProps) {
  const d = politics(s),
    war = d.campaign
  const company = armyData(s).forces.filter((f) => f.ids.length && f.reserves && !f.returning)
  const targets = s.cities
    .filter((c) => c.owner > 0 && c.owner < 6)
    .sort((a, b) => distance(s.cities[0], a) - distance(s.cities[0], b))
  const [id, choose] = useState('')
  const cityKey = (t: Tile) => t.x + ',' + t.y
  const [city, pick] = useState(selected ? cityKey(selected) : '')
  const [which, setAim] = useState(0)
  const [confirm, setConfirm] = useState(false)
  useEffect(() => {
    document.querySelector('.army-main')?.closest('.sheetBody')?.scrollTo({ top: 0 })
  }, [!!war])
  const f = company.find((g) => g.id === id) ?? company[0]
  const target = targets.find((c) => cityKey(c) === city) ?? targets[0]
  const objective = aims[which]
  const powerAt = (t: Tile) => (f ? stats(s, { ...f, ...t, to: null }).power : 0)
  const dispatchTime = (t: Tile) => (f ? marchingTime(f, t, stats(s, f).perHex) : 0)
  const chooseCompany = f ? (
    <label>
      Company
      <select
        value={f.id}
        onChange={(e) => {
          choose(e.target.value)
          setConfirm(false)
        }}
      >
        {company.map((g) => (
          <option value={g.id} key={g.id}>
            {g.name} · {stats(s, g).power} power
          </option>
        ))}
      </select>
    </label>
  ) : (
    <button onClick={() => go('recruit')}>Recruit a company</button>
  )
  const active = war ? forecast(s, war, war.aim) : null
  const blocked = !!target && civicPact(s, target.owner)
  return (
    <>
      {(d.exhaustion > 0 || war) && (
        <section className="army-card">
          <div className="row">
            <strong>War exhaustion</strong>
            <span className={d.exhaustion > 65 ? 'bad' : ''}>{Math.ceil(d.exhaustion)}%</span>
          </div>
          <progress max={100} value={d.exhaustion} />
          <small>
            {d.exhaustion > 0 ? '−' + show(d.exhaustion * 0.3) + '% army power.' : 'Full army power.'} At 100%
            a ceasefire is automatic. Recover 6 points per minute at peace.
          </small>
        </section>
      )}
      {war && active ? (
        <section className="army-card">
          <div className="row">
            <h3>{war.name}</h3>
            <button onClick={() => focus(war)}>
              <MapPin size={16} />
              {war.x}, {war.y}
            </button>
          </div>
          <div className="row">
            <strong>{war.occupied ? 'Provisional occupation' : aims[war.aim].name}</strong>
            <span>{fmt(Math.max(0, war.deadline - s.sec))} left</span>
          </div>
          <small>
            {active.companies.length
              ? active.companies.map((g) => g.name).join(', ') + ' stationed'
              : 'No supplied companies here yet'}
          </small>
          {!war.occupied && (
            <>
              <small className={active.power < war.cost ? 'muted' : 'good'}>
                Power {active.power} / {war.cost} required · {war.progress} / {aims[war.aim].hold}s held
              </small>
              <progress max={aims[war.aim].hold} value={war.progress} />
              {!!active.power && active.power < war.cost && (
                <small className="bad">Progress is slipping. Reinforce or negotiate a ceasefire.</small>
              )}
            </>
          )}
          <small className={war.shortage ? 'bad' : ''}>
            {war.shortage ? 'Expenses unpaid. Progress suspended. ' : ''}Next upkeep in{' '}
            {fmt(Math.max(0, war.upkeep - s.sec))} · 3 food + 2 coin
          </small>
          {chooseCompany}
          {f && !active.companies.includes(f) && (
            <button disabled={!!f.to && !distance(f.to, war)} onClick={() => send('army/join', { id: f.id })}>
              {f.to && !distance(f.to, war) ? 'En route' : 'Dispatch ' + f.name} ·{' '}
              {fmt(Math.max(0, dispatchTime(war) - (f.to && !distance(f.to, war) ? f.travel : 0)))}
            </button>
          )}
          <div className="row">
            <strong>Civilian support</strong>
            <span>{Math.floor(war.support)}%</span>
          </div>
          <progress max={100} value={war.support} />
          <small>
            Relief gives +25 support and −3 exhaustion. Leaving an occupied city or missing upkeep costs 3
            support every 5 seconds. At zero, you withdraw.
          </small>
          <button
            disabled={
              !active.power || war.support === 100 || s.res.food < 8 || s.res.gold < 4 || war.aidReady > s.sec
            }
            onClick={() => send('army/aid')}
          >
            {war.aidReady > s.sec
              ? 'Relief ready in ' + fmt(war.aidReady - s.sec)
              : 'Deliver relief · 8 food + 4 coin'}
          </button>
          {war.occupied && (
            <>
              <h3>Peace terms</h3>
              <small>
                Local government stays in place. A settlement recalls your companies and grants 10 renown.
                Match your objective for 10 more renown.
              </small>
              {settlements.map((t, i) => (
                <div key={t.name} className="army-box">
                  <small>{t.desc}</small>
                  {war.aim === i && <small className="good">Objective bonus · {aims[war.aim].bonus}</small>}
                  <button
                    className={war.aim === i ? 'primary' : ''}
                    disabled={!active.power || war.support < t.support}
                    onClick={() => send('army/settle', { term: i })}
                  >
                    Sign {t.name} · {t.support} support
                  </button>
                </div>
              ))}
            </>
          )}
          <button onClick={() => send('army/settle', { term: -1 })}>Withdraw · 2-minute ceasefire</button>
        </section>
      ) : (
        target && (
          <section className="army-card">
            <h3>Foreign campaign</h3>
            <p>Select a rival city, establish a presence and negotiate peace.</p>
            <label>
              Rival settlement
              <select
                value={cityKey(target)}
                onChange={(e) => {
                  pick(e.target.value)
                  setConfirm(false)
                }}
              >
                {targets.map((c) => (
                  <option key={c.x + ',' + c.y} value={cityKey(c)}>
                    {c.name} · {c.x}, {c.y}
                    {civicPact(s, c.owner) ? ' · Pact' : ''}
                  </option>
                ))}
              </select>
            </label>
            <button onClick={() => focus(target)}>
              <MapPin size={16} />
              Locate {target.name}
            </button>
            <label>
              Objective
              <select
                value={which}
                onChange={(e) => {
                  setAim(Number(e.target.value))
                  setConfirm(false)
                }}
              >
                {aims.map((item, i) => (
                  <option key={i} value={i}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <small>
              {objective.goal} · {settlements[which].desc}
            </small>
            <small className="good">Objective bonus · {objective.bonus}</small>
            {chooseCompany}
            {f && (
              <>
                <div className="row">
                  <small>Expected power · {powerAt(target)}</small>
                  <small>Required · {forecast(s, target, which).cost}</small>
                </div>
                <small>
                  Hold for {objective.hold}s. Other companies can join. Conflict costs 3 food and 2 coin per
                  minute.
                </small>
                <Cost s={s} cost={objective.cost} time={dispatchTime(target)} />
                <Ready s={s} cost={objective.cost} />
                {blocked && <small className="bad">This civilization is covered by a pact.</small>}
                {d.exhaustion >= 70 && <small className="bad">Rest until exhaustion falls below 70%.</small>}
                {confirm ? (
                  <>
                    <small className="bad">
                      Declaration costs 15 favor. Suspended trade costs 10 trust. {f.name} will leave its
                      current post.
                    </small>
                    <button
                      disabled={blocked || d.exhaustion >= 70 || !payable(s, objective.cost)}
                      className="primary"
                      onClick={() => {
                        send('army/launch', { id: f.id, x: target.x, y: target.y, aim: which })
                        setConfirm(false)
                      }}
                    >
                      Declare campaign · {target.name}
                    </button>
                    <button onClick={() => setConfirm(false)}>Cancel</button>
                  </>
                ) : (
                  <button
                    className="primary"
                    disabled={blocked || d.exhaustion >= 70 || !payable(s, objective.cost)}
                    onClick={() => setConfirm(true)}
                  >
                    Review campaign
                  </button>
                )}
              </>
            )}
          </section>
        )
      )}
      {d.treaties.length > 0 && <h3>Sphere of influence</h3>}
      {d.treaties.map((t) => (
        <section key={t.name} className="army-card">
          <div className="row">
            <strong>
              {t.name} · {settlements[t.term].name}
            </strong>
            <small>{fmt(Math.max(0, t.until - s.sec))}</small>
          </div>
          <small>
            Local support · {Math.floor(t.support)}% · Next return in {fmt(Math.max(0, t.next - s.sec))}
          </small>
          <small>{settlements[t.term].desc}</small>
          <button onClick={() => send('army/release', { x: t.x, y: t.y })}>End charter · keep peace</button>
        </section>
      ))}
    </>
  )
}
