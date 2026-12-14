import { useEffect, useState } from 'react'
import { MapPin, Landmark, UsersRound, ArrowRight, Check, ScrollText, Handshake } from 'lucide-react'
import type { City, Game, PanelProps } from './shared'
import { own, count, distance } from './shared'
import { heritageOutput } from './heritage'
import { labels as resource } from './atlas'
import {
  approval,
  approvalPerks,
  blocs,
  bonuses,
  capacity,
  disciplines,
  goods,
  governments,
  disputed,
  moveTime,
  request,
  reservations,
  governors,
  growthBlock,
  growthTime,
  isCouncil,
  jobs,
  key,
  labels,
  ledger,
  partner,
  personalities,
  policies,
  quote,
  scienceScale,
  slots,
  specialty,
  supplies,
  town,
  works,
  workTime,
} from './civic'
import './civic.css'

type Rates = Record<string, number>
const quantity = (n: number) => Number(n.toFixed(1))
const signed = (n: number) => (n > 0 ? '+' : '') + quantity(n)
const list = (dict: Rates) =>
  Object.entries(dict)
    .map(([k, n]) => quantity(n) + ' ' + (resource[k] || k).toLowerCase())
    .join(' · ')
const benefit = (dict: Rates) =>
  Object.entries(dict)
    .filter(([, n]) => n !== 0)
    .map(([k, n]) => signed(100 * n) + '% ' + (labels[k] || resource[k]?.toLowerCase() || k))
    .join(' · ')
const can = (s: Game, cost: Rates) => Object.entries(cost).every(([k, n]) => s.res[k] >= n)
const time = (value: number) => {
  const n = Math.max(0, Math.ceil(value))
  return Math.floor(n / 60) + ':' + String(n % 60).padStart(2, '0')
}
const tabs = ['Cities', 'Ledger', 'Council', 'Culture', 'Diplomacy']
function initialCity({ selected, s }: PanelProps) {
  return selected ? s.cities.find((c) => key(c) === key(selected)) : undefined
}
export function Civic(props: PanelProps) {
  const { tab } = props
  const toIndex = () =>
    Math.max(
      0,
      tabs.findIndex((t) => t.toLowerCase() === tab?.toLowerCase()),
    )
  const [page, setPage] = useState(toIndex)
  useEffect(() => setPage(toIndex()), [tab])
  return (
    <div className="civ">
      <div className="tabs">
        {tabs.map((t, i) => (
          <button
            key={t}
            className={i === page ? 'active' : ''}
            aria-pressed={i === page}
            onClick={(event) => {
              setPage(i)
              event.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' })
            }}
          >
            {t}
          </button>
        ))}
      </div>
      {page === 0 ? (
        <Cities {...props} />
      ) : page === 1 ? (
        <Ledger {...props} />
      ) : page === 2 ? (
        <Council {...props} />
      ) : page === 3 ? (
        <Culture {...props} />
      ) : (
        <Diplomacy {...props} />
      )}
    </div>
  )
}
function Cities(props: PanelProps) {
  const { s, send, focus } = props
  const cities = own(s)
  const [which, pick] = useState(() => {
    const selected = props.selected
    if (!selected) return key(cities[0])
    return key(cities.reduce((a, b) => (distance(a, selected) <= distance(b, selected) ? a : b)))
  })
  const [from, source] = useState(0)
  const [moveTo, setMoveTo] = useState('')
  const city = cities.find((t) => key(t) === which) || cities[0]
  const row = town(s, city)
  const others = cities.filter((t) => t !== city)
  const vacancy = (t: City) => capacity(s, t) - t.pop - reservations(s, t).length
  const target = others.find((t) => key(t) === moveTo) || others[0]
  const booked = reservations(s, city)
  const blocked = growthBlock(s, city)
  const b = bonuses(s)
  const sendFrom = row.workers[from] ? from : row.workers.findIndex((n) => n > 0)
  return (
    <div className="stack">
      <section>
        <div className="row">
          <select
            aria-label="Manage city"
            value={key(city)}
            className="grow"
            onChange={(e) => pick(e.target.value)}
          >
            {cities.map((t) => (
              <option key={key(t)} value={key(t)}>
                {t.name} · {t.pop} residents
              </option>
            ))}
          </select>
          <button aria-label="Locate city" onClick={() => focus(city)}>
            <MapPin size={17} />
          </button>
        </div>
        <div className="row civCaption">
          <span>
            <UsersRound size={16} /> Housing {city.pop}/{capacity(s, city)}
          </span>
          <small className={blocked ? 'muted' : 'good'}>
            {blocked || 'Next in ' + time((growthTime(city) - row.progress) / (1 + (b.growth || 0)))}
          </small>
        </div>
        <progress max={growthTime(city)} value={row.progress} aria-label="Growth" />
        {booked.length > 0 && (
          <p className="good">
            {booked.length} beds reserved. Next arrival in{' '}
            {time(Math.min(...booked.map((r) => r.arrive)) - s.sec)}
          </p>
        )}
        <p>
          Each resident consumes 0.5 food and 0.4 water per minute. Each house level adds 8 beds to the
          nearest city.
        </p>
        <label className="row">
          Governor
          <select
            value={row.governor}
            onChange={(e) => send('civic/governor', { city: key(city), name: e.target.value })}
          >
            {row.governor === 'Manual' && <option disabled>Manual</option>}
            {Object.keys(governors).map((g) => (
              <option key={g}>{g}</option>
            ))}
          </select>
        </label>
        <small>
          {row.governor === 'Manual'
            ? 'New residents farm until reassigned.'
            : 'Changing governors reassigns all residents.'}
        </small>
      </section>
      <section>
        <h3>Workforce</h3>
        <p>
          Move one worker to a new job to take manual control. Rates show base output per worker each minute.
        </p>
        <label className="row">
          Move from
          <select value={sendFrom} onChange={(e) => source(Number(e.target.value))}>
            {jobs.map(({ name }, i) => (
              <option key={name} value={i} disabled={!row.workers[i]}>
                {name} ({row.workers[i]})
              </option>
            ))}
          </select>
        </label>
        {jobs.map((j, i) => (
          <div className="row civLine" key={j.name}>
            <span className="civNumber">{row.workers[i]}</span>
            <div className="grow">
              <strong>{j.name}</strong>
              <br />
              <small>{list(i === 4 ? { knowledge: 2 * scienceScale(s) } : j.makes)}</small>
            </div>
            <button
              disabled={sendFrom === i || sendFrom < 0}
              aria-label={'Move one to ' + j.name}
              onClick={() => send('civic/transfer', { city: key(city), from: sendFrom, to: i })}
            >
              {i === sendFrom ? 'From' : '+1'}
            </button>
          </div>
        ))}
      </section>
      {target && (
        <section>
          <h3>Relocate a household</h3>
          <p>
            Transfer a resident from {city.name}. They stop working in transit and reserve a bed at their
            destination.
          </p>
          <select
            className="civFull"
            value={key(target)}
            aria-label="Destination city"
            onChange={(e) => setMoveTo(e.target.value)}
          >
            {others.map((t) => (
              <option key={key(t)} value={key(t)}>
                {t.name} · {Math.max(0, vacancy(t))} beds free
              </option>
            ))}
          </select>
          <button
            className="civFull"
            disabled={vacancy(target) < 1 || city.pop < 2 || s.res.food < 2}
            onClick={() => send('civic/relocate', { city: key(city), to: key(target) })}
          >
            Relocate · 2 food · {time(moveTime(city, target))}
          </button>
        </section>
      )}
    </div>
  )
}

function Ledger({ s }: PanelProps) {
  const b = bonuses(s)
  const { gross, upkeep, net } = ledger(s, b)
  const origin = heritageOutput(s)
  const pop = own(s).reduce((n, c) => n + c.pop, 0)
  return (
    <div className="stack">
      <section>
        <div className="row">
          <h3>City accounts</h3>
          <span className="tag">{pop} residents</span>
        </div>
        <p>
          Per minute across {own(s).length} cities, including heritage and research income. Army, factories,
          magic, shipments and projects are tracked separately.
        </p>
        <div className="civLedger">
          <small>Stock</small>
          <small>In</small>
          <small>Used</small>
          <small>Net</small>
        </div>
        {supplies.map((k) => {
          const extra = (origin[k] || 0) + (s.progress.yields[k] || 0)
          const change = net[k] + extra
          return (
            <div key={k} className="civLedger civLine">
              <div className="civStock">
                {resource[k]}
                <br />
                <small>{Math.floor(s.res[k])} held</small>
              </div>
              <span>{quantity(gross[k] + extra)}</span>
              <span>{quantity(upkeep[k] || 0)}</span>
              <strong className={change < 0 ? 'bad' : 'good'}>{signed(change)}</strong>
            </div>
          )
        })}
      </section>
      <section>
        <h3>Modifiers</h3>
        <p>
          Age {s.age} · ×{scienceScale(s)} library and scholar output. Base revenue per city is 1 gold and 7
          water.
        </p>
        <div className="cost">{benefit(b)}</div>
        <p>
          Percentages apply to city production before upkeep. Research and heritage add flat income afterward.
        </p>
      </section>
    </div>
  )
}
function Council({ s, send }: PanelProps) {
  const c = s.civic
  const [gov, inspect] = useState<number>(c.gov)
  const [slot, choose] = useState(0)
  const candidate = governments[gov]
  const support = approval(s)
  return (
    <div className="stack">
      <section>
        <h3>
          <Landmark size={17} /> {governments[c.gov].name}
        </h3>
        <p>
          {benefit(governments[c.gov].bonus)} · {blocs[governments[c.gov].bloc]} +20 approval
        </p>
        <select
          aria-label="Preview government"
          className="civFull"
          value={gov}
          onChange={(e) => inspect(Number(e.target.value))}
        >
          {governments.map((g, i) => (
            <option key={g.name} value={i}>
              Age {g.age} · {g.name}
            </option>
          ))}
        </select>
        {gov !== c.gov && (
          <>
            <p>
              {benefit(candidate.bonus)} · {blocs[candidate.bloc]} +20 approval
            </p>
            <button
              className="primary civFull"
              disabled={candidate.age > s.age || c.reform > s.sec || s.res.culture < 8}
              onClick={() => send('civic/reform', { id: gov })}
            >
              {candidate.age > s.age
                ? 'Unlock in age ' + candidate.age
                : c.reform > s.sec
                  ? 'Reform in ' + time(c.reform - s.sec)
                  : 'Reform · 8 culture'}
            </button>
          </>
        )}
        <small>A reform costs 8 culture and lasts at least 3 minutes.</small>
      </section>
      <section>
        <h3>Policies</h3>
        <p>Choose one in each category. Each policy grants +15 approval to its faction.</p>
        <div className="grid">
          {slots.map((name, i) => (
            <button
              className={'civOption ' + (i === slot ? 'primary' : '')}
              key={name}
              onClick={() => choose(i)}
            >
              {name}
              <br />
              <small>{policies[c.policy[i]]?.name || 'Vacant'}</small>
            </button>
          ))}
        </div>
        <div className="row civCaption">
          <strong>{blocs[slot]}</strong>
          <span className={support[slot] >= 65 ? 'good' : support[slot] < 40 ? 'bad' : ''}>
            {support[slot]} approval
          </span>
        </div>
        {policies.map(
          (p, id) =>
            p.bloc === slot && (
              <button
                key={id}
                className={'civPolicy ' + (id === c.policy[slot] ? 'chosen' : '')}
                disabled={s.age < p.age || id === c.policy[slot]}
                onClick={() => send('civic/policy', { id })}
              >
                <span>
                  {p.name}
                  <br />
                  <small>{benefit(p.bonus)}</small>
                </span>
                {id === c.policy[slot] ? (
                  <Check size={17} aria-label="Adopted" />
                ) : (
                  <small>{p.age > s.age ? 'Age ' + p.age : 'Adopt'}</small>
                )}
              </button>
            ),
        )}
      </section>
      <section>
        <h3>Faction approval</h3>
        <p>
          At 65 each faction grants its bonus. Below 40 the effect reverses. Overcrowding and empty food or
          water stores each cost 15 approval.
        </p>
        {blocs.map((name, i) => (
          <div className="row civLine" key={i}>
            <div>
              <strong>{name}</strong>
              <br />
              <small>{benefit(approvalPerks[i])}</small>
            </div>
            <strong className={support[i] >= 65 ? 'good' : support[i] < 40 ? 'bad' : ''}>{support[i]}</strong>
          </div>
        ))}
      </section>
    </div>
  )
}
function Culture({ s, send }: PanelProps) {
  const c = s.civic
  const b = bonuses(s)
  return (
    <div className="stack">
      <section>
        <h3>
          <ScrollText size={17} /> The Eternal Legacy
        </h3>
        <p>
          Commission all six works across three disciplines and build three gallery levels for the cultural
          victory path. Each finished work grants a permanent benefit.
        </p>
        <div className="row civWrap">
          <span className="tag">{c.masterpieces}/6 works</span>
          <span className="tag">{count(s, 'gallery')}/3 galleries</span>
          <span className="tag">{Math.floor(s.res.culture)} culture</span>
        </div>
      </section>
      {works.map((w, id) => {
        const finished = c.collection.includes(id)
        const active = c.work === id
        const eta = time((workTime(id) - (active ? c.done : 0)) / (1 + (b.patronage || 0)))
        return (
          <section key={id}>
            <div className="row">
              <small>
                {disciplines[w.school]} · Age {w.age}
              </small>
              {finished ? <span className="good">Complete</span> : <span>{eta}</span>}
            </div>
            <h3>{w.name}</h3>
            <p>{benefit(w.bonus)}</p>
            {!finished &&
              (active ? (
                <progress value={c.done} max={workTime(id)} aria-label="Commission" />
              ) : (
                <>
                  <p className="cost">{list(w.cost)}</p>
                  <button
                    className="civFull"
                    disabled={s.age < w.age || !can(s, w.cost) || c.work >= 0}
                    onClick={() => send('civic/commission', { id })}
                  >
                    {s.age < w.age
                      ? 'Unlock in age ' + w.age
                      : c.work >= 0
                        ? 'Studio occupied'
                        : 'Commission'}
                  </button>
                  {w.alternative && (
                    <>
                      <p className="cost">Or {list(w.alternative)}</p>
                      <button
                        className="civFull"
                        disabled={s.age < w.age || !can(s, w.alternative) || c.work >= 0}
                        onClick={() => send('civic/commission', { id, alternative: true })}
                      >
                        Commission with knowledge
                      </button>
                    </>
                  )}
                </>
              ))}
          </section>
        )
      })}
    </div>
  )
}
const agenda = [
  'Trade with this city',
  'Adopt monarchy',
  'Research at least 3 technologies per age',
  'Keep at most two cities',
  'Keep 50 devotion',
]
function Diplomacy(props: PanelProps) {
  const { s, send, focus } = props
  const [which, pick] = useState(() => key(initialCity(props) || s.cities[0]))
  const [good, choose] = useState('wood')
  const [repeat, loop] = useState(false)
  const destinations = s.cities.filter((c) => c.owner !== 0)
  const city =
    destinations.find((t) => key(t) === which) || destinations.find((t) => t.owner === 6) || destinations[0]
  if (!city) return <section>No foreign cities discovered.</section>
  const row = partner(s, city)
  const ind = isCouncil(city)
  const b = bonuses(s)
  const sell = quote(s, city, good, false, b)
  const buy = quote(s, city, good, true, b)
  const treaty = row.treaty > s.sec
  const order = row.order
  const need = request(s, city)
  const held = disputed(s, city)
  const command = (name: string, data = {}) => send('civic/' + name, { city: key(city), ...data })
  const target = ind ? 60 : 30
  const gain = (n: number) => Number((n * (1 + (b.diplomacy || 0))).toFixed(2))
  const incoming = destinations.filter((t) => partner(s, t).order)
  const options = (c: City) => {
    const r = partner(s, c)
    return (
      <option value={key(c)} key={key(c)}>
        {c.name} · {Math.floor(r.favor)} favor{r.endorsed ? ' ✓' : r.treaty > s.sec ? ' · Pact' : ''}
      </option>
    )
  }
  return (
    <div className="stack">
      <section>
        <div className="row">
          <h3>
            <Handshake size={17} /> Diplomacy
          </h3>
          <span className="tag">{s.civic.endorsements}/6 seals</span>
        </div>
        <p>Win endorsements from six independent councils to pursue diplomatic victory.</p>
        <div className="row">
          <select
            className="grow"
            aria-label="Foreign city"
            value={key(city)}
            onChange={(e) => pick(e.target.value)}
          >
            <optgroup label="Independent councils">{destinations.filter(isCouncil).map(options)}</optgroup>
            <optgroup label="Rival cities">{destinations.filter((t) => !isCouncil(t)).map(options)}</optgroup>
          </select>
          <button aria-label="Locate foreign city" onClick={() => focus(city)}>
            <MapPin size={17} />
          </button>
        </div>
        <div className="row civCaption">
          <span>{ind ? 'Independent council' : personalities[city.owner - 1]}</span>
          <span className="good">
            {Math.floor(row.favor)} / {target} favor
          </span>
        </div>
        <progress value={Math.max(0, Math.min(row.favor, target))} max={target} aria-label="Favor" />
        {!ind && (
          <p>
            {agenda[city.owner - 1]} for +{gain(1)} favor per minute. Otherwise, idle relations decay by 1 per
            minute.
          </p>
        )}
        <div className="grid">
          <button
            disabled={row.gift > s.sec || row.favor >= 100 || s.res.gold < 12}
            onClick={() => command('gift')}
          >
            {row.gift > s.sec ? 'Gift in ' + time(row.gift - s.sec) : 'Gift · 12 gold'}
            <br />
            <small>+{gain(15)} favor</small>
          </button>
          <button disabled={treaty || row.favor < 30 || s.res.gold < 20} onClick={() => command('pact')}>
            {treaty ? 'Treaty ' + time(row.treaty - s.sec) : 'Pact · 20 gold'}
            <br />
            <small>30 favor needed</small>
          </button>
        </div>
        <p>
          A five-minute pact improves prices and grants +{gain(1)} favor and +2 trust per minute.
          {!ind && ' It also settles seat challenges by this rival.'}
        </p>
        <div className="row">
          <strong>Trust {row.trust}/100</strong>
          <span className="tag">{row.trust >= 40 ? 'League eligible' : 'League at 40'}</span>
        </div>
        <small>Each 25 trust improves terms by 1%. Leagues extend pact benefits to 15 minutes.</small>
        {row.trust >= 40 && (
          <button
            className="civFull"
            disabled={treaty || row.favor < 30 || s.res.gold < 35 || s.res.culture < 5}
            onClick={() => command('league')}
          >
            League · 35 gold and 5 culture
          </button>
        )}
        {ind && (
          <button
            className="primary civFull"
            disabled={row.endorsed || row.favor < 60 || s.res.gold < 25 || s.res.culture < 12}
            onClick={() => command('endorse')}
          >
            {row.endorsed
              ? 'Endorsed'
              : row.favor < 60
                ? 'Need 60 favor for endorsement'
                : 'Seal · 25 gold and 12 culture'}
          </button>
        )}
      </section>
      <section>
        <h3>Caravan trade</h3>
        <p>
          {city.name} exports {resource[specialty(city)].toLowerCase()} at 20% off. Caravans earn +{gain(5)}{' '}
          favor and +4 trust.
        </p>
        <p className="cost">
          Sell {resource[need].toLowerCase()} for 15% higher prices and double the favor and trust. Demand
          changes in {time(300 - (s.sec % 300))}.
        </p>
        {held && (
          <p className="bad">
            A conflict has suspended trade. Sign a pact or await resolution to resume deliveries.
          </p>
        )}
        {order ? (
          <div>
            <progress
              aria-label="Caravan journey"
              max={order.end - order.start}
              value={s.sec - order.start}
            />
            <p>
              {order.buying
                ? 'Receiving ' + order.units + ' ' + resource[order.good].toLowerCase()
                : 'Selling ' +
                  order.units +
                  ' ' +
                  resource[order.good].toLowerCase() +
                  ' for ' +
                  order.price +
                  ' gold'}{' '}
              in {time(order.end - s.sec)}
            </p>
            {order.commission && <p className="good">Requested goods · Double rewards</p>}
            {held && (
              <button className="civFull" onClick={() => command('recall')}>
                Recall and refund
              </button>
            )}
            {order.repeat && (
              <button className="civFull" onClick={() => command('stop')}>
                Stop after delivery
              </button>
            )}
          </div>
        ) : (
          <>
            <div className="row">
              <select aria-label="Trade good" value={good} onChange={(e) => choose(e.target.value)}>
                {Object.keys(goods).map((k) => (
                  <option key={k} value={k}>
                    {resource[k]} · {Math.floor(s.res[k])} held
                  </option>
                ))}
              </select>
              <span className="tag">{time(buy.eta)} trip</span>
            </div>
            <label className="civLoop">
              <input type="checkbox" checked={repeat} onChange={(e) => loop(e.target.checked)} />
              Repeat at current market rates
            </label>
            <div className="grid">
              {[buy, sell].map((q, i) => (
                <button
                  key={i}
                  disabled={held || !can(s, q.cost)}
                  onClick={() => command('trade', { good, buying: i === 0, repeat })}
                >
                  {i ? 'Sell' : 'Buy'} {q.units} {resource[good].toLowerCase()}
                  <br />
                  <small>
                    {i ? '+' : '−'}
                    {q.price} gold
                  </small>
                </button>
              ))}
            </div>
            <small>Caravans charge at departure. Repeating trade stops if funds or cargo run out.</small>
          </>
        )}
      </section>
      {!!incoming.length && (
        <section>
          <h3>Active routes</h3>
          {incoming.map((t) => {
            const o = partner(s, t).order!
            return (
              <button className="civPolicy" key={key(t)} onClick={() => pick(key(t))}>
                <span>
                  {t.name}
                  <br />
                  <small>
                    {o.buying ? 'Buy' : 'Sell'} {o.units} {resource[o.good].toLowerCase()}
                    {o.repeat ? ' · Repeat' : ''}
                  </small>
                </span>
                <span>
                  {disputed(s, t) ? 'Held' : time(o.end - s.sec)} <ArrowRight size={14} />
                </span>
              </button>
            )
          })}
        </section>
      )}
    </div>
  )
}
