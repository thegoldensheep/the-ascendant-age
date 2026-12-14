import { useState } from 'react'
import { ArrowRight, CheckCircle2, Compass, FlagTriangleRight, MapPin, Timer } from 'lucide-react'
import { Sprite } from './Map'
import type { Game, Send } from './shared'
import { available, costText, exchangeReady, realmFlows, templates, type ProgressState } from './progress'
import {
  center,
  chart,
  effects,
  frontiers,
  validPlans,
  worldChart,
  byKind,
  surveyCost,
  reach,
  terrainNames,
  border,
  type Frontier,
} from './progressWorld'

// Deep sky, reflected light, rock, grass, tree and water. Biome palettes follow the template registry.
const themes = [
  ['#092f35', '#44a491', '#79693f', '#a6c861', '#125e47', '#75fbfa'],
  ['#2b1324', '#af3940', '#743937', '#ce8353', '#532637', '#ffb050'],
  ['#0a2141', '#1b88b8', '#515779', '#85cfc6', '#176d90', '#a5ffff'],
  ['#182235', '#58646d', '#675247', '#af9173', '#38485b', '#f5b158'],
  ['#142c55', '#74c1cd', '#9e6f52', '#e4c15e', '#5d794a', '#c0fbff'],
  ['#232341', '#7653c2', '#84486d', '#bd76b1', '#592373', '#bafffb'],
  ['#182a43', '#467990', '#567387', '#b8d7e7', '#45779f', '#dbffff'],
  ['#211738', '#ab5baf', '#754a70', '#dda2be', '#804078', '#fff399'],
  ['#151524', '#4a4969', '#4a4861', '#89788a', '#2f3159', '#d398ff'],
  ['#312534', '#a26837', '#76504a', '#ddaa5c', '#6d4433', '#ffeba0'],
  ['#213450', '#6f9fac', '#ad815c', '#d9d99a', '#49746f', '#ffec92'],
  ['#102533', '#428a98', '#6a525f', '#74aea0', '#1b5254', '#84ffff'],
]
function Grove({ theme: t }: { theme: string[] }) {
  return (
    <g>
      {[
        [0, -2, 1.15],
        [-10, 3, 0.83],
        [10, 4, 0.79],
        [-3, 8, 0.68],
      ].map(([x, y, z], i) => (
        <g key={i} transform={'translate(' + x + ' ' + y + ')scale(' + z + ')'}>
          <ellipse cx={3} cy={5} rx={8} ry={3} fill="#151c26" opacity=".32" />
          <path d="M-1 1h2v6h-2z" fill={t[2]} />
          <path d="M0 -18L6 -6L4 -6L8 2L0 4L-7 2L-4 -6L-6 -6Z" fill={t[4]} />
          <path d="M0 -17L-5 -6L-3 -7L-6 1L-1 -1Z" fill={t[3]} />
          <path d="M0 -16L-3 -7L-1 -9Z" fill="#f8ffac" opacity=".75" />
        </g>
      ))}
    </g>
  )
}
function Relief({ kind, theme: t }: { kind: number; theme: string[] }) {
  if (kind === 0) return <Grove theme={t} />
  if (kind === 1)
    return (
      <g>
        <path d="M-22 3L-11 -11L-5 -7L1 -19L19 5L3 11L-9 9Z" fill="#303640" />
        <path d="M-22 3L-11 -11L-9 -4L-7 -6L-10 7L1 -19L-2 -4L0 2L3 11L-8 7Z" fill="#b3aba0" />
        <path
          d="M-11 -11L-15 -5L-11 -7L-9 -6L-9 -9L-7 -5ZM1 -19L-5 -6L-2 -8L1 -5L3 -9L8 -7Z"
          fill="#fbf4e0"
        />
        <path d="M8 8L12 -6L18 5L15 9Z" fill={t[2]} />
        <path d="M8 7L12 -5L12 7Z" fill={t[3]} />
      </g>
    )
  if (kind === 2)
    return (
      <g>
        <path d="M-19 -2Q-14 -11 -8 -8L3 -13L17 -5L15 4L2 11L-10 8Z" fill={t[4]} />
        <path
          d="M-15 -3Q-12 -8 -4 -7L5 -10L14 -4L12 2L3 6L2 12L6 17L5 21L-2 23L0 17L-4 7L-10 6Z"
          fill={t[5]}
        />
        <path d="M-7 1L2 -3M1 2L6 0M-2 4L1 8" fill="none" stroke="white" strokeWidth="1.2" />
        <path d="M-3 21L5 21L4 32L2 29L0 35L-2 30Z" fill={t[5]} opacity=".72" />
      </g>
    )
  return null
}
function Islands({ b, type, selected }: { b: Frontier; type: number; selected: number }) {
  const t = themes[type]
  return (
    <svg aria-hidden className="realm-art" viewBox="0 0 320 292">
      <defs>
        <linearGradient id="realmland" x2=".26" y2="1">
          <stop stopColor={t[3]} />
          <stop offset="1" stopColor={t[4]} />
        </linearGradient>
        <radialGradient id="realmsky">
          <stop stopColor={t[1]} />
          <stop offset="1" stopColor={t[0]} />
        </radialGradient>
        <linearGradient id="realmrock" x2="1" y2=".4">
          <stop stopColor={t[2]} />
          <stop offset=".72" stopColor="#242539" />
          <stop offset="1" stopColor={t[2]} />
        </linearGradient>
      </defs>
      <rect width={320} height={292} fill="url(#realmsky)" />
      <g stroke={t[5]} fill="none" opacity=".16" strokeWidth=".8">
        {[87, 144, 149, 169].map((r) => (
          <circle key={r} cx="160" cy="146" r={r} />
        ))}
        {chart.map(({ x, y }, i) => (
          <path key={i} d={'M160 146 L' + (160 + (x - 160) * 1.7) + ' ' + (146 + (y - 146) * 1.7)} />
        ))}
      </g>
      {Array.from({ length: 118 }, (_, i) => (
        <circle
          key={i}
          cx={(i * i * 53 + type * 9) % 313}
          cy={(i * 97 + 19) % 291}
          r={i % 7 ? 0.62 : 1.22}
          fill={t[5]}
          opacity={0.1 + 0.13 * (i % 5)}
        />
      ))}
      {chart.map(
        ({ x, y }, i) =>
          b.surveyed.includes(i) &&
          border[i].map((j) =>
            j < i && b.surveyed.includes(j) ? (
              <g key={i + '-' + j}>
                <line x1={x} y1={y} x2={chart[j].x} y2={chart[j].y} stroke="#846230" strokeWidth={5} />
                <line
                  x1={x}
                  y1={y}
                  x2={chart[j].x}
                  y2={chart[j].y}
                  stroke="#ffe9aa"
                  strokeWidth={3}
                  strokeDasharray="2 1"
                />
              </g>
            ) : null,
          ),
      )}
      {chart.map(({ x, y }, i) => {
        const known = b.surveyed.includes(i)
        const held = i === center || b.claimed[i]
        const edge = known || reach(b, i)
        return (
          <g transform={'translate(' + x + ' ' + y + ')'} key={i}>
            <g opacity={known ? 1 : edge ? 0.78 : 0.37}>
              <path d="M-25 -11L-24 13L-12 21L-6 19L3 29L16 18L21 17L25 4L24 -10Z" fill="url(#realmrock)" />
              <path d="M-24 -5L-24 10L-9 21L-12 8L3 25L2 7L-17 1Z" fill={t[2]} />
              <path
                d="M-24 -9L-13 -14L-10 -20L1 -23L20 -12L26 -6L24 5L17 11L15 14L2 20L-6 18L-18 10L-23 9L-26 -2Z"
                fill="url(#realmland)"
                stroke={known ? '#ffe7a6' : edge ? t[5] : t[3]}
                strokeWidth=".9"
              />
              <path d="M-22 -10L-12 -14L-9 -19L3 -21L18 -12L-10 -1L-24 0Z" fill={t[3]} opacity=".44" />
              <path
                d="M-19 5L-13 8M16 -5L19 -3M-16 -8L-11 -10M1 15L8 12"
                stroke="#fff4bb"
                opacity=".52"
                strokeWidth="1.4"
              />
              {!held && <Relief theme={t} kind={b.tiles[i]} />}
              {!known && (
                <path d="M-24 -9L0 -23L23 -10L24 5L1 20L-23 9Z" fill={t[0]} opacity={edge ? 0.26 : 0.45} />
              )}
            </g>
            {i === selected && (
              <path
                d="M0 -29L28 -14L28 14L0 29L-28 14L-28 -14Z"
                stroke="#ffe69f"
                fill="#fcec8c23"
                strokeWidth="2.5"
              />
            )}
          </g>
        )
      })}
    </svg>
  )
}
export function ColonyMap({ s, send, index }: { s: Game; send: Send; index: number }) {
  const p = s.progress as ProgressState,
    r = p.realms[index],
    b = r.frontier ?? worldChart(s.seed, index, r.type)
  const [hex, select] = useState(
    () => b.crew?.hex ?? border[center].find((i) => !b.surveyed.includes(i)) ?? center,
  )
  const [confirm, setConfirm] = useState(false)
  const order = (action: string) => {
    send('progress/island', { realm: index, hex, action })
    setConfirm(false)
  }
  const pending = b.crew?.hex === hex,
    known = b.surveyed.includes(hex),
    near = reach(b, hex)
  const bonus = effects(r),
    challenge = frontiers[r.type],
    plans = validPlans(r, b, hex),
    built = b.claimed[hex]
  const flows = realmFlows(p, r),
    trading = r.active && exchangeReady(s, flows)
  const objective = bonus.restored ? challenge.landmark : challenge.title
  const delta = trading ? bonus.rate : -6
  const ruins = b.tiles.indexOf(3)
  return (
    <div className="realm-map">
      <div className="scholar-row">
        <small>
          {b.surveyed.length} / 19 charted · {r.level} {r.level === 1 ? 'colony' : 'colonies'}
        </small>
        <small className={b.strain >= 70 ? 'bad' : ''}>
          Strain {b.strain}% ({delta > 0 ? '+' : ''}
          {delta}/min)
        </small>
      </div>
      <div className="realm-sky">
        <Islands b={b} type={r.type} selected={hex} />
        {chart.map(({ x, y }, i) => {
          const status =
            i === center ? 'Gate' : b.claimed[i] ? byKind[b.claimed[i]].title : terrainNames[b.tiles[i]]
          const open = b.surveyed.includes(i),
            reachable = reach(b, i)
          const sprite = i === center ? 0 : b.claimed[i] ? byKind[b.claimed[i]].icon : i === ruins ? 7 : -1
          const traveling = b.crew?.hex === i
          return (
            <button
              key={i}
              aria-label={
                'Island ' + (i + 1) + ' · ' + status + (open ? '' : reachable ? ' · survey' : ' · distant')
              }
              aria-pressed={hex === i}
              onClick={() => {
                select(i)
                setConfirm(false)
              }}
              style={{ left: x / 3.2 + '%', top: y / 2.92 + '%' }}
              className="realm-hex"
            >
              {sprite >= 0 && <Sprite size={44} id={sprite} />}
              {traveling ? (
                <span className="realm-spot waiting">{b.crew!.due - s.sec}</span>
              ) : !open && reachable ? (
                <span className="realm-spot">
                  <Compass size={14} />
                </span>
              ) : null}
            </button>
          )
        })}
      </div>
      <div className="scholar-row">
        <b className="scholar-name">
          <MapPin size={15} />
          {terrainNames[b.tiles[hex]]} · {hex + 1}
        </b>
        {b.crew ? (
          <small className="scholar-name">
            <Timer size={14} />
            Crew at {b.crew.hex + 1} · {b.crew.due - s.sec}s
          </small>
        ) : (
          <small>{known ? 'Surveyed' : near ? 'In reach' : 'Uncharted'}</small>
        )}
      </div>
      {hex === center ? (
        <small>
          {templates[r.type][1]} Chart adjacent islands, then settle or improve them. At 70% strain, exports
          halve. Refuges or a pause let the islands recover.
        </small>
      ) : built ? (
        <div className="scholar-row">
          <div className="scholar-details">
            <b>{built === 'monument' ? challenge.landmark : byKind[built].title}</b>
            <small>{byKind[built].description}</small>
          </div>
          {built !== 'monument' && (
            <button onClick={() => (confirm ? order('clear') : setConfirm(true))}>
              {confirm ? 'No refund · clear?' : 'Clear'}
            </button>
          )}
        </div>
      ) : !known ? (
        near ? (
          <button
            className="primary"
            disabled={!!b.crew || !available(s, surveyCost(hex))}
            onClick={() => order('explore')}
          >
            {pending
              ? 'Survey underway'
              : b.crew
                ? 'Survey crew is away'
                : 'Survey · ' + costText(surveyCost(hex))}
          </button>
        ) : (
          <small>Survey a neighboring island first. Tap a compass to send your crew.</small>
        )
      ) : (
        <div className="realm-plans">
          {plans.map((plan) => {
            const locked = plan.kind === 'monument' && !bonus.qualifies
            return (
              <button
                key={plan.kind}
                disabled={locked || !available(s, plan.cost)}
                onClick={() => order(plan.kind)}
              >
                <Sprite id={plan.icon} size={36} />
                <span className="scholar-details">
                  <b>
                    {plan.title} · {costText(plan.cost)}
                  </b>
                  <small>{locked ? 'Finish this realm’s challenge first.' : plan.description}</small>
                </span>
              </button>
            )
          })}
        </div>
      )}
      <div className="realm-task">
        <div className="scholar-details">
          <b className="scholar-name">
            {bonus.restored ? <CheckCircle2 size={16} /> : <FlagTriangleRight size={16} />}
            {objective}
          </b>
          <small>
            {bonus.restored
              ? 'Monument restored · +50% exports'
              : bonus.qualifies
                ? 'Restore the ruins for +50% exports.'
                : challenge.task}
          </small>
        </div>
        <button
          onClick={() => {
            select(ruins)
            setConfirm(false)
          }}
        >
          Ruins {ruins + 1}
        </button>
      </div>
      <div className="scholar-row">
        <div className="scholar-details">
          <b className="scholar-name">
            {costText(flows.input)}
            <ArrowRight size={14} />
            {costText(flows.output)}/min
          </b>
          <small>
            {trading ? 'Trading' : r.active ? 'Reserve 25 plus cargo' : 'Resting'} ·{' '}
            {r.delivered.toLocaleString('en-US')} delivered
          </small>
        </div>
        <button onClick={() => send('progress/toggle', index)}>{r.active ? 'Rest' : 'Resume'}</button>
      </div>
      <small>
        Tap islands to build. Refuges reduce strain. At 70%, exports halve. Rest to recover 6 per minute.
      </small>
    </div>
  )
}
