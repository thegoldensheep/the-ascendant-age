import { useState } from 'react'
import type { PanelProps } from './shared'
import { own } from './shared'
import {
  vehicles,
  field,
  methods,
  siteIssue,
  permits,
  travel,
  resourceRate,
  outposts,
  stalled,
} from './routes'
import { terrain, equal } from './geo'
import { labels, goods, time, affordable } from './atlas'
import { Art } from './Map'
import { Price } from './Panels'
import { MapPin } from 'lucide-react'
export function Field({ s, send, selected, open }: PanelProps) {
  const [recall, confirm] = useState(false)
  const t = selected!,
    r = outposts(s).find((a) => equal(a, t)),
    f = field(s, t)
  const action = (name: string, value?: number) => send('routes/' + name, { x: t.x, y: t.y, value })
  if (!r) {
    const issue = siteIssue(s, t)
    return (
      <section className="stack">
        <h3>Regional outpost</h3>
        <small>
          {f.total} {labels[f.key]} · {f.renewable ? 'Renewable' : 'Finite deposit'} · Ship to a city or a
          factory
        </small>
        {issue ? (
          <small>{issue}</small>
        ) : (
          <button className="row" disabled={!affordable(s, permits)} onClick={() => action('start')}>
            Send crew <Price s={s} cost={permits} />
          </button>
        )}
      </section>
    )
  }
  return (
    <section className="stack">
      <div className="row">
        <h3>Regional outpost</h3>
        <button onClick={() => action('pause')}>{r.active ? 'Pause' : 'Resume'}</button>
      </div>
      <b>
        {r.left} {labels[f.key]} · {f.renewable ? 'Regrows 4/min' : 'Finite'}
      </b>
      <progress value={r.left} max={r.total} />
      <small>
        {r.cache}/64 in storage · {r.delivered} delivered · {resourceRate(s, r)}/min capacity
      </small>
      <label>
        Harvesting
        <select value={r.policy} onChange={(e) => action('mode', +e.target.value)}>
          {methods.map((m, i) => (
            <option key={m} value={i}>
              {m}
            </option>
          ))}
        </select>
      </label>
      <div className="row">
        <small>
          Land stress {Math.round(r.disturbance)}%<br />
          Crew stops at 90%
        </small>
        <button disabled={!r.disturbance} onClick={() => action('restore')}>
          Restore <Price s={s} cost={{ water: 12, food: 5 }} />
        </button>
      </div>
      <h3>{r.trip ? time(r.trip.end - s.sec) + ' to arrival' : stalled(s, r)}</h3>
      <small>
        Ships up to {vehicles[r.vehicle].load} units every {travel(s, r)}s for {vehicles[r.vehicle].toll}{' '}
        {r.vehicle === 3 ? 'mana' : 'gold'}. Pausing stops future departures.
      </small>
      <label>
        Deliver to
        <select
          value={own(s).findIndex((t) => equal(t, r.dest))}
          disabled={!!r.trip}
          onChange={(e) => action('destination', +e.target.value)}
        >
          {own(s).map((city, i) => (
            <option key={i} value={i}>
              {city.name}
            </option>
          ))}
        </select>
      </label>
      <div className="grid">
        <button onClick={() => action('goods')} disabled={!r.stock} className={!r.stock ? 'active' : ''}>
          {labels[f.key]}
        </button>
        <button onClick={() => action('goods')} disabled={r.stock} className={r.stock ? 'active' : ''}>
          {f.stock} · factory
        </button>
      </div>
      <details>
        <summary>Transport · {vehicles[r.vehicle].name}</summary>
        {vehicles.map((v, i) => (
          <button
            key={v.name}
            disabled={!!r.trip || i === r.vehicle || (!!v.tech && !s.tech.includes(v.tech))}
            className="row full"
            onClick={() => action('vehicle', i)}
          >
            {v.name}{' '}
            {v.tech && !s.tech.includes(v.tech) ? <small>{v.tech}</small> : <Price cost={v.cost} s={s} />}
          </button>
        ))}
      </details>
      <button
        className="danger"
        disabled={!!r.trip}
        onClick={() => (recall ? action('abandon') : confirm(true))}
      >
        {recall ? 'Abandon deposit and cached cargo?' : 'Recall crew'}
      </button>
    </section>
  )
}
export function Routes({ s, focus }: PanelProps) {
  const list = outposts(s)
  return (
    <div className="stack">
      <h3>
        {list.length} of {s.age * 2 + own(s).length} crews assigned
      </h3>
      <p>
        Survey open land or sea, then return to the hex to send a crew. Caravans deliver to the treasury or
        the shared industrial warehouse. More cities and new ages unlock crews.
      </p>
      {list.map((r) => (
        <button className="row jump" key={r.x + 48 * r.y} onClick={() => focus(r)}>
          <Art id={goods[field(s, r).key]} size={32} />
          <span className="grow">
            {terrain(r)} · {r.x}, {r.y}
            <small>
              {r.left} {labels[field(s, r).key]} left ·{' '}
              {r.trip ? time(r.trip.end - s.sec) + ' to delivery' : stalled(s, r)}
            </small>
          </span>
          <MapPin size={18} />
        </button>
      ))}
    </div>
  )
}
