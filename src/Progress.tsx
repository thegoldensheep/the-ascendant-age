import { ColonyMap } from './progressIslands'
import { frontiers } from './progressWorld'
import { useState, useEffect } from 'react'
import {
  BookOpen,
  Check,
  ChevronRight,
  CircleDot,
  Clock3,
  Crown,
  Flag,
  Globe2,
  MapPin,
  Lock,
  Orbit,
  Trophy,
  UsersRound,
  X,
} from 'lucide-react'
import type { PanelProps } from './shared'
import {
  advances,
  advanceCost,
  available,
  byName,
  climates,
  commitmentTime,
  contestCost,
  costText,
  disciplines,
  endTime,
  exchangeReady,
  gateCost,
  hybridNeeds,
  hybrids,
  monumentCost,
  monuments,
  objectives,
  passes,
  paths,
  realmSavings,
  rivalObstacle,
  planResearch,
  ready,
  scorecard,
  secular,
  technologies,
  templates,
  totalScore,
  winThreshold,
  type ProgressState,
} from './progress'
import './progress.css'

const nav = [
  ['research', 'Research', BookOpen],
  ['victory', 'Victory', Trophy],
  ['rivals', 'Rivals', UsersRound],
  ['realms', 'Realms', Orbit],
] as const
const ageList = ['I', 'II', 'III', 'IV', 'V', 'VI']
const ageNames = ['Hearth', 'Crown', 'Engine', 'Current', 'Aether', 'Ascendant']
const clock = (v: number) =>
  Math.floor(Math.max(0, v) / 60) + ':' + String(Math.max(0, Math.floor(v)) % 60).padStart(2, '0')
const number = (n: number) => Math.floor(n).toLocaleString('en-US')
const progress = (v: number, n: number) => (
  <div
    role="progressbar"
    aria-label="Completion"
    aria-valuenow={Math.min(Math.floor(v), n)}
    aria-valuemax={n}
    className="scholar-meter"
  >
    <span style={{ width: Math.min(100, (100 * v) / n) + '%' }} />
  </div>
)
const nextResearch = (n: number) => (
  <span className="scholar-cost">
    <BookOpen size={15} />
    {number(n)}
  </span>
)
const realmEffect = (k: string, v: number) =>
  k === 'output'
    ? '+' + (v === 2 ? 5 : 25) + '% portal exports'
    : k === 'cost'
      ? '−' + (v === 2 ? 3.5 : 15) + '% portal costs (75% cap)'
      : k === 'stability'
        ? '−' + v + ' instability/min'
        : '+' + v + ' ' + k + '/min'

function Research({ s, send }: PanelProps) {
  const p = s.progress as ProgressState
  const [field, setField] = useState('Civilization')
  const [age, setAge] = useState(s.age)
  const [showQueue, setShowQueue] = useState(false)
  const waiting = p.queue.map((k) => byName.get(k)!).filter(Boolean)
  const next = waiting.find((t) => t.age <= s.age && ready(t, s.tech)) || waiting[0]
  const offers = technologies.filter((t) => t.age === age && t.discipline === field)
  const has = offers.filter((t) => s.tech.includes(t.name))
  const hybridsPage = field === 'Hybrids'
  const needs = offers[0] && !ready(offers[0], s.tech)
  const earned = Object.entries(p.yields).filter(([k]) => !secular(s, k))
  return (
    <>
      <div className="scholar-row">
        <b className="scholar-name">
          <BookOpen size={18} />
          {number(s.res.knowledge)} knowledge
        </b>
        <small>
          {s.tech.length} / {technologies.length} known
        </small>
      </div>
      {next && (
        <section>
          <div className="scholar-card">
            <div className="scholar-details">
              <small className="muted">Next research · {waiting.length} queued</small>
              <b>{next.name}</b>
              <small>
                {next.age > s.age
                  ? 'Opens in age ' + ageList[next.age - 1]
                  : number(s.res.knowledge) + ' / ' + next.cost + ' knowledge'}
              </small>
            </div>
            <button onClick={() => setShowQueue(!showQueue)}>{showQueue ? 'Hide' : 'Queue'}</button>
          </div>
          {progress(s.res.knowledge, next.cost)}
          {showQueue && (
            <>
              <small>
                Research runs automatically. Removing a prerequisite also removes plans that depend on it.
              </small>
              {waiting.map((t) => (
                <div className="scholar-card" key={t.id}>
                  <div className="scholar-details">
                    <b>{t.name}</b>
                    <small>
                      Age {ageList[t.age - 1]} · {t.discipline} · {t.cost} knowledge
                    </small>
                  </div>
                  <button aria-label={'Remove ' + t.name} onClick={() => send('progress/remove', t.name)}>
                    <X size={17} />
                  </button>
                </div>
              ))}
            </>
          )}
        </section>
      )}
      <select
        value={field}
        aria-label="Discipline"
        onChange={(e) => {
          const f = e.target.value
          setField(f)
          let level = 1
          while (
            level < s.age &&
            technologies.some((t) => t.age === level && t.discipline === f && s.tech.includes(t.name))
          )
            level++
          setAge(f === 'Hybrids' ? s.age : level)
        }}
      >
        {disciplines.map((d) => (
          <option value={d} key={d}>
            {d} · {technologies.filter((t) => t.discipline === d && s.tech.includes(t.name)).length} of{' '}
            {technologies.filter((t) => t.discipline === d).length}
          </option>
        ))}
        <option value="Hybrids">
          Hybrid exchanges · {p.hybrids.length} of {hybrids.length}
        </option>
      </select>
      <div className="ages">
        {ageList.map((n, i) => (
          <button
            key={n}
            aria-pressed={age === i + 1}
            aria-label={'Age ' + n + ' · ' + ageNames[i]}
            onClick={() => setAge(i + 1)}
          >
            {n}
            {s.age < i + 1 && <Lock size={11} />}
          </button>
        ))}
      </div>
      <div className="scholar-row">
        <b>{ageNames[age - 1]} age</b>
        <small>
          {age > s.age
            ? 'Opens at ' + 18 * (age - 1) + ':00'
            : hybridsPage
              ? '25-unit reserve'
              : has.length + ' / ' + offers.length + ' known'}
        </small>
      </div>
      {hybridsPage ? (
        <section>
          <p>
            Unlock both fields in this age to automate exchanges. Once a minute, each active exchange spends
            only stock above 25 units.
          </p>
          {hybrids.map((h, i) => {
            if (h.age !== age) return null
            const required = hybridNeeds(s, i),
              active = p.activeHybrids.includes(i),
              known = p.hybrids.includes(i)
            return (
              <div className="scholar-card" key={h.name}>
                <div className="scholar-details">
                  <b>{h.name}</b>
                  <small>
                    {h.first} × {h.second}
                  </small>
                  <small className="scholar-bright">
                    {costText(h.input)} → {costText(h.output)}
                  </small>
                  {required.length > 0 && <small>Needs {required.join(' and ')} research</small>}
                  {active && !exchangeReady(s, h) && (
                    <small className="bad">
                      {secular(s, Object.keys(h.output)[0]) ? 'Needs a faith' : 'Waiting for stock'}
                    </small>
                  )}
                </div>
                <button
                  disabled={!!required.length || (!known && s.res.knowledge < h.price)}
                  onClick={() => send('progress/hybrid', i)}
                  aria-label={
                    known
                      ? (active ? 'Pause ' : 'Resume ') + h.name
                      : 'Unlock ' + h.name + ' with ' + h.price + ' knowledge'
                  }
                  className={!known && !required.length && s.res.knowledge >= h.price ? 'primary' : ''}
                >
                  {known ? (active ? 'Pause' : 'Resume') : nextResearch(h.price)}
                </button>
              </div>
            )
          })}
        </section>
      ) : (
        <>
          {needs && (
            <button onClick={() => setAge(age - 1)}>
              Requires any age {ageList[age - 2]} {field} research <ChevronRight size={16} />
            </button>
          )}
          {field === 'Magic' && !s.magic.name && (
            <small>Found a faith to activate magical perks and spiritual yields.</small>
          )}
          <section>
            {offers.map((t) => {
              const known = s.tech.includes(t.name)
              const queued = p.queue.includes(t.name)
              const canStudy = age <= s.age && !needs && s.res.knowledge >= t.cost
              const plan = planResearch(s, t)
              return (
                <div key={t.id} className="scholar-card">
                  <div className="scholar-details">
                    <b className={known ? 'good' : ''}>{t.name}</b>
                    <small>
                      <span className="scholar-bright">
                        +{t.rate} {t.resource}/min
                      </span>{' '}
                      · {t.perk}
                    </small>
                    {known ? (
                      <small className="good">Discovered</small>
                    ) : (
                      !canStudy && (
                        <small>
                          {t.cost} knowledge
                          {plan.length > 1 ? ' · ' + (plan.length - 1) + ' prerequisites' : ''}
                        </small>
                      )
                    )}
                  </div>
                  {known ? (
                    <Check className="good" size={20} />
                  ) : canStudy ? (
                    <button
                      className="primary scholar-cta"
                      aria-label={'Study ' + t.name + ' for ' + t.cost + ' knowledge'}
                      onClick={() => send('progress/study', t.name)}
                    >
                      Study{nextResearch(t.cost)}
                    </button>
                  ) : (
                    <button
                      disabled={queued}
                      className="scholar-cta"
                      aria-label={'Queue ' + t.name}
                      onClick={() => send('progress/plan', t.name)}
                    >
                      {queued ? 'Queued' : plan.length > 1 ? 'Queue ' + plan.length : 'Queue'}
                      {plan.length > 1 && nextResearch(plan.reduce((n, a) => n + a.cost, 0))}
                    </button>
                  )}
                </div>
              )
            })}
          </section>
          <small>
            Choose any discovery to unlock the next age of this field. A queued path uses the lowest-cost
            prerequisites. Libraries and scholars supply knowledge.
          </small>
        </>
      )}
      {earned.length > 0 && (
        <details>
          <summary>Discovery yields per minute</summary>
          {earned.map(([k, v]) => (
            <div key={k} className="scholar-row">
              <span>{k}</span>
              <b className="good">+{v}</b>
            </div>
          ))}
        </details>
      )}
    </>
  )
}

function Victory({ s, send }: PanelProps) {
  const p = s.progress as ProgressState
  const [i, setI] = useState(p.active < 0 ? 0 : p.active)
  if (p.winner)
    return (
      <>
        <section className="scholar-result">
          <div className="scholar-name">
            <Crown size={24} /> {clock(p.finishedAt)} · Match concluded
          </div>
          <div className="scholar-winner">{p.winner}</div>
          <p>{p.outcome}</p>
          <small>Your world continues. Visit Realms to open a gate or fund new discoveries.</small>
        </section>
        <section>
          <h3>Final scores</h3>
          {p.results.map((r, k) => (
            <div className="scholar-row" key={k}>
              <span>
                {k + 1}. {r.name}
              </span>
              <b>{r.score}</b>
            </div>
          ))}
        </section>
      </>
    )
  const path = paths[i],
    checks = objectives(s, i),
    active = p.active === i
  const eligible = checks.every(passes)
  const needTech = !s.tech.includes(path.technology) && !p.queue.includes(path.technology)
  const research = planResearch(s, byName.get(path.technology)!)
  return (
    <>
      <section>
        <div className="scholar-row">
          <b className="scholar-name">
            <Clock3 size={17} />
            {clock(endTime - s.sec)} left
          </b>
          <span>{totalScore(s)} / 1,000</span>
        </div>
        {progress(s.sec, endTime)}
        <small>
          Commit from 90:00. Sustain a project for 8 minutes to win, or lead on score at 120:00. Every two
          seconds interrupted costs one second of progress.
        </small>
        {p.active >= 0 && (
          <button onClick={() => setI(p.active)}>
            <Flag size={15} />
            {paths[p.active].name} · {clock(p.seconds[p.active])}
          </button>
        )}
      </section>
      <select aria-label="Victory path" value={i} onChange={(e) => setI(+e.target.value)}>
        {paths.map((a, k) => (
          <option value={k} key={k}>
            {a.name} · {k === 5 ? 'Hybrid' : a.discipline}
          </option>
        ))}
      </select>
      <section>
        <p>{path.description}</p>
        {checks.map((c) => (
          <div key={c.label} className="scholar-row">
            <div className="scholar-name">
              {passes(c) ? <Check className="good" size={17} /> : <CircleDot size={15} />} {c.label}
            </div>
            <span>
              {number(c.value)} {c.less ? ' < ' : ' / '}
              {number(c.target)}
            </span>
          </div>
        ))}
        {needTech && (
          <button onClick={() => send('progress/plan', path.technology)}>
            Queue {research.length} discoveries{nextResearch(research.reduce((n, t) => n + t.cost, 0))}
          </button>
        )}
        {!needTech && !s.tech.includes(path.technology) && <small>{path.technology} queued</small>}
        <div className="scholar-row">
          <b>Progress</b>
          <b>{clock(p.seconds[i])} / 8:00</b>
        </div>
        {progress(p.seconds[i], winThreshold)}
        <small>
          Upkeep each minute · {costText(path.supply)}
          {p.prepaid[i] ? ' · ' + p.prepaid[i] + 's prepaid' : ''}
        </small>
        {active && p.stalled && <small className="bad">Interrupted · {p.stalled}</small>}
        {s.sec < commitmentTime ? (
          <small className="scholar-bright">Opens in {clock(commitmentTime - s.sec)}</small>
        ) : (
          <button
            className={active ? '' : 'primary'}
            disabled={!active && !eligible}
            onClick={() => send('progress/commit', i)}
          >
            {active ? 'Suspend project' : p.active >= 0 ? 'Switch commitment' : 'Commit to victory'}
          </button>
        )}
      </section>
      <section>
        <h3>Score breakdown</h3>
        {Object.entries(scorecard(s)).map(([k, v]) => (
          <div key={k} className="scholar-row">
            <span>{k}</span>
            <b>{v}</b>
          </div>
        ))}
        <small>
          Industry, Military and Magic earn up to 300, 100 and 50 points in order of relative achievement.
          Prosperity earns up to 150 and each other area earns 100.
        </small>
        <details>
          <summary>Full score targets</summary>
          <small>
            100 households and 600 gold · 5 cities and 36 site levels · 6 masterpieces · 6 council
            endorsements · 60 discoveries (each wonder counts as 2) · 3,000 manufactured goods · 4 supplied
            seats · 12 congregations.
          </small>
        </details>
      </section>
    </>
  )
}

function Rivals({ s, send, focus }: PanelProps) {
  const p = s.progress as ProgressState
  return (
    <>
      <div className="scholar-row">
        <b>Your score</b>
        <strong className="scholar-bright">{totalScore(s)} / 1,000</strong>
      </div>
      <small>
        Rivals invest revenue in expansion, research and influence. File up to two appeals per rival during
        their final 8 minutes to interrupt their bid.
      </small>
      {[...p.rivals]
        .sort((a, b) => b.seconds - a.seconds || b.score - a.score || a.id - b.id)
        .map((r) => {
          const capital = s.cities.find((c) => c.owner === r.id)
          const active = r.seconds > 0 && !p.winner
          const obstacle = rivalObstacle(s, r)
          return (
            <section key={r.id}>
              <div className="scholar-card">
                <div className="scholar-details">
                  <b>
                    {r.name} · {r.score} pts
                  </b>
                  <small>
                    {r.style} · {r.settlements} {r.settlements === 1 ? 'city' : 'cities'}
                  </small>
                </div>
                {capital && (
                  <button aria-label={'Locate ' + r.name} onClick={() => focus(capital)}>
                    <MapPin size={18} />
                  </button>
                )}
              </div>
              <div className="scholar-row">
                <b className="scholar-name">{paths[r.path].name}</b>
                <small>{clock(r.seconds)}</small>
              </div>
              {progress(r.seconds, winThreshold)}
              {!p.winner && (
                <>
                  {s.sec < r.start ? (
                    <small>Earliest commitment · {clock(r.start)}</small>
                  ) : (
                    obstacle && <small className="bad">{obstacle}</small>
                  )}
                  {active && r.delays < 2 && (
                    <>
                      <small>Pause for 30s and reverse up to 90s of progress.</small>
                      <button
                        disabled={!available(s, contestCost(r))}
                        onClick={() => send('progress/contest', r.id)}
                      >
                        Appeal · {costText(contestCost(r))}
                      </button>
                    </>
                  )}
                  {active && r.delays >= 2 && <small>Both appeals used</small>}
                </>
              )}
              <small>
                {r.research} discoveries · {number(r.treasury)} gold · {number(r.influence)} influence
              </small>
            </section>
          )
        })}
    </>
  )
}

function Realms({ s, send }: PanelProps) {
  const p = s.progress as ProgressState
  const [type, setType] = useState(0)
  const [page, setPage] = useState('Gates')
  const [realmIndex, setRealmIndex] = useState(0)
  const r = p.realms[realmIndex]
  useEffect(() => {
    if (p.realms.length && page === 'Gates')
      document.querySelector('.realm-map')?.closest('.sheetBody')?.scrollTo({ top: 0 })
  }, [p.realms.length, page])
  if (!p.winner)
    return (
      <section>
        <div className="scholar-name">
          <Lock size={17} /> Beyond the Great Turning
        </div>
        <p>
          Complete the match to open new realms in this save. Even if a rival wins, your cities, production
          lines and discoveries carry forward.
        </p>
        <small>12 island worlds · 15 megastructures · 20 discoveries</small>
        {templates.map(([name, story]) => (
          <div key={name} className="scholar-card">
            <Globe2 className="scholar-bright" size={16} />
            <div className="scholar-details">
              <b>{name}</b>
              <small>{story}</small>
            </div>
          </div>
        ))}
      </section>
    )
  const gate = gateCost(p.realms.length)
  const celestial = monumentCost(p.monuments.length)
  return (
    <>
      {(!r || p.challenge || page !== 'Gates') && (
        <section>
          <div className="scholar-row">
            <h3>Endless age</h3>
            <b>{p.realms.length} gates</b>
          </div>
          <small>
            {number(s.res.knowledge)} knowledge · {number(s.res.gold)} gold · {number(s.res.iron)} iron
          </small>
          {p.challenge ? (
            <>
              <b>{p.challenge.title}</b>
              <small>
                {clock(p.challenge.due - s.sec)} left · Earn {p.challenge.reward} each of knowledge and gold
              </small>
              <button
                className="primary"
                disabled={s.res[p.challenge.resource] < p.challenge.amount}
                onClick={() => send('progress/respond')}
              >
                Deliver {p.challenge.amount} {p.challenge.resource}
              </button>
            </>
          ) : (
            <small>Next realm request in {clock(p.nextChallenge - s.sec)}</small>
          )}
        </section>
      )}
      <div className="scholar-tabs">
        {['Gates', 'Discoveries', 'Great works'].map((t) => (
          <button key={t} aria-pressed={page === t} onClick={() => setPage(t)}>
            {t}
          </button>
        ))}
      </div>
      {page === 'Gates' && (
        <>
          {r && (
            <section>
              <select
                aria-label="Active crossing"
                value={realmIndex}
                onChange={(e) => setRealmIndex(+e.target.value)}
              >
                {p.realms.map((item, i) => (
                  <option key={i} value={i}>
                    #{i + 1} · {climates[item.variant]} {templates[item.type][0]}
                  </option>
                ))}
              </select>
              <ColonyMap s={s} send={send} index={realmIndex} key={realmIndex} />
            </section>
          )}
          <section>
            <h3>Open a crossing</h3>
            <select aria-label="Realm" value={type} onChange={(e) => setType(+e.target.value)}>
              {templates.map(([label], i) => (
                <option value={i} key={label}>
                  {label}
                </option>
              ))}
            </select>
            <p>{templates[type][1]}</p>
            <small className="scholar-bright">
              {frontiers[type].title} · {frontiers[type].task}
            </small>
            <small>
              Trade {templates[type][2]} for {templates[type][3]}. Climate sets the exchange rate.
            </small>
            <small>Gate cost · {costText(gate)}</small>
            {secular(s, templates[type][3]) ? (
              <small>Found a faith to receive these exports.</small>
            ) : (
              <button
                disabled={!available(s, gate)}
                className="primary"
                onClick={() => {
                  setRealmIndex(p.realms.length)
                  send('progress/gate', type)
                }}
              >
                Open gate
              </button>
            )}
          </section>
        </>
      )}
      {page === 'Discoveries' && (
        <section>
          {advances.map(([title, k], i) => (
            <div key={title} className="scholar-card">
              <div className="scholar-details">
                <b>{title}</b>
                <small>
                  Lv. {p.infinite[i]} · {realmEffect(k, 2)}
                </small>
                {secular(s, k) && <small>Needs a faith</small>}
              </div>
              <button
                aria-label={'Study ' + title}
                disabled={
                  s.res.knowledge < advanceCost(p.infinite[i]) ||
                  secular(s, k) ||
                  (k === 'cost' && realmSavings(p) >= 0.75)
                }
                onClick={() => send('progress/advance', i)}
              >
                {nextResearch(advanceCost(p.infinite[i]))}
              </button>
            </div>
          ))}
        </section>
      )}
      {page === 'Great works' && (
        <section>
          <h3>Megastructures</h3>
          <small>
            {p.realms.length ? 'Next project · ' + costText(celestial) : 'Establish a colony first.'}
          </small>
          {monuments.map(([title, k], i) => (
            <div key={title} className="scholar-card">
              <div className="scholar-details">
                <b>{title}</b>
                <small>{realmEffect(k, 25)}</small>
                {secular(s, k) && <small>Needs a faith</small>}
              </div>
              {p.monuments.includes(i) ? (
                <Check className="good" />
              ) : (
                <button
                  disabled={secular(s, k) || !p.realms.length || !available(s, celestial)}
                  onClick={() => send('progress/monument', i)}
                >
                  Build
                </button>
              )}
            </div>
          ))}
        </section>
      )}
    </>
  )
}

export function Progress(props: PanelProps) {
  const [tab, setTab] = useState<string>(nav.some(([t]) => t === props.tab) ? props.tab : 'research')
  useEffect(() => {
    if (nav.some(([t]) => t === props.tab)) setTab(props.tab)
  }, [props.tab])
  return (
    <div className="scholar">
      <div className="scholar-nav">
        {nav.map(([id, title, Icon]) => (
          <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>
            <Icon size={16} />
            {title}
          </button>
        ))}
      </div>
      {tab === 'research' && <Research {...props} />}
      {tab === 'victory' && <Victory {...props} />}
      {tab === 'rivals' && <Rivals {...props} />}
      {tab === 'realms' && <Realms {...props} />}
    </div>
  )
}
