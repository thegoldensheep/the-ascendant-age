import { CloudRain, Sun, Wind, Snowflake, ArrowUpRight } from 'lucide-react'
import type { PanelProps } from './shared'
import { affordable, labels, time } from './atlas'
import { decisionWindow, eventView } from './events'
import './events.css'

type Props = Pick<PanelProps, 's' | 'open' | 'send'>
const payment = (cost: Record<string, number>) =>
  Object.entries(cost)
    .map(([key, n]) => n + ' ' + labels[key].toLowerCase())
    .join(' + ')
export function EventCard({ s, send, open }: Props) {
  if (s.atlas.event < 0) return null
  const v = eventView(s)
  const { spec, season, phase, condition: c } = v
  const recovering = phase === 'recovery'
  const Icon = [CloudRain, Sun, Wind, Snowflake][spec.season]
  const exposed = labels[season.atRisk].toLowerCase()
  const reward = labels[spec.reward].toLowerCase()
  const response = (choice: string) =>
    send('events/' + choice, { event: s.atlas.event, started: s.atlas.started, phase })
  const cost = recovering ? v.rescue : v.relief
  const pay = affordable(s, cost)
  const missing = Object.entries(cost)
    .filter(([k, n]) => s.res[k] < n)
    .map(([k, n]) => Math.ceil(n - s.res[k]) + ' ' + labels[k].toLowerCase())
    .join(' and ')
  return (
    <section className="regionalEvent">
      <div className="row">
        <span className="tag">
          <Icon size={15} /> {season.name}
        </span>
        <strong className={v.seconds <= 30 ? 'bad' : ''} aria-label="Time left">
          {time(v.seconds)}
        </strong>
      </div>
      <progress aria-label="Response window" value={Math.max(0, v.seconds)} max={decisionWindow} />
      <h3>{v.title}</h3>
      <div className="eventPlace">
        {v.city.name} · {recovering ? 'Recovery' : spec.threat ? 'Regional threat' : 'Opportunity'}
      </div>
      {recovering ? (
        <p>
          Crews have located {v.withheld} {exposed} in the affected district. Recover it all before time runs
          out, or volunteers will return {v.refund}.
        </p>
      ) : (
        <>
          <p>{spec.situation}</p>
          {spec.threat ? (
            <p className="eventWarning">
              {season.hazard} Up to {12 + v.age * 8} {exposed} may be stranded. Current estimate is {v.risk}.{' '}
              {v.ready
                ? 'A local ' + v.aidSite + ' reduces exposure to 12%.'
                : 'A local ' + v.aidSite + ' reduces exposure from 24% to 12%.'}{' '}
              Recovery lasts three minutes.
            </p>
          ) : (
            <p>Visitors leave 5 gold if you decline or time runs out.</p>
          )}
          <p className="eventReward">
            Earn {v.amount} {reward} now and {v.dividend} {labels[season.gift].toLowerCase()} per minute for
            three minutes.
          </p>
        </>
      )}
      <div className="stack spaced">
        <button className="primary" disabled={!pay} onClick={() => response(recovering ? 'recover' : 'aid')}>
          {recovering ? 'Send recovery crews' : spec.action}
          <small>
            {payment(cost)}
            {pay ? '' : ' · Need ' + missing + ' more'}
          </small>
        </button>
        {v.eligible ? (
          <button onClick={() => response('local')}>
            {recovering ? 'Recover locally' : spec.response}
            <small className="good">
              {c.label} · No charge{!recovering ? ' · +' + v.age * 2 + ' extra ' + reward : ''}
            </small>
          </button>
        ) : (
          <button onClick={() => open(c.panel, c.tab)}>
            {recovering ? 'Unlock free recovery' : spec.response} <ArrowUpRight size={15} />
            <small>
              {c.label} · {Math.floor(c.current)} / {c.target}
            </small>
          </button>
        )}
        {(recovering || !spec.threat) && (
          <button onClick={() => response('dismiss')}>
            {recovering ? 'Accept ' + v.refund + ' ' + exposed : 'Decline and collect 5 gold'}
          </button>
        )}
      </div>
    </section>
  )
}
