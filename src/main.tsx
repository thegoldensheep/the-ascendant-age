import { advisor } from './advisor'
import { Routes } from './Routes'
import { createRoot } from 'react-dom/client'
import { useEffect, useRef, useState, useCallback } from 'react'
import {
  Settings,
  Bell,
  Pause,
  Play,
  Plus,
  Minus,
  Sun,
  Layers,
  LocateFixed,
  ChevronRight,
  ChevronLeft,
  Globe,
  X,
  Menu as MenuIcon,
  Check,
  ChevronsRight,
  CloudMoon,
  Clock3,
} from 'lucide-react'
import '@fontsource/cinzel/latin-600.css'
import '@fontsource/cinzel/latin-700.css'
import '@fontsource/inter/latin-400.css'
import '@fontsource/inter/latin-500.css'
import '@fontsource/inter/latin-600.css'
import '@fontsource/eb-garamond/latin-600.css'
import { chime } from './audio'
import { type Game, type Tile, type Send, type PanelProps, own } from './shared'
import { ages, roman, time, plots, goods, labels, affordable, placeIssue } from './atlas'
import { zoom, homeZoom, limit, homeView, minZoom, screen } from './view'
import { point, origin } from './geo'
import { flows } from './magic'
import { heritageOutput } from './heritage'
import { civicOutput } from './civic'
import { resume, autosave } from './persistence'
import { Atlas, Art, MiniMap, Sprite } from './Map'
import { Price, Trend, Build, Inspect, Menu, Guide, SavePanel, Log } from './Panels'
import { Industry } from './Industry'
import { Magic } from './Magic'
import { Army } from './Army'
import { Progress } from './Progress'
import { Civic } from './Civic'
import { Heritage } from './Heritage'
import './style.css'

const nav = [
  ['civic', 'Empire', 8],
  ['build', 'Build', 9],
  ['industry', 'Industry', 10],
  ['magic', 'Arcana', 11],
  ['army', 'Command', 12],
  ['progress', 'Research', 13],
] as const
const titles: Record<string, string> = {
  routes: 'Outposts',
  civic: 'Empire',
  build: 'Construction',
  industry: 'Industry',
  magic: 'Arcana',
  army: 'Command',
  progress: 'Discovery',
  heritage: 'Civilization',
  more: 'Realm menu',
  log: 'Chronicle',
  help: 'Field guide',
  inspect: 'Region',
  settings: 'Settings',
  save: 'Chronicles',
  layers: 'Map layers',
  age: 'The Great Turning',
  resources: 'Treasury',
}
type Sheet = { key: string; tab: string }
function format(n: number) {
  return n >= 10000 ? (n / 1000).toFixed(1) + 'k' : Math.floor(n + 1e-8).toLocaleString('en-US')
}
const worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
const send: Send = (type, payload) => worker.postMessage({ type, payload })
function usePref(key: string, init: boolean) {
  const [v, set] = useState(() =>
    localStorage.getItem(key) === null ? init : localStorage.getItem(key) === 'on',
  )
  return [
    v,
    (x: boolean) => {
      localStorage.setItem(key, x ? 'on' : 'off')
      set(x)
    },
  ] as const
}
function App() {
  const [game, state] = useState<Game | null>(null)
  const [speed, setSpeed] = useState(1),
    before = useRef(1)
  const [v, setV] = useState(homeView)
  const [selected, select] = useState<Tile | null>(null),
    [building, place] = useState('')
  const [history, panels] = useState<Sheet[]>([])
  const panel = history.at(-1),
    k = panel?.key || ''
  const [layer, setLayer] = useState('Standard')
  const [message, notify] = useState(''),
    timeout = useRef(0),
    lastSave = useRef(0),
    checkpoint = useRef<Game | null>(null)
  const [failure, error] = useState('')
  const [seen, markRead] = useState<string>('')
  const [grid, toggleGrid] = usePref('grid', true),
    [motion, toggleMotion] = usePref('motion', !matchMedia('(prefers-reduced-motion:reduce)').matches)
  const [music, sound] = usePref('music', false),
    [tips, setTips] = usePref('guide', true)
  const [left, toggleLeft] = usePref('left', false)
  const toast = useCallback((text: string) => {
    notify(text)
    clearTimeout(timeout.current)
    timeout.current = window.setTimeout(() => notify(''), 2750)
  }, [])
  const focus = (p: Tile) => {
    setV((v) => limit({ ...v, ...point(p), z: Math.max(homeZoom(v), v.z) }))
    panels([])
    place('')
    select(p)
  }
  const close = () => {
    panels([])
    select(null)
    place('')
  }
  const back = () => {
    if (history.length > 1) panels(history.slice(0, -1))
    else close()
  }
  function open(key: string, tab = '') {
    if (music) chime(1)
    if (key === 'log') markRead(game?.log[0] || '')
    if (key === 'save' && speed) send('speed', 0)
    if (key !== 'build') place('')
    panels((a) => [...a.slice(-8), { key, tab }])
  }
  const toggle = () => send('speed', speed === 0 ? before.current : 0)
  useEffect(() => {
    function resize() {
      setV((p) =>
        limit({
          ...p,
          w: window.innerWidth,
          h: window.innerHeight,
          z: Math.abs(p.z - homeZoom(p)) < 0.01 ? homeView().z : p.z,
        }),
      )
    }
    function visibility() {
      send('hidden', document.hidden)
    }
    function pagehide() {
      if (checkpoint.current) save(checkpoint.current)
    }
    const save = (s: Game) => {
      lastSave.current = s.sec
      autosave(s).catch(() => toast('Autosave unavailable · export a save from the menu'))
    }
    worker.onmessage = ({ data }) => {
      const s: Game = data.s
      checkpoint.current = s
      state(s)
      setSpeed(data.speed)
      if (data.speed > 0) before.current = data.speed
      if (data.message) toast(data.message)
      if (data.reason === 'load' || data.reason === 'new') {
        close()
        setLayer('Standard')
        setV(homeView())
        lastSave.current = s.sec
        if (data.reason === 'load') toast('World restored · paused')
      }
      if (data.reason === 'won') {
        panels([{ key: 'progress', tab: 'victory' }])
        place('')
      }
      if (
        s.sec - lastSave.current >= 60 ||
        data.reason === 'won' ||
        data.reason === 'hidden' ||
        data.reason === 'save' ||
        data.reason === 'load' ||
        data.reason === 'new'
      )
        save(s)
    }
    worker.onerror = (e) => error(e.message || 'Unable to load the simulation')
    resume()
      .then((g) => send(g ? 'load' : 'new', g))
      .catch(() => send('new'))
    window.addEventListener('pagehide', pagehide)
    window.addEventListener('resize', resize)
    document.addEventListener('visibilitychange', visibility)
    return () => {
      window.removeEventListener('pagehide', pagehide)
      window.removeEventListener('resize', resize)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [])
  useEffect(() => {
    function keydown(e: KeyboardEvent) {
      if ((e.target as HTMLElement).closest('input,textarea,select,[contenteditable]')) return
      if (e.key === 'Escape') back()
      if (e.key === ' ' && !(e.target as HTMLElement).closest('button')) {
        e.preventDefault()
        toggle()
      }
      if (!k) {
        if (e.key === '+' || e.key === '=') setV(zoom(v, 1.24))
        if (e.key === '-') setV(zoom(v, 1 / 1.24))
        if (e.key === 'Home') focus(origin)
        if (e.key.startsWith('Arrow'))
          setV(
            limit({
              ...v,
              x: v.x + (e.key === 'ArrowLeft' ? -120 : e.key === 'ArrowRight' ? 120 : 0) / v.z,
              y: v.y + (e.key === 'ArrowUp' ? -110 : e.key === 'ArrowDown' ? 110 : 0) / v.z,
            }),
          )
      }
    }
    window.addEventListener('keydown', keydown)
    return () => window.removeEventListener('keydown', keydown)
  })
  useEffect(() => {
    if (!music || !speed) return
    let i = 0
    const handle = setInterval(() => {
      if (!document.hidden) {
        chime(i++, true)
        if (i % 4 === 1) chime(i + 2, true)
      }
    }, 1450)
    return () => clearInterval(handle)
  }, [music, !!speed])
  if (!game)
    return (
      <div className="loading">
        <Art id={14} size={95} />
        <h1>The Ascendant Age</h1>
        {failure || 'Charting Aevora…'}
      </div>
    )
  const s = game
  const pick = (p: Tile) => {
    if (music) chime(2)
    select(p)
    if (building) {
      const issue = placeIssue(s, p, building)
      if (issue) toast(issue)
      const q = screen(v, p)
      if (q.y > v.h - 195 || q.y < 125) setV(limit({ ...v, ...point(p) }))
    } else open('inspect')
  }
  const choose = (kind: string) => {
    panels([])
    place(kind)
    if (selected && placeIssue(s, selected, kind)) select(null)
    if (
      v.z < 0.58 ||
      !own(s).some(
        (t) => Math.abs(point(t).x - v.x) < v.w / 2 / v.z && Math.abs(point(t).y - v.y) < v.h / 2 / v.z,
      )
    )
      setV(homeView())
  }
  const p: PanelProps = { s, send, tab: panel?.tab || '', selected, open, focus }
  const tide = (s.sky ? 540 : 360) - (s.sec % 540)
  const f = flows(s),
    base = civicOutput(s),
    charter = heritageOutput(s)
  const rate = (id: string) =>
    (base[id] || 0) +
    (charter[id] || 0) +
    ((id === 'mana' || id === 'devotion') && !s.magic.name ? 0 : s.progress.yields[id] || 0) +
    (id === 'mana' ? f.mana : id === 'devotion' ? f.devotion : 0)
  const renderPanel = () => {
    switch (k) {
      case 'routes':
        return <Routes {...p} />
      case 'industry':
        return <Industry {...p} />
      case 'magic':
        return <Magic {...p} />
      case 'civic':
        return <Civic {...p} />
      case 'progress':
        return <Progress {...p} />
      case 'army':
        return <Army {...p} />
      case 'heritage':
        return <Heritage {...p} />
      case 'inspect':
        return selected && <Inspect {...p} close={close} choose={choose} />
      case 'build':
        return <Build s={s} open={open} choose={choose} />
      case 'more':
        return <Menu {...p} />
      case 'log':
        return <Log {...p} />
      case 'save':
        return <SavePanel s={s} send={send} open={open} toast={toast} />
      case 'help':
        return <Guide {...p} />
      case 'age':
        return (
          <div className="stack">
            <h3>
              {s.sky ? 'Skytide' : 'Groundtide'} · {time(tide)} remaining
            </h3>
            <p>
              Six quiet minutes give way to three minutes of Skytide with 30% more mana. Every second Skytide
              ends in a Great Turning.
            </p>
            {ages.map((a, i) => (
              <button
                key={a}
                className={'row ' + (s.age === i + 1 ? 'active' : '')}
                onClick={() => open('progress', 'research')}
              >
                {roman[i]} · {a}{' '}
                <span>
                  {i * 18} min {s.age === i + 1 ? '· Now' : ''}
                </span>
              </button>
            ))}
            <button className="primary" onClick={() => open('progress', 'victory')}>
              View victory paths
            </button>
          </div>
        )
      case 'settings':
        return (
          <div className="stack">
            <h3>The Ascendant Age</h3>
            <div className="grid">
              <button onClick={() => open('save')} className="primary">
                Save & load
              </button>
              <button onClick={() => open('help')}>How to play</button>
            </div>
            <section className="stack">
              <h3>Game speed</h3>
              <div className="row">
                {[0, 0.5, 1, 2, 4].map((n) => (
                  <button className={speed === n ? 'active' : ''} key={n} onClick={() => send('speed', n)}>
                    {n ? n + '×' : <Pause size={16} aria-label="Pause" />}
                  </button>
                ))}
              </div>
              <small>Orders work while paused. The world stops when this tab is hidden.</small>
            </section>
            {(
              [
                ['Music & sound', music, sound],
                ['Hex grid', grid, toggleGrid],
                ['Animations', motion, toggleMotion],
                ['Left-handed controls', left, toggleLeft],
                ['Guided objectives', tips, setTips],
              ] as const
            ).map(([label, value, fn]) => (
              <button
                key={label}
                className="row"
                onClick={() => {
                  fn(!value)
                  if (label === 'Music & sound' && !value) chime(0)
                }}
                role="switch"
                aria-checked={value}
              >
                {label}
                <span className={value ? 'good' : 'muted'}>{value ? 'On' : 'Off'}</span>
              </button>
            ))}
            <button onClick={() => open('more')}>Realm menu</button>
          </div>
        )
      case 'resources':
        return (
          <div className="stack">
            <small>
              Stock, 30-minute trends and passive income per minute, before manual orders, deliveries and
              other specialist costs.
            </small>
            {Object.keys(goods).map((id) => (
              <div className="row" key={id}>
                <Art id={goods[id]} size={32} />
                <div className="grow">{labels[id]}</div>
                <Trend s={s} id={id} />
                <b>{format(s.res[id])}</b>
                <span className={rate(id) < 0 ? 'bad' : 'good'}>
                  {rate(id) > 0 ? '+' : ''}
                  {+rate(id).toFixed(2)}/min
                </span>
              </div>
            ))}
            <button onClick={() => open('civic', 'Ledger')}>City ledger</button>
          </div>
        )
      case 'layers':
        return (
          <div className="stack">
            {['Standard', 'Territory', 'Resources', 'Arcana', 'Command', 'Freight'].map((item) => (
              <button
                className={'row ' + (item === layer ? 'active' : '')}
                key={item}
                onClick={() => {
                  setLayer(item)
                  close()
                }}
              >
                {item}
                {item === layer && <Check size={16} />}
              </button>
            ))}
            <button className="row" onClick={() => toggleGrid(!grid)}>
              Hex grid <span>{grid ? 'On' : 'Off'}</span>
            </button>
            <button className="row" onClick={() => open('routes')}>
              Manage outposts
              <ChevronRight size={16} />
            </button>
            <small>
              Resources shows survey rewards. Command labels the strategic seats. Arcana links shrines to
              their nearest city.
            </small>
          </div>
        )
    }
  }
  const objective = advisor(s, tips)
  const resourceKeys = ['food', 'wood', 'stone', 'iron', 'gold', 'mana']
  const status = building && selected ? placeIssue(s, selected, building) : ''

  return (
    <main className={(motion ? '' : 'still ') + (left ? 'lefty ' : '') + (speed ? '' : 'paused')}>
      <Atlas {...{ s, v, setV, selected, building, pick, layer, grid }} />
      <div className="hud" inert={!!panel}>
        <div className="top">
          <button className="age framed" onClick={() => open('age')} aria-label="Age and tides">
            <Art id={14} size={68} />
            <div>
              <strong>
                Age {roman[s.age - 1]} <em>·</em> {ages[s.age - 1]}
              </strong>
              <span>
                {s.sky ? <CloudMoon size={15} /> : <Sun size={15} />}
                {s.sky ? 'Skytide' : 'Groundtide'} <b>{time(tide)}</b>
              </span>
            </div>
          </button>
          <button className="resources framed" onClick={() => open('resources')} aria-label="Resources">
            {resourceKeys.map((id) => (
              <span key={id} className="resource" title={labels[id]}>
                <Art id={goods[id]} size={34} />
                <span>
                  <strong>
                    {v.w < 690 && s.res[id] >= 1000 ? Math.floor(s.res[id] / 1000) + 'k' : format(s.res[id])}
                  </strong>
                  <small className={rate(id) < 0 ? 'bad' : 'good'}>
                    {rate(id) > 0 ? '+' : ''}
                    {Math.abs(rate(id)) > 99 ? Math.round(rate(id)) : +rate(id).toFixed(1)}
                    <span>/m</span>
                  </small>
                </span>
              </span>
            ))}
          </button>
          <div className="tools">
            <button className="orb" aria-label="Chronicle" onClick={() => open('log')}>
              <Bell />
              {s.log[0] !== seen && <i />}
            </button>
            <button className="orb" aria-label="Settings" onClick={() => open('settings')}>
              <Settings />
            </button>
            <button className="orb" aria-label="Realm menu" onClick={() => open('more')}>
              <MenuIcon />
            </button>
          </div>
        </div>
        {!building && objective && (
          <button className="objective framed" onClick={() => open(objective[2], objective[3])}>
            <Art id={7} size={35} />
            <span>
              <b>{objective[0]}</b>
              <small>{objective[1]}</small>
            </span>
            <ChevronRight size={17} />
          </button>
        )}
        {layer !== 'Standard' && (
          <button className="layerLabel framed" onClick={() => setLayer('Standard')}>
            {layer}
            <X size={14} />
          </button>
        )}
        <div className="maptools">
          <button className="orb" aria-label="Map layers" onClick={() => open('layers')}>
            <Layers />
          </button>
          <button
            className="orb"
            aria-label="World map"
            onClick={() => setV(v.z <= minZoom(v) + 0.02 ? homeView() : { ...v, x: 0, y: 0, z: minZoom(v) })}
          >
            <Globe />
          </button>
          <div className="zoom framed">
            <button aria-label="Zoom in" onClick={() => setV(zoom(v, 1.28))}>
              <Plus />
            </button>
            <button aria-label="Zoom out" onClick={() => setV(zoom(v, 1 / 1.28))}>
              <Minus />
            </button>
          </div>
          <button
            className="orb"
            aria-label="Return to capital"
            onClick={() => {
              setV(homeView())
              select(null)
            }}
          >
            <LocateFixed />
          </button>
        </div>
        {!building && <MiniMap v={v} setV={setV} s={s} />}
        {!building ? (
          <nav className="dock framed">
            {nav.map(([key, label, icon]) => (
              <button key={key} onClick={() => open(key)} className={k === key ? 'current' : ''}>
                <Art id={icon} size={50} />
                <span>{label}</span>
              </button>
            ))}
          </nav>
        ) : (
          <div className="placing framed">
            <button aria-label="Cancel construction" onClick={close}>
              <X />
            </button>
            <Sprite id={plots[building].icon} size={53} />
            <div className="grow">
              <strong>{plots[building].name}</strong>
              <small>{status || (!selected ? 'Select a highlighted hex' : 'Confirm placement')}</small>
              <Price s={s} cost={plots[building].cost} />
            </div>
            <button
              className="primary"
              disabled={!selected || !!status || !affordable(s, plots[building].cost)}
              onClick={() => {
                send('map/build', { ...selected, kind: building })
                close()
              }}
            >
              Build
            </button>
          </div>
        )}
        <div className="clock framed">
          <button
            className="clockText"
            aria-label="Victory and time"
            onClick={() => open('progress', 'victory')}
          >
            <Clock3 size={16} />
            {time(s.sec)}
          </button>
          <button className="pause" aria-label={speed ? 'Pause' : 'Resume'} onClick={toggle}>
            {speed ? <Pause fill="currentColor" /> : <Play fill="currentColor" />}
          </button>
          <button
            className="fast"
            aria-label="Change speed"
            onClick={() =>
              send('speed', speed === 4 ? 0.5 : speed === 0.5 ? 1 : speed ? speed * 2 : before.current)
            }
          >
            {speed || before.current}× <ChevronsRight size={18} />
          </button>
        </div>
      </div>
      {panel && (
        <div
          className="shade"
          onPointerDown={(e) => {
            if (e.target === e.currentTarget) close()
          }}
        >
          <div
            className={'sheet ' + (k === 'inspect' ? 'short' : '')}
            key={k + panel.tab}
            role="dialog"
            aria-modal="true"
            aria-label={titles[k]}
          >
            <header>
              {history.length > 1 ? (
                <button onClick={back} aria-label="Back">
                  <ChevronLeft />
                </button>
              ) : (
                <Art id={nav.find((n) => n[0] === k)?.[2] ?? (k === 'inspect' ? 15 : 14)} size={38} />
              )}
              <h2>{titles[k]}</h2>
              <button onClick={toggle} aria-label={speed ? 'Pause' : 'Resume'}>
                {speed ? <Pause size={17} /> : <Play size={17} />} {speed || before.current}×
              </button>
              <button onClick={close} aria-label="Close">
                <X />
              </button>
            </header>
            <div className="sheetBody">{renderPanel()}</div>
          </div>
        </div>
      )}
      {message && (
        <div className="toast framed" role="status">
          {message}
        </div>
      )}
    </main>
  )
}
createRoot(document.getElementById('root')!).render(<App />)
if (
  import.meta.env.PROD &&
  location.protocol !== 'file:' &&
  !document.documentElement.hasAttribute('data-standalone') &&
  'serviceWorker' in navigator
)
  navigator.serviceWorker.register('./sw.js').catch(() => {})
