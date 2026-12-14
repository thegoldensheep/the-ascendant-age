import { dilemmas, district, godName, holidays, society, type Design } from './magicFaith'
import { useState, type ReactNode } from 'react'
import {
  Bird,
  BookOpen,
  Check,
  Clock3,
  Eclipse,
  Flame,
  Gem,
  Heart,
  Leaf,
  MapPin,
  Moon,
  Mountain,
  Network,
  Orbit,
  Sparkles,
  Stars,
  Sun,
  SunMedium,
  Wand2,
  Waves,
  Zap,
} from 'lucide-react'
import { distance, type PanelProps, type Game, type Tile } from './shared'
import { domains, effects, forms, gods, modifiers, targets, tenets } from './magicLore'
import {
  arts,
  commission,
  activeMissions,
  allGifts,
  bookID,
  castError,
  coord,
  flowMode,
  flowModes,
  flows,
  freshWeave,
  giftText,
  magicBonus,
  mem,
  missionLimit,
  mystery,
  newPatronCost,
  offering,
  patronGift,
  pilgrimage,
  priceText,
  protection,
  riteError,
  runes,
  same,
  sameFaith,
  techGifts,
  until,
  weaveInfo,
  type Weave,
} from './magic'
import './magic.css'

const pages = ['Pantheon', 'Spells', 'Pilgrims', 'Rituals', 'Ley lines', 'Creed', 'Quests']
const icons = [Heart, Flame, Waves, Mountain, Zap, Leaf, Sun, Moon, SunMedium, Clock3, Bird, Eclipse]
const tints = [
  '#ffb3a8',
  '#fdab64',
  '#81d2fa',
  '#dbb582',
  '#c8b5ff',
  '#a6de95',
  '#ffe78a',
  '#a2b4ed',
  '#93edeb',
  '#f6d5a0',
  '#d2cad6',
  '#e1a0ef',
]
const epithets = [
  'Tender of the first garden',
  'Keeper of the waking forge',
  'The voice beneath the tides',
  'Bearer of the deep roots',
  'Rider of the north wind',
  'She who sows the stars',
  'Keeper of a thousand lamps',
  'Guide of the hidden roads',
  'Weaver of waking dreams',
  'The keeper of lost hours',
  'Witness at the final shore',
  'The silence between stars',
]
const pct = (v: number) => Math.round(100 * v) + '%'
const seconds = (n: number) =>
  Math.floor(Math.ceil(n) / 60) + ':' + String(Math.ceil(n) % 60).padStart(2, '0')
const value = (v: number) => Math.floor(10 * v) / 10
const exact = (v: number) => v.toFixed(1)
const can = (s: Game, c: Record<string, number>) => Object.entries(c).every(([k, v]) => s.res[k] >= v)
function Sigil({ i, large = false, tint = i }: { i: number; large?: boolean; tint?: number }) {
  const Icon = icons[i]
  return (
    <span className={'mg-sigil' + (large ? ' mg-big' : '')} style={{ color: tints[tint] }} aria-hidden>
      <Icon size={large ? 32 : 19} strokeWidth={1.5} />
    </span>
  )
}
function Choice({
  label,
  value,
  on,
  children,
}: {
  label: string
  value: number
  on: (i: number) => void
  children: ReactNode
}) {
  return (
    <label className="mg-field">
      <span>{label}</span>
      <select value={value} onChange={(e) => on(Number(e.target.value))}>
        {children}
      </select>
    </label>
  )
}
function CreedChoices({ ids, on }: { ids: number[]; on: (t: number[]) => void }) {
  return (
    <>
      {ids.map((t, i) => (
        <Choice
          key={i}
          label={'Tenet ' + (i + 1) + ' · ' + domains[Math.floor(t / 4)]}
          value={t}
          on={(v) => on(ids.map((x, j) => (i === j ? v : x)))}
        >
          {domains.map((d, j) => (
            <optgroup key={d} label={d} disabled={ids.some((id, k) => k !== i && Math.floor(id / 4) === j)}>
              {tenets.slice(j * 4, j * 4 + 4).map(([name, k, n], r) => (
                <option value={4 * j + r} key={r}>
                  {name} · {effects[k]} +{pct(n)}
                </option>
              ))}
            </optgroup>
          ))}
        </Choice>
      ))}
    </>
  )
}
function PatronPicker({ id, on, exclude = [] }: { id: number; on: (v: number) => void; exclude?: number[] }) {
  const [name, domain, key] = gods[id]
  return (
    <>
      <div className="mg-deity">
        <Sigil large i={id} />
        <div>
          <h3>
            {name} · {domain}
          </h3>
          <small>{epithets[id]}</small>
          <div className="good">{effects[key]}</div>
        </div>
      </div>
      <Choice label="Choose a patron" value={id} on={on}>
        {gods.map(
          ([god, d, k], i) =>
            !exclude.includes(i) && (
              <option key={i} value={i}>
                {god} · {d} · {effects[k]}
              </option>
            ),
        )}
      </Choice>
    </>
  )
}
const iconNames = [
  'Heart',
  'Fire',
  'Sea',
  'Mountain',
  'Lightning',
  'Leaf',
  'Sun',
  'Moon',
  'Wheel',
  'Clock',
  'Bird',
  'Eclipse',
]
const colorNames = [
  'Rose',
  'Amber',
  'Sky',
  'Bronze',
  'Lilac',
  'Moss',
  'Gold',
  'Indigo',
  'Jade',
  'Honey',
  'Pearl',
  'Orchid',
]
function Identity({ d, set, ids }: { d: Design; set: (v: Design) => void; ids: number[] }) {
  return (
    <details className="mg-identity">
      <summary>Emblem, holy day &amp; divine names</summary>
      <div className="mg-deity">
        <Sigil i={d.emblem} tint={d.tint} large />
        <div>
          <strong>
            {colorNames[d.tint]} {iconNames[d.emblem]}
          </strong>
          <small>
            {holidays[d.day][0]} · {holidays[d.day][1]} every 9 min
          </small>
        </div>
      </div>
      <div className="grid">
        <Choice label="Emblem" value={d.emblem} on={(emblem) => set({ ...d, emblem })}>
          {iconNames.map((label, i) => (
            <option value={i} key={i}>
              {label}
            </option>
          ))}
        </Choice>
        <Choice label="Color" value={d.tint} on={(tint) => set({ ...d, tint })}>
          {colorNames.map((label, i) => (
            <option value={i} key={i}>
              {label}
            </option>
          ))}
        </Choice>
      </div>
      <Choice label="Holy day" value={d.day} on={(day) => set({ ...d, day })}>
        {holidays.map(([name, effect], i) => (
          <option key={i} value={i}>
            {name} · {effect}
          </option>
        ))}
      </Choice>
      {ids.map((id) => (
        <label className="mg-field" key={id}>
          <span>Name of the {gods[id][1]} deity</span>
          <input
            value={d.names[id] || ''}
            maxLength={22}
            placeholder={gods[id][0]}
            onChange={(e) => set({ ...d, names: { ...d.names, [id]: e.target.value } })}
          />
        </label>
      ))}
    </details>
  )
}
function Academy({ s, send }: PanelProps) {
  const m = mem(s)
  const [subject, pick] = useState(0)
  const studied = arts(s)
  const next = studied.includes(subject) ? gods.findIndex((_, i) => !studied.includes(i)) : subject
  const price = 8 * (studied.length + 1)
  return (
    <section>
      <h3>Arcane academy</h3>
      <p>
        Study magic through scholarship. Channel mana from shrines and compose spells without worship or
        patron obligations.
      </p>
      {studied.length > 0 && (
        <strong className="good">Learned · {studied.map((i) => gods[i][1]).join(' · ')}</strong>
      )}
      {studied.length < s.age ? (
        <>
          <Choice label="School" value={next} on={pick}>
            {gods.map(
              ([, domain, k], i) =>
                !studied.includes(i) && (
                  <option key={i} value={i}>
                    {domain} · {effects[k]}
                  </option>
                ),
            )}
          </Choice>
          <button
            className="primary"
            disabled={s.res.knowledge < price}
            onClick={() => send('magic/academy', next)}
          >
            Study {gods[next][1]} · {price} knowledge
          </button>
        </>
      ) : (
        <small>One school per age. {s.age < 6 ? 'Another opens in age ' + (s.age + 1) + '.' : ''}</small>
      )}
      <small>
        Devotion, rituals, pilgrimages and Apotheosis require a faith. You can found one later and keep your
        learned domains.
      </small>
      {m.instability > 0 && (
        <button disabled={!can(s, { water: 10, knowledge: 5 })} onClick={() => send('magic/calm')}>
          Cleanse 20 · 10 water · 5 knowledge
        </button>
      )}
    </section>
  )
}
function Found({ s, send }: PanelProps) {
  const [name, setName] = useState('The First Light')
  const [design, edit] = useState<Design>({ emblem: 6, tint: 6, day: 0, names: {} })
  const [god, setGod] = useState(0),
    [ten, setTen] = useState([1, 12])
  return (
    <section>
      <h3>Found a faith</h3>
      <p>
        Choose a patron and two tenets from different traditions. A faith gives your shrines power and opens a
        congregation in your first city.
      </p>
      <label className="mg-field">
        <span>Faith name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={32} />
      </label>
      <PatronPicker id={god} on={setGod} />
      <CreedChoices ids={ten} on={setTen} />
      <Identity d={design} set={edit} ids={[god]} />
      <button
        className="primary mg-wide"
        disabled={s.res.devotion < 20 || !name.trim()}
        onClick={() => send('magic/found', { name, god, tenets: ten, design })}
      >
        <Stars size={17} /> Found faith · 20 devotion
      </button>
      <small>
        Patrons stay for the entire game. You can reform tenets later. To remain secular, simply close this
        panel.
      </small>
    </section>
  )
}
function Pantheon({ s, send }: PanelProps) {
  const m = mem(s)
  const [god, setGod] = useState(0)
  const joined = m.patrons.map((p) => p.god)
  const next = joined.includes(god) ? gods.findIndex((_, i) => !joined.includes(i)) : god
  const nextCost = newPatronCost(s)
  return (
    <>
      <div className="row">
        <h3>Your patrons</h3>
        <span className="tag">
          {joined.length} / {s.age} seats
        </span>
      </div>
      {m.patrons.map((p) => {
        const [, d, k] = gods[p.god],
          name = godName(s, p.god),
          rival = (p.god + 6) % 12
        return (
          <section key={p.god}>
            <div className="mg-deity">
              <Sigil large i={p.god} />
              <div>
                <h3>
                  {name} · {d}
                </h3>
                <small>{epithets[p.god]}</small>
                <div className={p.favor >= 0 ? 'good' : 'bad'}>{giftText({ [k]: patronGift(p) })}</div>
              </div>
            </div>
            <div className="row">
              <strong>
                Favor {p.favor > 0 ? '+' : ''}
                {p.favor}
              </strong>
              <small>−1 each minute</small>
            </div>
            <div className="mg-dial">
              <i style={{ left: (p.favor + 100) / 2 + '%' }} />
            </div>
            <div className="row">
              <button
                disabled={p.giftAt > s.sec || p.favor >= 100 || !can(s, offering(p))}
                onClick={() => send('magic/gift', p.god)}
              >
                {p.giftAt > s.sec ? seconds(p.giftAt - s.sec) : 'Offer ' + priceText(offering(p))}
              </button>
              <button
                className={p.auto ? 'active' : ''}
                aria-pressed={p.auto}
                onClick={() => send('magic/autoGift', p.god)}
              >
                {p.auto ? 'Auto on' : 'Auto off'}
              </button>
            </div>
            <small>
              Each gift adds {Math.round(20 * (1 + magicBonus(s, 'grace')))} favor
              {joined.includes(rival) ? ' and costs 4 favor with ' + godName(s, rival) : ''}. Auto offers at
              35 or below each minute.
            </small>
          </section>
        )
      })}
      <small>
        Below zero, gifts become penalties. At −35 favor a schism cuts flow by 35% until you convene a council
        in Creed.
      </small>
      {m.patrons.length < 6 && (
        <section>
          <h3>Expand the pantheon</h3>
          <PatronPicker id={next} on={setGod} exclude={joined} />
          <p>Competes for offerings with {godName(s, (next + 6) % 12)}. Patrons never leave once invited.</p>
          <button
            className="mg-wide"
            disabled={s.res.devotion < nextCost || joined.length >= s.age}
            onClick={() => send('magic/join', next)}
          >
            {joined.length >= s.age
              ? 'New seat in age ' + (s.age + 1)
              : 'Invite ' + gods[next][0] + ' · ' + nextCost + ' devotion'}
          </button>
        </section>
      )}
      <section>
        <h3>Combined blessings</h3>
        <p>{giftText(allGifts(s)) || 'No active gifts.'}</p>
        {giftText(techGifts(s)) && <small>Includes research · {giftText(techGifts(s))}</small>}
      </section>
    </>
  )
}
function Tradition({ s, send }: PanelProps) {
  const m = mem(s),
    b = society(s),
    q = dilemmas[b.issue]
  const [draft, edit] = useState<Design>({ emblem: b.emblem, tint: b.tint, day: b.day, names: b.names })
  const dirty =
    draft.emblem !== b.emblem ||
    draft.tint !== b.tint ||
    draft.day !== b.day ||
    JSON.stringify(draft.names) !== JSON.stringify(b.names)
  return (
    <>
      {q && (
        <section>
          <h3>{q[0]}</h3>
          <p>{q[1]}</p>
          <button
            disabled={s.res[q[3]] < 12}
            onClick={() => send('magic/dilemma', { id: b.issue, choice: 0 })}
          >
            {q[2]} · 12 {q[3]}
            <small>−18 tension · +12 conviction</small>
          </button>
          <button onClick={() => send('magic/dilemma', { id: b.issue, choice: 1 })}>
            {q[4]} · gain 24 {q[5]}
            <small>+24 tension · −6 conviction</small>
          </button>
        </section>
      )}
      <section>
        <div className="row">
          <h3>Tradition</h3>
          <span className={b.tension >= 50 ? 'bad' : 'tag'}>{b.tension} tension</span>
        </div>
        <progress value={b.tension} max={100} />
        <small>
          Conviction weakens at 50 tension. A schism starts at 75. Tension normally falls by 1 per minute.
          High instability adds 3 instead.
        </small>
        <strong>
          {holidays[b.day][0]} · {seconds(b.holyAt - s.sec)}
        </strong>
        <small>
          {holidays[b.day][1]} every 9 minutes. Changing holy days can delay the next celebration.
        </small>
        <Identity d={draft} set={edit} ids={m.patrons.map((p) => p.god)} />
        {dirty && <button onClick={() => send('magic/identity', draft)}>Save tradition</button>}
      </section>
    </>
  )
}
function Creed(props: PanelProps) {
  const { s, send } = props
  const m = mem(s)
  const [ten, setTen] = useState(m.tenets)
  const vacant = tenets.findIndex((_, i) => !ten.some((t) => Math.floor(t / 4) === Math.floor(i / 4)))
  return (
    <>
      {m.split >= 0 && (
        <section>
          <h3>Schism · {godName(s, m.split)}</h3>
          <p>
            Hold a council. Restore favor to at least 20 with offerings, or accept a rival sect for a return
            to neutral favor and 15 instability.
          </p>
          <div className="grid">
            <button disabled={s.res.devotion < 10} onClick={() => send('magic/council', 'restore')}>
              Pay 10 devotion
            </button>
            <button onClick={() => send('magic/council', 'plural')}>Accept sect</button>
          </div>
        </section>
      )}
      <Tradition {...props} />
      <section>
        <h3>
          Doctrine · {m.tenets.length} of {s.age + 1}
        </h3>
        {m.tenets.map((t) => (
          <p key={t}>
            <strong>{tenets[t][0]}</strong> · {giftText({ [tenets[t][1]]: tenets[t][2] })}
          </p>
        ))}
        <small>Each age opens another tenet. Choose at most one per tradition.</small>
        <CreedChoices ids={ten} on={setTen} />
        {ten.length < s.age + 1 && <button onClick={() => setTen([...ten, vacant])}>+ Add tenet</button>}
        {ten.length > 2 && <button onClick={() => setTen(ten.slice(0, -1))}>Remove last</button>}
        <button
          className="primary mg-wide"
          disabled={m.reformAt > s.sec || s.res.devotion < 15 || ten.join() === m.tenets.join()}
          onClick={() => send('magic/reform', ten)}
        >
          {m.reformAt > s.sec ? 'Next council in ' + seconds(m.reformAt - s.sec) : 'Reform · 15 devotion'}
        </button>
        <small>Reform adds 6 instability and 12 tension. Wait 3 minutes between reforms.</small>
      </section>
      <section>
        <h3>Purification</h3>
        <p>Remove 20 instability. Recovery proceeds naturally at {exact(flows(s).recovery)} per minute.</p>
        <button
          disabled={!m.instability || !can(s, { water: 10, devotion: 5 })}
          onClick={() => send('magic/calm')}
        >
          Cleanse · 10 water · 5 devotion
        </button>
      </section>
    </>
  )
}
function Spells({ s, send }: PanelProps) {
  const m = mem(s)
  const learned = arts(s)
  const [w, set] = useState<Weave>({ ...freshWeave, god: learned[0] })
  const field = (k: keyof Weave) => (v: number) => set({ ...w, [k]: v })
  const info = weaveInfo(s, w)
  const id = bookID(w)
  const auto = m.auto.some((a) => bookID(a) === id)
  const saved = m.book.some((a) => bookID(a) === id)
  const fail = castError(s, w)
  const options = learned.map((god) => (
    <option value={god} key={god}>
      {gods[god][1]}
    </option>
  ))
  return (
    <>
      <section>
        <div className="row">
          <h3>
            <Wand2 size={17} /> Spellcraft
          </h3>
          <span className="tag">{m.casts} cast</span>
        </div>
        {m.book.length > 0 && (
          <Choice
            label="Load from grimoire"
            value={m.book.findIndex((a) => bookID(a) === id)}
            on={(i) => set({ ...m.book[i] })}
          >
            <option value={-1} disabled>
              New spell
            </option>
            {m.book.map((a, i) => (
              <option key={i} value={i}>
                {i + 1} · {weaveInfo(s, a).name} · {a.level}
              </option>
            ))}
          </Choice>
        )}
        <div className="grid">
          <Choice
            label="Domain"
            value={w.god}
            on={(v) => set({ ...w, god: v, echo: w.echo === v ? -1 : w.echo })}
          >
            {options}
          </Choice>
          <Choice label="Second domain" value={w.echo} on={field('echo')}>
            <option value={-1}>None</option>
            {options.filter((_, i) => learned[i] !== w.god)}
          </Choice>
          <Choice label="Form" value={w.form} on={field('form')}>
            {forms.map(([n, k], i) => (
              <option value={i} key={i}>
                {n} · {effects[k]}
              </option>
            ))}
          </Choice>
          <Choice label="Target" value={w.target} on={field('target')}>
            {targets.map(([n, k], i) => (
              <option value={i} key={i}>
                {n} · {effects[k]}
              </option>
            ))}
          </Choice>
          <Choice label="Magnitude" value={w.level} on={field('level')}>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n} disabled={n > s.age} value={n}>
                {n}
                {n > s.age ? ' · age ' + n : ''}
              </option>
            ))}
          </Choice>
          <Choice label="Duration" value={w.duration} on={field('duration')}>
            {[30, 60, 120, 300].map((n) => (
              <option key={n} value={n}>
                {seconds(n)}
              </option>
            ))}
          </Choice>
        </div>
        <Choice label="Modifier" value={w.modifier} on={field('modifier')}>
          {modifiers.map(([n, c, i, d, h, k], j) => (
            <option value={j} key={j}>
              {n} · {k ? effects[k] : 'power ×' + i} · cost ×{c}
            </option>
          ))}
        </Choice>
        <div className="mg-preview">
          <strong>{info.name}</strong>
          <p className="good">{giftText(info.gifts)}</p>
          <small>
            {seconds(info.seconds)} · +{info.strain} instability · {info.cost} mana
          </small>
        </div>
        <button className="primary mg-wide" disabled={!!fail} onClick={() => send('magic/cast', w)}>
          {fail ||
            (m.instability + info.strain >= 100 ? 'Cast and open a rift' : 'Cast · ' + info.cost + ' mana')}
        </button>
        <div className="grid">
          <button disabled={!saved && m.book.length >= 24} onClick={() => send('magic/inscribe', w)}>
            <BookOpen size={16} /> {saved ? 'Forget' : 'Save'}
          </button>
          <button
            disabled={!auto && m.auto.length >= s.age}
            aria-pressed={auto}
            className={auto ? 'active' : ''}
            onClick={() => send('magic/auto', w)}
          >
            {auto ? 'Stop auto' : 'Auto-cast'}
          </button>
        </div>
      </section>
      <section>
        <h3>
          Auto-cast · {m.auto.length} / {s.age}
        </h3>
        <p>
          Repeat in list order every 5 seconds once an effect expires. Automation keeps instability below 75
          and respects your reserve.
        </p>
        <Choice label="Mana reserve" value={m.reserve} on={(n) => send('magic/reserve', n)}>
          {[0, 10, 20, 40, 60, 100, 200, 500, 1000].map((n) => (
            <option key={n} value={n}>
              {n} mana
            </option>
          ))}
        </Choice>
        {m.auto.map((a) => (
          <div className="row" key={bookID(a)}>
            <div>
              <strong>{weaveInfo(s, a).name}</strong>
              <small>{castError(s, a, true) || 'Ready'}</small>
            </div>
            <button onClick={() => send('magic/auto', a)}>Stop</button>
          </div>
        ))}
      </section>
      <section>
        <h3>Active miracles</h3>
        {m.auras.map((a) => (
          <p key={a.source}>
            <strong>
              {a.name} · {seconds(a.until - s.sec)}
            </strong>
            <small>{giftText(a.gifts)}</small>
          </p>
        ))}
        <small>
          Only the strongest active miracle per effect applies. Different effects stack. A single spell can
          grant up to +200% per effect. At 100 instability a rift dispels all miracles and blocks casting for
          2 minutes.
        </small>
      </section>
    </>
  )
}
function Rituals({ s, send }: PanelProps) {
  const m = mem(s)
  const [id, select] = useState(m.rites?.id ?? m.patrons[0].god)
  const blank = [0, 0, 0, 0, 4, 0, 0, 0, 0]
  const [grid, place] = useState(blank)
  const [repeat, setRepeat] = useState(false)
  const r = mystery(s, id),
    error = riteError(s, id)
  const job = m.rites
  const symbols = ['·', '◆', '≋', '✦', '◎']
  const matches = grid.every((v, i) => v === r.grid[i])
  const rate = 1 + magicBonus(s, 'ritual')
  return (
    <>
      {job && (
        <section>
          <h3>{mystery(s, job.id).name}</h3>
          <progress max={mystery(s, job.id).time} value={job.run} />
          <p>
            {job.run < mystery(s, job.id).time
              ? seconds((mystery(s, job.id).time - job.run) / rate) + ' until complete'
              : until(s, 'rite' + job.id)
                ? 'Active · ' + seconds(until(s, 'rite' + job.id))
                : 'Waiting for offerings, reserve or stability.'}
          </p>
          <button onClick={() => send('magic/repeat')}>
            {job.repeat ? 'Stop repeating' : 'Repeat after expiry'}
          </button>
        </section>
      )}
      <section>
        <h3>Ritual geometry</h3>
        <Choice
          label="Choose a rite"
          value={id}
          on={(v) => {
            select(v)
            place(blank)
          }}
        >
          {[0, 1].map((tier) => (
            <optgroup key={tier} label={tier ? 'Greater · age IV' : 'Lesser · age I'}>
              {gods.map((_, i) => (
                <option value={i + tier * 12} key={i}>
                  {mystery(s, i + tier * 12).name} · {godName(s, i)}
                </option>
              ))}
            </optgroup>
          ))}
        </Choice>
        <div className="mg-preview">
          <strong>
            {r.name} · {godName(s, r.d)}
          </strong>
          <p className="good">{giftText(r.gifts)}</p>
          <small>
            {seconds(r.time / rate)} to invoke · {seconds(r.seconds)} active · +{r.strain} instability
          </small>
          <small>
            {r.patron
              ? 'Your patron grants extra power and earns 10 favor.'
              : 'Any faith can perform this mystery.'}
          </small>
        </div>
        <p>Tap a tile to cycle Earth, Wind, Star and empty. Match the small pattern around the focus.</p>
        <div className="mg-puzzle">
          <div className="mg-pattern" aria-label="Required pattern">
            {r.grid.map((v, i) => (
              <span key={i} aria-label={runes[v]}>
                {symbols[v]}
              </span>
            ))}
          </div>
          <div className="mg-board">
            {grid.map((v, i) => (
              <button
                key={i}
                disabled={i === 4}
                className={v === r.grid[i] ? 'mg-match' : ''}
                aria-label={'Tile ' + (i + 1) + ' · ' + runes[v] + ' · needs ' + runes[r.grid[i]]}
                onClick={() => place(grid.map((a, j) => (i === j ? (a + 1) % 4 : a)))}
              >
                {symbols[v]}
              </button>
            ))}
          </div>
        </div>
        <div className="row">
          <button onClick={() => place(blank)}>Clear</button>
          <button disabled={!s.tech.includes('Runic Writing')} onClick={() => place(r.grid)}>
            {s.tech.includes('Runic Writing') ? 'Trace pattern' : 'Needs Runic Writing'}
          </button>
        </div>
        <p className="cost">
          {priceText(r.gift)} · {r.essence} essence
        </p>
        <div className="row">
          <button aria-pressed={repeat} className={repeat ? 'active' : ''} onClick={() => setRepeat(!repeat)}>
            Repeat {repeat ? 'on' : 'off'}
          </button>
          <button
            className="primary"
            disabled={!!job || !!error || !matches}
            onClick={() => send('magic/ritual', { id, grid, repeat })}
          >
            {job ? 'Circle busy' : error || (!matches ? 'Match pattern' : 'Begin rite')}
          </button>
        </div>
      </section>
    </>
  )
}
function Ley({ s, send, focus }: PanelProps) {
  const m = mem(s),
    f = flows(s)
  return (
    <>
      <section>
        <h3>
          <Network size={17} /> Shrine network
        </h3>
        <p>
          Within {f.range} hexes of a city you own or a linked shrine, a level I conduit sends 2 mana and 0.25
          essence per minute. Isolated shrines send half.
        </p>
        <small>
          Distill trades mana for 1.5 extra essence. {m.name && 'Hallow trades it for 1.5 devotion. '}
          Reservoir stores mana outside the casting pool. All rates scale with shrine level.
        </small>
        <progress value={m.charge} max={f.capacity || 1} />
        <div className="row">
          <span>
            Stored {value(m.charge)} / {f.capacity}
          </span>
          <small>+{exact(f.stored)} / min</small>
        </div>
        <button disabled={m.charge === 0} onClick={() => send('magic/release')}>
          Release mana
        </button>
        <button disabled={s.res.mana < 8} onClick={() => send('magic/distill')}>
          8 mana → 3 essence
        </button>
        <p>
          Capacity falls when shrines lose range or change mode. Release stored mana first to prevent
          overflow.
        </p>
      </section>
      {!f.nodes.length && <p>Build a shrine on the map to channel mana and send pilgrims.</p>}
      {f.nodes.map((n) => (
        <section key={coord(n)}>
          <div className="row">
            <h3>Shrine · level {n.level}</h3>
            <button onClick={() => focus(n)}>
              <MapPin size={16} /> {coord(n)}
            </button>
          </div>
          <Choice
            label={f.reached.has(n) ? 'Linked · full flow' : 'Isolated · half flow'}
            value={flowMode(s, n)}
            on={(mode) => send('magic/mode', { x: n.x, y: n.y, mode })}
          >
            {flowModes.map(
              (v, i) =>
                (i !== 3 || m.name) && (
                  <option key={v} value={i}>
                    {v}
                  </option>
                ),
            )}
          </Choice>
        </section>
      ))}
    </>
  )
}
function RouteAtlas({ s }: { s: Game }) {
  const m = mem(s)
  const x = (c: Tile) => 10 * (c.x + 0.5 + 0.5 * (c.y & 1)),
    y = (c: Tile) => 8.5 * (c.y + 0.5)
  return (
    <svg
      className="mg-atlas"
      viewBox="0 0 490 280.5"
      role="img"
      aria-label="Pilgrimage atlas. Congregations are gold, other cities are blue."
    >
      <image href="./globe.webp" width="490" height="280.5" preserveAspectRatio="none" opacity={0.58} />
      {m.missions.map((p) => {
        if (!m.flocks.length) return null
        const start = m.flocks.reduce((a, b) => (distance(a, p) < distance(b, p) ? a : b))
        return (
          <g key={coord(p)}>
            <line
              x1={x(start)}
              y1={y(start)}
              x2={x(p)}
              y2={y(p)}
              stroke={p.stopped ? '#d5d5d5' : '#f5d480'}
              strokeWidth="2"
              strokeDasharray="6 4"
            />
            <circle
              cx={x(start) + (x(p) - x(start)) * p.progress}
              cy={y(start) + (y(p) - y(start)) * p.progress}
              r="4"
              fill="#fff"
            />
          </g>
        )
      })}
      {s.cities.map((c) =>
        sameFaith(s, c) ? (
          <path
            key={coord(c)}
            d={'M' + x(c) + ' ' + (y(c) - 8) + 'l6 8-6 8-6-8z'}
            stroke="#452806"
            strokeWidth="2"
            fill="#ffd279"
          >
            <title>{c.name}</title>
          </path>
        ) : (
          <circle key={coord(c)} cx={x(c)} cy={y(c)} r="5" stroke="#1c2d46" strokeWidth="2" fill="#b0d7ff">
            <title>{c.name}</title>
          </circle>
        ),
      )}
    </svg>
  )
}
function Quests({ s, send }: PanelProps) {
  const m = mem(s)
  const total = m.quests.reduce((a, b) => a + b, 0)
  return (
    <>
      <section>
        <h3>Divine quests · {total} / 60</h3>
        <progress max={60} value={total} />
        <p>
          Every deity offers five quests. Complete them in order. Patrons gain 10 favor in addition to the
          listed rewards.
        </p>
      </section>
      {gods.map(([name, domain], i) => {
        const q = commission(s, i)
        return (
          <section key={name}>
            <div className="row">
              <Sigil i={i} />
              <div className="grow">
                <h3>
                  {godName(s, i)} · {domain}
                </h3>
                <small>{q ? q.name : 'All five quests complete'}</small>
              </div>
              <span className="tag">{m.quests[i]} / 5</span>
            </div>
            {q && (
              <>
                <p>
                  {q.label}
                  {q.goal > 1 ? ' · ' + value(q.current) + ' / ' + q.goal : ''}
                </p>
                {q.goal > 1 && <progress max={q.goal} value={q.current} />}
                <div className="row">
                  <b className="good">+{priceText(q.reward)}</b>
                  <button disabled={!q.ready} onClick={() => send('magic/quest', { god: i, stage: q.stage })}>
                    {q.age > s.age
                      ? 'Opens in age ' + q.age
                      : priceText(q.cost)
                        ? 'Give ' + priceText(q.cost)
                        : 'Claim'}
                  </button>
                </div>
              </>
            )}
          </section>
        )
      })}
    </>
  )
}
function Pilgrims({ s, send, focus }: PanelProps) {
  const m = mem(s)
  const running = activeMissions(s),
    limit = missionLimit(s)
  const adherents = s.cities.reduce((total, c) => total + district(s, c).faithful, 0)
  return (
    <>
      <section>
        <h3>Congregations · {m.congregations} / 12</h3>
        <progress value={m.congregations} max={12} />
        <div className="row">
          <strong>{adherents} affiliated residents</strong>
          <small>{society(s).tension} tension</small>
        </div>
        <RouteAtlas s={s} />
        <small>◆ Congregation · ● New city · Dashes show a pilgrimage.</small>
        <p>
          After travel, pilgrims build a congregation by winning over half the city. Each congregation adds 3
          tension and up to 0.65 devotion per minute. Reach 12 and stay below 75 instability for Apotheosis.
        </p>
        <small>
          At high conviction, 4% of the population joins each minute. Below 50 conviction, 2% returns to local
          beliefs. A schism draws followers into a splinter sect.
        </small>
        <small>
          Each shrine supports one route, up to {s.age + 1} this age. Each supplied seat adds 5% speed. High
          instability halves speed.
        </small>
        <div className="row">
          <strong>
            {running.length} / {limit} routes
          </strong>
          <span className="tag">Escort +{pct(protection(s))}</span>
        </div>
      </section>
      {!limit && <small>Build a shrine on the world map to open a route.</small>}
      {s.cities
        .slice()
        .sort(
          (a, b) =>
            Number(sameFaith(s, a)) - Number(sameFaith(s, b)) ||
            pilgrimage(s, a).seconds - pilgrimage(s, b).seconds,
        )
        .map((c) => {
          const mission = m.missions.find((p) => same(p, c))
          const known = sameFaith(s, c),
            census = district(s, c)
          const route = pilgrimage(s, c)
          const eta = seconds(((1 - (mission?.progress || 0)) * route.seconds) / route.speed)
          const ready = !mission?.stopped && mission
          return (
            <section key={coord(c)}>
              <div className="row">
                <h3>{c.name}</h3>
                <button onClick={() => focus(c)}>
                  <MapPin size={16} /> {coord(c)}
                </button>
              </div>
              {(known || census.share > 0) && (
                <>
                  <progress value={census.share} max={100} />
                  <small>
                    {census.faithful - census.sect} adherents · {census.locals} local beliefs
                    {census.sect ? ' · ' + census.sect + ' in sect' : ''} · {Math.floor(census.conviction)}{' '}
                    conviction
                  </small>
                </>
              )}
              {known ? (
                <span className="good">
                  <Check size={15} /> Congregation
                </span>
              ) : (
                <>
                  <small>
                    {c.owner === 6 ? 'Independent' : c.owner ? 'Rival' : 'Home'} ·{' '}
                    {mission
                      ? ready && running.indexOf(mission) >= limit
                        ? 'Needs a shrine'
                        : mission.progress > 0.6
                          ? 'Teaching'
                          : 'Travel'
                      : 'Journey'}{' '}
                    · {eta}
                  </small>
                  {mission && <progress value={mission.progress} max={1} />}
                  <button
                    className="mg-wide"
                    disabled={!ready && (running.length >= limit || (!mission && !can(s, route.cost)))}
                    onClick={() => send('magic/pilgrim', { x: c.x, y: c.y })}
                  >
                    {mission ? (ready ? 'Pause route' : 'Resume route') : 'Send · ' + priceText(route.cost)}
                  </button>
                </>
              )}
            </section>
          )
        })}
    </>
  )
}
const pageComponents = [Pantheon, Spells, Pilgrims, Rituals, Ley, Creed, Quests]
export function Magic(props: PanelProps) {
  const { s, tab } = props
  const m = mem(s)
  const [page, choose] = useState(
    Math.max(
      0,
      pages.findIndex((t) => t.toLowerCase() === tab?.toLowerCase()),
    ),
  )
  const Content = pageComponents[page]
  const [study, setStudy] = useState(false)
  if (!m.name && !m.arcane?.length)
    return (
      <div className="mg">
        <div className="grid">
          <button aria-pressed={!study} onClick={() => setStudy(false)}>
            Living faith
          </button>
          <button aria-pressed={study} onClick={() => setStudy(true)}>
            Arcane academy
          </button>
        </div>
        {study ? <Academy {...props} /> : <Found {...props} />}
      </div>
    )
  const b = society(s)
  const lite = [Academy, Spells, Found, Ley]
  const secular = Math.min(3, page === 4 ? 3 : page)
  const Light = lite[secular]
  const f = flows(s)
  return (
    <div className="mg">
      <div className="row">
        <Sigil i={b.emblem} tint={b.tint} />
        <h3 className="grow">{m.name || 'Arcane academy'}</h3>
        <span className={m.instability >= 75 ? 'bad' : 'tag'}>{value(m.instability)} instability</span>
      </div>
      <div className="mg-meter">
        <span>
          <Sparkles size={14} /> Mana<b>{value(s.res.mana)}</b>
          <small>+{exact(f.mana)}/m</small>
        </span>
        <span>
          <Orbit size={14} /> Devotion<b>{value(s.res.devotion)}</b>
          <small>+{exact(f.devotion)}/m</small>
        </span>
        <span>
          <Gem size={14} /> Essence<b>{value(m.essence)}</b>
          <small>+{exact(f.essence)}/m</small>
        </span>
      </div>
      {m.rupture > s.sec && (
        <p className="bad">Rift · {seconds(m.rupture - s.sec)} remaining · Flow at 25%</p>
      )}
      {m.name && b.issue >= 0 && page !== 5 && (
        <button className="mg-wide" onClick={() => choose(5)}>
          Council · {dilemmas[b.issue][0]}
        </button>
      )}
      {m.name && (m.split >= 0 || m.instability >= 75) && (
        <button className="mg-wide bad" onClick={() => choose(5)}>
          {m.split >= 0 ? 'Schism · Call a council' : 'High instability · Purify'}
        </button>
      )}
      {!m.name ? (
        <>
          <div className="tabs mg-tabs">
            {['Schools', 'Spells', 'Faith', 'Ley lines'].map((t, i) => (
              <button key={t} aria-pressed={secular === i} onClick={() => choose(i)}>
                {t}
              </button>
            ))}
          </div>
          <Light {...props} />
        </>
      ) : (
        <>
          <div className="tabs mg-tabs">
            {pages.map((t, i) => (
              <button
                key={t}
                className={page === i ? 'active' : ''}
                aria-pressed={page === i}
                onClick={() => choose(i)}
              >
                {t}
              </button>
            ))}
          </div>
          <Content {...props} />
        </>
      )}
    </div>
  )
}
