import { alternate, methods, processFor, requirement } from './industryProcesses'
import {
  signals,
  outputs,
  options,
  comparisons,
  measure,
  match,
  triggered,
  validProgram,
  makeTest,
  actionsFor,
  type Test,
  type Program,
} from './industryRules'
import { outputDir } from './industry'
import { useLayoutEffect, useRef, useState } from 'react'
import {
  Anvil,
  ArrowUp,
  Box,
  ChevronsRight,
  Cog,
  Copy,
  Crosshair,
  Factory,
  Filter,
  Flame,
  GitFork,
  Hammer,
  Minus,
  PackageOpen,
  Pause,
  Pickaxe,
  Play,
  Plus,
  RotateCw,
  Route,
  ScrollText,
  ShoppingBasket,
  Sparkles,
  Sun,
  TrainFront,
  TrainTrack,
  Trash2,
  Undo2,
  Unplug,
  Vault,
  Waves,
  Wind,
  Zap,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import type { PanelProps, Game } from './shared'
import { count, own } from './shared'
import { recipes, byName, available, catalogueGroups, type Stock } from './industryCatalog'
import {
  at,
  width,
  xy,
  posLabel,
  neighbor,
  cityKey,
  devices,
  kinds,
  directions,
  blankConfig,
  canBuild,
  defaultPlans,
  power,
  speed,
  draw,
  buildCost,
  path,
  positionsFor,
  rotate,
} from './industry'
import type { IndustryState, Kind, Config, Plan, Floor, Cell, Part } from './industry'
import './industry.css'

const buyer = (name: string) => (name === 'wood' ? 'timber' : name)
const stockText = (v: Stock) =>
  Object.entries(v)
    .filter(([, n]) => n > 0)
    .map(([name, n]) => (Object.hasOwn(byName, name) ? name + ' ×' + n : n + ' ' + buyer(name)))
    .join(' · ')
const pages: Record<string, string> = {
  floor: 'Floor',
  recipes: 'Recipes',
  stock: 'Stock',
  plans: 'Plans',
  power: 'Power',
  rules: 'Rules',
  routes: 'Freight',
}
const icons: Record<Kind, LucideIcon> = {
  gather: Pickaxe,
  mill: Cog,
  belt: ChevronsRight,
  depot: Vault,
  wind: Wind,
  splitter: GitFork,
  tunnel: Route,
  filter: Filter,
  wheel: Waves,
  hopper: PackageOpen,
  steam: Flame,
  pipe: Unplug,
  freight: TrainTrack,
  terminal: TrainFront,
  electric: Sun,
  exchange: ShoppingBasket,
  stellar: Sparkles,
}
const itemKind = (kind: Kind) => ['gather', 'mill', 'hopper', 'filter'].includes(kind)
const lane = (k: Kind) => k === 'belt' || k === 'pipe'
const turns = (k: Kind) => !devices[k].watts && !['freight', 'exchange', 'depot'].includes(k)
const fromItem = (name: string) =>
  name
    .trim()
    .split(' ')
    .map((t, _, ar) => t.slice(0, ar.length === 1 ? 3 : 1))
    .join('')
    .toUpperCase()
const keys = (floor: Floor) => Object.keys(floor).map(Number)
const locked = (s: Game, tech: string) => !available(s.tech, tech)
const percent = (n: number) => Math.round(100 * n) + '%'
const choice = (s: Game, c: Config) => recipes.filter((r) => canBuild(s, { ...c, method: '', item: r.name }))
function Glyph({ cfg, size = 18 }: { cfg: Config; size?: number }) {
  const Icon = icons[cfg.kind]
  return (
    <Icon
      aria-hidden
      size={size}
      strokeWidth={1.85}
      style={lane(cfg.kind) ? { transform: 'rotate(' + (cfg.d - 1) * 90 + 'deg)' } : undefined}
    />
  )
}
function ItemSelect({ s, c, on }: { s: Game; c: Config; on: (item: string) => void }) {
  return (
    <select aria-label="Item" value={c.item} onChange={(e) => on(e.target.value)}>
      {choice(s, c).map((r) => (
        <option key={r.name} value={r.name}>
          {r.name}
          {r.raw ? '' : ' · ' + stockText(r.cost)}
        </option>
      ))}
    </select>
  )
}
function RecipeInfo({ c }: { c: Config }) {
  const r = processFor(c)
  return (
    <div className="ix-note">
      {stockText(r.cost) || 'Raw resource'} → {r.name} ×{r.batch} · {r.seconds}s · {r.draw} power
    </div>
  )
}
function ProcessSelect({ s, c, on }: { s: Game; c: Config; on: (method: string) => void }) {
  if (c.kind !== 'mill' || methods[c.item].length === 1) return null
  return (
    <select aria-label="Production method" value={c.method || ''} onChange={(e) => on(e.target.value)}>
      {methods[c.item].map((r) => {
        const needs = r.id && requirement(s.tech, r)
        return (
          <option key={r.id} value={r.id} disabled={!!needs}>
            {r.label} · {needs ? 'Needs ' + needs : r.batch + ' per ' + r.seconds + 's'}
          </option>
        )
      })}
    </select>
  )
}
function Limits({ s, c, on }: { s: Game; c: Cell; on: (next: Partial<Config>) => void }) {
  const [item, setItem] = useState(c.watch),
    [limit, setLimit] = useState(c.limit)
  if (!s.tech.includes('Programmable Control')) return null
  return (
    <details>
      <summary>Stock control{c.watch ? ' · ' + c.watch + ' ≥ ' + c.limit : ''}</summary>
      <p>Pause when this many units are in the warehouse.</p>
      <select aria-label="Watch stock" value={item} onChange={(e) => setItem(e.target.value)}>
        <option value="">No rule</option>
        {recipes
          .filter((r) => !locked(s, r.tech))
          .map((r) => (
            <option key={r.name}>{r.name}</option>
          ))}
      </select>
      <div className="row">
        <input
          aria-label="Threshold"
          type="number"
          inputMode="numeric"
          min={1}
          max={9999}
          value={limit || ''}
          onChange={(e) => setLimit(+e.target.value)}
        />
        <button onClick={() => on({ watch: item, limit })} disabled={!!item && (!limit || limit > 9999)}>
          Apply
        </button>
      </div>
    </details>
  )
}

type Pick =
  | { mode: 'place'; plan: Plan }
  | { mode: 'line'; kind: 'belt' | 'pipe' }
  | { mode: 'copy' }
  | { mode: 'inspect' }
const inspect: Pick = { mode: 'inspect' }
function pressCell(pos: number, cell: Cell, size: number, isActive: boolean) {
  const [x, y] = xy(pos),
    k = cell.kind
  const blocked =
    cell.status.startsWith('Blocked') || cell.status === 'No receiver' || cell.status === 'Output full'
  const work = cell.work && cell.item ? cell.work / processFor(cell).seconds : 0
  const cls =
    'ix-cell ' +
    (lane(k)
      ? 'ix-belt'
      : devices[k].watts
        ? 'ix-gen'
        : k === 'gather'
          ? 'ix-raw'
          : k === 'mill'
            ? 'ix-mill'
            : 'ix-hub')
  const cargo = cell.cargo[0]
  return (
    <div
      key={pos}
      role="img"
      aria-label={devices[k].name + ' ' + cell.item + ' ' + posLabel(pos) + ' ' + cell.status}
      title={cell.item || devices[k].name}
      className={
        cls +
        (blocked ? ' ix-blocked' : '') +
        (cell.paused ? ' ix-off' : '') +
        (isActive ? ' ix-active' : '') +
        (work ? ' ix-working' : '')
      }
      style={{ left: x * size + 1, top: y * size + 1, width: size - 2, height: size - 2 }}
    >
      <Glyph cfg={cell.program ? { ...cell, d: outputDir(cell) } : cell} size={size * 0.43} />
      {cell.program && <i className={'ix-signal' + (cell.signal ? ' live' : '')} />}
      {!!work && <i className="ix-progress" style={{ width: percent(work) }} />}
      {turns(k) && !lane(k) && (
        <i className="ix-out" style={{ transform: 'rotate(' + outputDir(cell) * 90 + 'deg)' }}>
          <ArrowUp size={size * 0.27} strokeWidth={3.5} />
        </i>
      )}
      {(cell.item || k === 'freight' || k === 'terminal') && (
        <b style={{ fontSize: Math.round(size * 0.2) }}>
          {cell.item ? fromItem(cell.item) : 'L' + cell.line}
        </b>
      )}
      {cargo && <i className="ix-packet" title={cargo} />}
      {cell.paused && (
        <i className="ix-hold">
          <Pause size={12} />
        </i>
      )}
    </div>
  )
}
function productInfo(c: Cell) {
  const r = byName[c.item]
  return r ? (
    <>
      <RecipeInfo c={c} />
      <div className="ix-note">
        Received {stockText(c.stores) || '—'} · Made {c.made}
      </div>
    </>
  ) : null
}
function StockRow({ s, send, name }: { s: Game; send: PanelProps['send']; name: string }) {
  const i: IndustryState = s.industry
  const active = Object.hasOwn(i.auto, name)
  const [keep, setKeep] = useState(i.auto[name] || 0)
  const r = byName[name],
    n = i.stock[name] || 0
  return (
    <section>
      <div className="row">
        <strong>
          {name} ×{n}
        </strong>
        <small>
          {r.lot} → {r.value} {buyer(r.buyer)}
        </small>
      </div>
      <div className="row">
        <button disabled={n < r.lot} onClick={() => send('industry/sell', { key: name })}>
          Trade {r.lot}
        </button>
        <button disabled={n < r.lot} onClick={() => send('industry/sell', { key: name, all: true })}>
          All · +{Math.floor(n / r.lot) * r.value}
        </button>
      </div>
      {s.tech.includes('Robotics') && (
        <details>
          <summary>{active ? 'Auto · keep ' + i.auto[name] : 'Automatic exchange'}</summary>
          <div className="row">
            <label>Keep</label>
            <input
              type="number"
              inputMode="numeric"
              min={0}
              max={9999}
              value={keep}
              aria-label={'Keep ' + name}
              onChange={(e) => setKeep(+e.target.value)}
            />
            <button
              disabled={keep < 0 || keep > 9999}
              onClick={() => send('industry/auto', { key: name, limit: keep })}
            >
              Set
            </button>
            {active && <button onClick={() => send('industry/auto', { key: name, limit: -1 })}>Off</button>}
          </div>
        </details>
      )}
    </section>
  )
}
export function Industry({ s, send, tab, selected, open }: PanelProps) {
  const i: IndustryState = s.industry
  const cities = own(s)
  const [page, setPage] = useState(Object.hasOwn(pages, tab) ? tab : 'floor')
  const [city, setCity] = useState(
    cityKey(
      cities.find((c) => selected && cityKey(selected) === cityKey(c)) || cities[0] || { x: 24, y: 16 },
    ),
  )
  const current = cities.some((c) => cityKey(c) === city) ? city : cities[0] ? cityKey(cities[0]) : city
  const f = i.city[current] || {},
    grid = power(s, f)
  const [size, setSize] = useState(48)
  const [center, setCenter] = useState({ pos: at(15, 15) })
  const [sel, setSel] = useState(at(15, 15))
  const [start, setStart] = useState(-1)
  const [end, setEnd] = useState(-1)
  const [pick, setPick] = useState<Pick>(inspect)
  const [dir, setDir] = useState(1)
  const [turn, setTurn] = useState(0)
  const [label, setLabel] = useState('')
  const [search, setSearch] = useState('')
  const [filter, setFilter] = useState('Known')
  const [showCount, setShowCount] = useState(18)
  const [picker, setPicker] = useState(false)
  const [inspectItem, setInspectItem] = useState('')
  const view = useRef<HTMLDivElement>(null),
    root = useRef<HTMLDivElement>(null)
  const board = page === 'floor' && !picker
  const cmd = (action: string, payload: object = {}) =>
    send('industry/' + action, { city: current, pos: sel, ...payload })
  function mode(next: Pick) {
    setPick(next)
    setStart(-1)
    setEnd(-1)
    setTurn(0)
    setPicker(false)
  }
  function go(p: string) {
    setPage(p)
    setPicker(false)
    const panel = root.current?.closest('.sheetBody')
    if (panel) panel.scrollTop = 0
  }
  function jump(pos: number) {
    setCenter({ pos })
    setSel(pos)
    mode(inspect)
    go('floor')
  }
  function place(plan: Plan) {
    mode({ mode: 'place', plan })
    go('floor')
  }
  function choose(k: Kind, item?: string, method?: string) {
    if (k === 'belt' || k === 'pipe') {
      mode({ mode: 'line', kind: k })
      go('floor')
      return
    }
    const cfg = blankConfig(
      k,
      item || (k === 'gather' || k === 'filter' || k === 'hopper' ? 'Logs' : k === 'mill' ? 'Planks' : ''),
      dir,
    )
    if (method) cfg.method = method
    place({ name: devices[k].name, parts: [{ x: 0, y: 0, config: cfg }] })
  }
  function tap(pos: number) {
    if (pos < 0) return
    setSel(pos)
    if (pick.mode === 'inspect') return
    if (pick.mode === 'place') setStart(pos)
    else if (start === -1 || end !== -1) {
      setStart(pos)
      setEnd(-1)
    } else setEnd(pos)
  }
  useLayoutEffect(() => {
    const v = view.current
    if (!v) return
    const [x, y] = xy(center.pos)
    v.scrollLeft = (x + 0.5) * size - v.clientWidth / 2
    v.scrollTop = (y + 0.5) * size - v.clientHeight / 2
  }, [center, board, size, current])
  useLayoutEffect(() => {
    const el = root.current?.querySelector('.tabs .active') as HTMLButtonElement | null
    if (el?.parentElement) {
      const bar = el.parentElement
      if (el.offsetLeft < bar.scrollLeft) bar.scrollLeft = el.offsetLeft
      else if (el.offsetLeft + el.offsetWidth > bar.scrollLeft + bar.clientWidth)
        bar.scrollLeft = el.offsetLeft + el.offsetWidth - bar.clientWidth
    }
  }, [page])
  const c = f[sel]
  const target = c ? sel : keys(f)[0]
  const parts: Part[] =
    pick.mode === 'place'
      ? rotate(pick.plan.parts, turn)
      : pick.mode === 'line'
        ? path(start, end, pick.kind, dir)
        : []
  const positions = start < 0 ? [] : positionsFor(start, parts)
  const valid = positions.length > 0 && positions.every((p) => p >= 0 && !f[p])
  const needed = buildCost(parts)
  const short = Object.keys(needed).filter((k) => needed[k] > (s.res[k] || 0))
  const one = pick.mode === 'place' && pick.plan.parts.length === 1 ? parts[0].config : null
  const highlighted = (pos: number) => ({
    left: (pos % width) * size,
    top: Math.floor(pos / width) * size,
    width: size,
    height: size,
  })
  const visible = recipes.filter(
    (r) =>
      (filter === 'Known' ? !locked(s, r.tech) : filter === 'All' || filter === r.tech) &&
      (!search ||
        methods[r.name].some((m) =>
          (
            r.name +
            ' ' +
            r.tech +
            ' ' +
            r.buyer +
            ' ' +
            buyer(r.buyer) +
            ' ' +
            stockText(m.cost) +
            ' ' +
            m.label +
            ' ' +
            m.unlock
          )
            .toLowerCase()
            .includes(search.trim().toLowerCase()),
        )),
  )
  const hardware = kinds.filter((k) => !locked(s, devices[k].tech))
  const supply = keys(f).filter((x) => devices[f[x].kind].watts)
  const stock = Array.from(new Set([...Object.keys(i.stock), ...Object.keys(i.auto)])).filter(
    (k) => i.stock[k] > 0 || i.auto[k] !== undefined,
  )
  const broken = keys(f).filter((p) =>
    /^(Blocked|No receiver|Output full|Needs|No terminal|Terminals full)/.test(f[p].status),
  )
  const rate = i.recent.reduce((a, b) => a + b, 0)
  const onConfig = (config: Partial<Config>) => cmd('configure', { config })
  const selArea =
    pick.mode === 'copy' && end >= 0
      ? {
          left: Math.min(start % width, end % width) * size,
          top: Math.floor(Math.min(start, end) / width) * size,
          width: (Math.abs((start % width) - (end % width)) + 1) * size,
          height: (Math.abs(Math.floor(start / width) - Math.floor(end / width)) + 1) * size,
        }
      : null
  return (
    <div className="ix" ref={root}>
      <div className="tabs">
        {Object.entries(pages).map(([k, v]) => (
          <button key={k} className={page === k ? 'active' : ''} onClick={() => go(k)}>
            {v}
          </button>
        ))}
      </div>
      {['floor', 'power', 'routes', 'rules'].includes(page) && (
        <div className="ix-head">
          <select
            aria-label="Factory city"
            value={current}
            onChange={(e) => {
              setCity(e.target.value)
              setSel(at(15, 15))
              setCenter({ pos: at(15, 15) })
              mode(inspect)
            }}
          >
            {cities.map((c) => (
              <option key={cityKey(c)} value={cityKey(c)}>
                {c.name}
              </option>
            ))}
          </select>
          <button
            className={grid.ratio < 1 ? 'bad' : 'good'}
            onClick={() => go('power')}
            aria-label={'Power demand ' + grid.load + ' of ' + grid.supply}
          >
            <Zap size={16} /> {grid.load}/{grid.supply}
          </button>
          <button onClick={() => go('stock')} title="Goods produced in the last minute">
            <Box size={16} />
            {rate}/m
          </button>
        </div>
      )}
      {board && (
        <>
          <div className="ix-pad">
            <button className="primary" onClick={() => setPicker(true)}>
              <Plus size={17} />
              Build
            </button>
            <button onClick={() => choose('belt')}>
              <ChevronsRight size={17} />
              Belt
            </button>
            <button onClick={() => go('plans')}>
              <ScrollText size={16} />
              Plans
            </button>
            <button
              aria-label="Undo placement"
              title="Undo placement"
              disabled={!i.undo.some((b) => b.city === current)}
              onClick={() => cmd('undo')}
            >
              <Undo2 size={18} />
            </button>
          </div>
          <div className="ix-chart">
            <div className="ix-scroll" ref={view}>
              <div
                role="application"
                aria-label="Factory grid. Arrow keys to move, enter to select."
                tabIndex={0}
                style={{
                  width: size * width,
                  height: size * width,
                  backgroundSize: size + 'px ' + size + 'px',
                }}
                className="ix-map"
                onClick={(e) => {
                  const r = e.currentTarget.getBoundingClientRect()
                  tap(at(Math.floor((e.clientX - r.left) / size), Math.floor((e.clientY - r.top) / size)))
                }}
                onKeyDown={(e) => {
                  const d = ['ArrowUp', 'ArrowRight', 'ArrowDown', 'ArrowLeft'].indexOf(e.key)
                  if (d >= 0) {
                    e.preventDefault()
                    e.stopPropagation()
                    const pos = neighbor(sel, d)
                    if (pos >= 0) {
                      setSel(pos)
                      setCenter({ pos })
                    }
                  }
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    e.stopPropagation()
                    tap(sel)
                  }
                }}
              >
                {keys(f).map((p) => pressCell(p, f[p], size, sel === p))}
                {positions.map((p, j) =>
                  p < 0 ? null : (
                    <div
                      key={p}
                      className={'ix-preview' + (f[p] ? ' ix-collision' : '')}
                      style={highlighted(p)}
                    >
                      <Glyph cfg={parts[j].config} />
                    </div>
                  ),
                )}
                {start >= 0 && <div className="ix-origin" style={highlighted(start)} />}
                {selArea && <div className="ix-region" style={selArea} />}
                <div className="ix-selection" style={highlighted(sel)} />
              </div>
            </div>
            <div className="ix-scale">
              <span>
                {posLabel(sel)} <small>· 32 × 32</small>
              </span>
              <button
                title="Center works"
                aria-label="Center works"
                onClick={() => setCenter({ pos: at(15, 15) })}
              >
                <Crosshair size={17} />
              </button>
              <button
                aria-label="Zoom out"
                disabled={size <= 32}
                onClick={() => {
                  setCenter({ pos: sel })
                  setSize(size - 8)
                }}
              >
                <Minus size={16} />
              </button>
              <button
                aria-label="Zoom in"
                disabled={size >= 64}
                onClick={() => {
                  setCenter({ pos: sel })
                  setSize(size + 8)
                }}
              >
                <Plus size={16} />
              </button>
            </div>
          </div>
          {pick.mode !== 'inspect' ? (
            <section className="ix-tool">
              <div className="row">
                <strong>
                  {pick.mode === 'place'
                    ? pick.plan.name
                    : pick.mode === 'line'
                      ? devices[pick.kind].name + ' run'
                      : 'Copy a layout'}
                </strong>
                <button onClick={() => mode(inspect)}>Cancel</button>
              </div>
              {pick.mode === 'copy' ? (
                <>
                  <p>Tap two opposite corners of the area to copy. Settings are saved with the layout.</p>
                  <input
                    aria-label="Plan name"
                    placeholder="Plan name"
                    maxLength={24}
                    value={label}
                    onChange={(e) => setLabel(e.target.value)}
                  />
                  <button
                    className="primary"
                    disabled={end < 0}
                    onClick={() => {
                      cmd('save', { pos: start, end, name: label })
                      mode(inspect)
                      setLabel('')
                      go('plans')
                    }}
                  >
                    Save plan
                  </button>
                </>
              ) : (
                <>
                  {one && itemKind(one.kind) && (
                    <ItemSelect
                      s={s}
                      c={one}
                      on={(item) => {
                        if (pick.mode === 'place')
                          setPick({
                            ...pick,
                            plan: {
                              ...pick.plan,
                              parts: [
                                { x: 0, y: 0, config: { ...pick.plan.parts[0].config, item, method: '' } },
                              ],
                            },
                          })
                      }}
                    />
                  )}
                  {one && (
                    <ProcessSelect
                      c={one}
                      s={s}
                      on={(method) => {
                        if (pick.mode === 'place')
                          setPick({
                            ...pick,
                            plan: {
                              ...pick.plan,
                              parts: [{ x: 0, y: 0, config: { ...pick.plan.parts[0].config, method } }],
                            },
                          })
                      }}
                    />
                  )}
                  {one?.item && ['mill', 'gather'].includes(one.kind) && <RecipeInfo c={one} />}
                  <div className="ix-note">
                    {pick.mode === 'place'
                      ? 'Tap an empty cell to position.'
                      : start < 0
                        ? 'Tap the first cell of your line.'
                        : end < 0
                          ? 'Tap its last cell. Tap the same cell for one piece.'
                          : 'Tap again to restart the line.'}
                  </div>
                  {!!parts.length && <div className={short.length ? 'bad' : 'cost'}>{stockText(needed)}</div>}
                  {positions.length > 0 && !valid && (
                    <small className="bad">Move to an empty area within the floor.</small>
                  )}
                  <div className="row">
                    {(!one || turns(one.kind)) && (
                      <button
                        onClick={() =>
                          pick.mode === 'line' ? setDir((dir + 1) % 4) : setTurn((turn + 1) % 4)
                        }
                      >
                        <RotateCw size={16} />
                        {one ? directions[one.d] : pick.mode === 'line' ? directions[dir] : 'Rotate'}
                      </button>
                    )}
                    <button
                      className="primary"
                      disabled={!valid || !!short.length}
                      onClick={() => {
                        cmd('stamp', { pos: start, parts })
                        mode(inspect)
                      }}
                    >
                      Place{parts.length > 1 ? ' ' + parts.length : ''}
                    </button>
                  </div>
                </>
              )}
            </section>
          ) : c ? (
            <section key={c.id} className="ix-detail">
              <div className="row">
                <strong>
                  <Glyph cfg={c} /> {devices[c.kind].name}
                  {c.item ? ' · ' + c.item : ''}
                </strong>
                <small className={broken.includes(sel) ? 'bad' : 'good'}>{c.status}</small>
              </div>
              {(c.kind === 'mill' || c.kind === 'gather') && (
                <>
                  <progress value={c.work} max={processFor(c).seconds} />
                  {productInfo(c)}
                </>
              )}
              {c.kind === 'exchange' && stockText(c.stores) && (
                <small>Awaiting full lots · {stockText(c.stores)}</small>
              )}
              {!!c.cargo.length && <small>Holding {c.cargo.join(', ')}</small>}
              <div className="ix-pad">
                {turns(c.kind) && (
                  <button onClick={() => cmd('rotate')}>
                    <RotateCw size={17} />
                    {directions[c.d]}
                  </button>
                )}
                <button onClick={() => cmd('pause')}>
                  {c.paused ? <Play size={16} /> : <Pause size={16} />}
                  {c.paused ? 'Run' : 'Pause'}
                </button>
                <button
                  title="Copy settings"
                  aria-label="Copy settings"
                  onClick={() => place({ name: devices[c.kind].name, parts: [{ x: 0, y: 0, config: c }] })}
                >
                  <Copy size={17} />
                </button>
                <button title="Reclaim building" aria-label="Reclaim building" onClick={() => cmd('remove')}>
                  <Trash2 size={17} />
                </button>
              </div>
              {itemKind(c.kind) && <ItemSelect s={s} c={c} on={(item) => onConfig({ item, method: '' })} />}
              <ProcessSelect s={s} c={c} on={(method) => onConfig({ method })} />
              {c.kind === 'freight' && (
                <button disabled={!c.cargo.length} onClick={() => cmd('dispatch')}>
                  Dispatch {c.cargo.length} now
                </button>
              )}
              {(c.kind === 'freight' || c.kind === 'terminal') && (
                <select
                  aria-label="Rail line"
                  value={c.line}
                  onChange={(e) => onConfig({ line: +e.target.value })}
                >
                  {Array.from({ length: 9 }, (_, j) => (
                    <option key={j} value={j + 1}>
                      Line {j + 1}
                    </option>
                  ))}
                </select>
              )}
              <div className="ix-note">
                {devices[c.kind].help} {c.moved} transferred.{' '}
                {c.paid ? 'Reclaim ' + stockText(devices[c.kind].cost) + '.' : 'Starter equipment.'}
              </div>
              <button onClick={() => go('rules')}>
                {c.program
                  ? outputs[c.program.action] + ' · ' + (c.signal ? 'True' : 'False')
                  : 'Automation rules'}
              </button>
              <Limits c={c} s={s} on={onConfig} />
            </section>
          ) : (
            <section>
              <div className="row">
                <strong>Vacant plot</strong>
                <button onClick={() => setPicker(true)}>Choose building</button>
              </div>
              <p>
                Drag to pan. Connect the arrows from an extractor through a mill to a depot, or place a
                complete line from Plans.
              </p>
            </section>
          )}
          <details>
            <summary>
              Production report · {i.produced.toLocaleString()} {i.produced === 1 ? 'good' : 'goods'}
            </summary>
            <p>
              Totals cover every city. Only manufactured goods count toward ascension. Raw materials,
              handcrafts and transfers are excluded.
            </p>
            {Object.entries(i.history).map(([k, n]) => (
              <div className="row" key={k}>
                <span>{k}</span>
                <strong>{n}</strong>
              </div>
            ))}
          </details>
          <details>
            <summary>Floor issues · {broken.length}</summary>
            {broken.map((pos) => (
              <button key={pos} onClick={() => jump(pos)}>
                {posLabel(pos)} · {f[pos].item || devices[f[pos].kind].name} · {f[pos].status}
              </button>
            ))}
            {!broken.length && <p>No stuck outputs or missing ingredients on this floor.</p>}
          </details>
        </>
      )}
      {page === 'floor' && picker && (
        <>
          <div className="row">
            <h3>Build on this floor</h3>
            <button onClick={() => setPicker(false)}>Back</button>
          </div>
          <div className="ix-list">
            {hardware.map((k) => (
              <button key={k} onClick={() => choose(k)}>
                <span>
                  <Glyph cfg={blankConfig(k)} />
                  <strong>{devices[k].name}</strong>
                </span>
                <small>{devices[k].help}</small>
                <small className="cost">{stockText(devices[k].cost)}</small>
              </button>
            ))}
          </div>
          <details>
            <summary>Future equipment</summary>
            {kinds
              .filter((k) => !hardware.includes(k))
              .map((k) => (
                <div className="row" key={k}>
                  <span>{devices[k].name}</span>
                  <small>{devices[k].tech}</small>
                </div>
              ))}
          </details>
        </>
      )}
      {page === 'recipes' && (
        <>
          <div className="ix-filters">
            <input
              placeholder="Find an item or buyer"
              aria-label="Search recipes"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value)
                setShowCount(18)
              }}
            />
            <select
              aria-label="Recipe filter"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value)
                setShowCount(18)
              }}
            >
              {['Known', 'All', ...catalogueGroups.map(([t]) => t)].map((t) => (
                <option key={t}>{t}</option>
              ))}
            </select>
          </div>
          <div className="ix-note">
            {visible.length} of {recipes.length} goods · {recipes.length + alternate.length} recipes. Use
            Stock for handcrafts or compare mill processes below.
          </div>
          {!!i.hand.length && (
            <section>
              <strong>Handcraft queue · {i.hand.length}/10</strong>
              {i.hand.map((order, index) => (
                <div key={index} className="row">
                  <span>
                    {order.item} · {order.remaining}s
                  </span>
                  <button onClick={() => cmd('cancel', { index })}>Cancel</button>
                </div>
              ))}
            </section>
          )}
          {visible.slice(0, showCount).map((r) => {
            const unknown = locked(s, r.tech),
              expanded = r.name === inspectItem
            return (
              <section key={r.name} className="ix-recipe">
                <button
                  className="ix-link"
                  aria-expanded={expanded}
                  onClick={() => setInspectItem(expanded ? '' : r.name)}
                >
                  {r.raw ? <Pickaxe size={18} /> : <Anvil size={18} />} <strong>{r.name}</strong>{' '}
                  <span>
                    {unknown
                      ? 'Age ' + r.age
                      : methods[r.name].length > 1
                        ? methods[r.name].length + ' methods'
                        : r.seconds + 's'}
                  </span>{' '}
                  {expanded ? '−' : '+'}
                </button>
                <small>
                  {unknown ? r.tech : stockText(r.cost) || 'Raw resource'} · {r.lot} → {r.value}{' '}
                  {buyer(r.buyer)}
                </small>
                {expanded && (
                  <>
                    <p>
                      {r.tech} · {r.seconds}s · {r.draw} power · {i.stock[r.name] || 0} in stock
                    </p>
                    {Object.entries(r.cost).map(([k, n]) => (
                      <button
                        key={k}
                        onClick={() => {
                          setSearch(k)
                          setInspectItem(k)
                          setFilter('All')
                          go('recipes')
                        }}
                      >
                        {k} · {i.stock[k] || 0}/{n}
                      </button>
                    ))}
                    {unknown ? (
                      <button onClick={() => open('progress')}>Research {r.tech}</button>
                    ) : (
                      <div className="ix-pad">
                        <button onClick={() => cmd('craft', { key: r.name })}>
                          <Hammer size={17} />
                          Craft
                        </button>
                        <button className="primary" onClick={() => choose(r.raw ? 'gather' : 'mill', r.name)}>
                          <Factory size={17} />
                          Build
                        </button>
                      </div>
                    )}
                    {methods[r.name].slice(1).map((m) => {
                      const need = requirement(s.tech, m)
                      return (
                        <div className="ix-alt" key={m.id}>
                          <div className="row">
                            <strong>{m.label}</strong>
                            <small>{((60 * m.batch) / m.seconds).toFixed(1)}/min</small>
                          </div>
                          <RecipeInfo c={{ ...blankConfig('mill', r.name), method: m.id }} />
                          {need ? (
                            <button onClick={() => open('progress')}>Needs {need}</button>
                          ) : (
                            <button onClick={() => choose('mill', m.name, m.id)}>
                              Build {m.label.toLowerCase()} mill
                            </button>
                          )}
                        </div>
                      )
                    })}
                  </>
                )}
              </section>
            )
          })}
          {showCount < visible.length && (
            <button onClick={() => setShowCount(showCount + 18)}>Show more</button>
          )}
        </>
      )}
      {page === 'stock' && (
        <>
          <section>
            <div className="row">
              <strong>Shared warehouse</strong>
              <small>{i.sold} traded</small>
            </div>
            <p>
              Depots collect goods from all your cities. Trade them for empire resources or save ingredients
              for handcrafts and hoppers. Raw materials trade in lots of four.
            </p>
            {!s.tech.includes('Robotics') && <small>Research Robotics to automatically trade surplus.</small>}
          </section>
          {stock.map((k) => (
            <StockRow key={k} s={s} send={send} name={k} />
          ))}
          {!stock.length && <p>Warehouse empty. Connect a depot or start a handcraft in Recipes.</p>}
        </>
      )}
      {page === 'plans' && (
        <>
          <div className="row">
            <h3>Reusable layouts</h3>
            <button
              onClick={() => {
                mode({ mode: 'copy' })
                go('floor')
              }}
            >
              <Copy size={16} />
              Copy area
            </button>
          </div>
          <p>
            Stamp a complete line, then supply enough power. Plans save settings and arrows. Every placement
            costs materials.
          </p>
          {[...i.plans, ...defaultPlans].map((plan, index) => {
            const unlocked = plan.parts.every((p) => canBuild(s, p.config))
            const cols = Math.max(...plan.parts.map((p) => p.x)) + 1,
              rows = Math.max(...plan.parts.map((p) => p.y)) + 1
            return (
              <section key={index}>
                <div className="row">
                  <strong>{plan.name}</strong>
                  <small>
                    {cols} × {rows} · {plan.parts.length} plots
                  </small>
                </div>
                {cols <= 10 && rows <= 6 && (
                  <div
                    className="ix-preview-grid"
                    style={{ gridTemplateColumns: 'repeat(' + cols + ',1fr)' }}
                  >
                    {plan.parts.map((p, j) => (
                      <span key={j} style={{ gridColumn: p.x + 1, gridRow: p.y + 1 }}>
                        <Glyph cfg={p.config} size={15} />
                      </span>
                    ))}
                  </div>
                )}
                <small className="cost">{stockText(buildCost(plan.parts))}</small>
                <div className="row">
                  <button className="primary" disabled={!unlocked} onClick={() => place(plan)}>
                    {unlocked ? 'Place layout' : 'Needs Mining & Smelting'}
                  </button>
                  {index < i.plans.length && <button onClick={() => cmd('forget', { index })}>Delete</button>}
                </div>
              </section>
            )
          })}
        </>
      )}
      {page === 'power' && (
        <>
          <section>
            <div className="row">
              <strong>Local grid</strong>
              <span className={grid.ratio < 1 ? 'bad' : 'good'}>{percent(grid.ratio)} capacity</span>
            </div>
            <progress value={grid.load} max={Math.max(1, grid.load, grid.supply)} />
            <p>
              {grid.load} demand · {grid.supply} supply, including 10 from the city. Overload slows every mill
              and extractor on this floor. Pause idle buildings or add generators.
            </p>
            <p>
              Workshop levels {count(s, 'workshop')} · Combined speed {percent(speed(s) * grid.ratio)} with
              faith and power.
            </p>
          </section>
          <h3>Generation</h3>
          {kinds
            .filter((k) => devices[k].watts)
            .map((k) => (
              <section key={k}>
                <div className="row">
                  <strong>{devices[k].name}</strong>
                  <span>+{devices[k].watts * (k === 'electric' && s.sky ? 2 : 1)} power</span>
                </div>
                <small>{devices[k].help}</small>
                <button disabled={locked(s, devices[k].tech)} onClick={() => choose(k)}>
                  {locked(s, devices[k].tech)
                    ? 'Needs ' + devices[k].tech
                    : 'Build · ' + stockText(devices[k].cost)}
                </button>
              </section>
            ))}
          <h3>Connected equipment</h3>
          {[...supply, ...keys(f).filter((pos) => draw(f[pos]))].map((pos) => (
            <button key={pos} onClick={() => jump(pos)}>
              {posLabel(pos)} · {f[pos].item || devices[f[pos].kind].name} · {f[pos].status}
            </button>
          ))}
        </>
      )}
      {page === 'rules' && (
        <>
          <div className="row">
            <h3>Automation</h3>
            <button onClick={() => jump(target ?? at(15, 15))}>Locate</button>
          </div>
          {target === undefined ? (
            <p>Add a building to this floor to set up its controls.</p>
          ) : (
            <>
              <select
                aria-label="Controlled building"
                value={target}
                onChange={(e) => setSel(+e.target.value)}
              >
                {keys(f).map((pos) => (
                  <option value={pos} key={pos}>
                    {posLabel(pos)} · {devices[f[pos].kind].name} {f[pos].item}
                    {f[pos].program ? ' · Rule' : ''}
                  </option>
                ))}
              </select>
              <RuleBuilder
                s={s}
                c={f[target]}
                key={f[target].id}
                on={(program) => cmd('configure', { pos: target, config: { program } })}
                research={() => open('progress')}
              />
              <h3>Configured buildings</h3>
              {keys(f)
                .filter((pos) => f[pos].program)
                .map((pos) => (
                  <button
                    key={pos}
                    onClick={() => {
                      setSel(pos)
                      go('rules')
                    }}
                  >
                    {posLabel(pos)} · {outputs[f[pos].program!.action]} · {f[pos].signal ? 'True' : 'False'}
                  </button>
                ))}
              {!keys(f).some((pos) => f[pos].program) && <small>No saved rules in this city.</small>}
            </>
          )}
        </>
      )}
      {page === 'routes' && (
        <>
          <section>
            <strong>Rail network</strong>
            <p>
              Assign a freight yard and a terminal to the same line. Yards dispatch up to eight units when
              full or every 12s. Extra terminals alternate as space opens.
            </p>
            {locked(s, 'Rail Transport') ? (
              <button onClick={() => open('progress')}>Research Rail Transport</button>
            ) : (
              <div className="ix-pad">
                <button onClick={() => choose('freight')}>
                  <TrainTrack size={17} />
                  Yard
                </button>
                <button onClick={() => choose('terminal')}>
                  <TrainFront size={17} />
                  Terminal
                </button>
              </div>
            )}
          </section>
          <h3>In transit · {i.transit.length}</h3>
          {i.transit.map((t, j) => (
            <section key={j}>
              <strong>
                Line {t.line} · {t.due - s.sec}s
              </strong>
              <small>
                To {cities.find((c) => cityKey(c) === t.city)?.name || 'warehouse'} · {t.item.join(', ')}
              </small>
            </section>
          ))}
          {cities.map((city) => {
            const floor = i.city[cityKey(city)] || {}
            return (
              <section key={cityKey(city)}>
                <strong>{city.name}</strong>
                {keys(floor)
                  .filter((pos) => ['freight', 'terminal'].includes(floor[pos].kind))
                  .map((pos) => (
                    <button
                      key={pos}
                      onClick={() => {
                        setCity(cityKey(city))
                        jump(pos)
                      }}
                    >
                      Line {floor[pos].line} · {devices[floor[pos].kind].name} · {floor[pos].cargo.length}{' '}
                      held
                    </button>
                  ))}
                {!keys(floor).some(
                  (pos) => floor[pos].kind === 'freight' || floor[pos].kind === 'terminal',
                ) && <small>No rail services</small>}
              </section>
            )
          })}
        </>
      )}
    </div>
  )
}

const advice: Record<Program['action'], string> = {
  run: 'Run while the conditions hold. Otherwise, freeze the building and release its power.',
  stop: 'Pause when the conditions hold. Resume from the same job when they clear.',
  left: 'Send goods to the left of the arrow when true. Otherwise, send them straight.',
  right: 'Send goods to the right of the arrow when true. Otherwise, send them straight.',
  urgent:
    'Dispatch partial loads immediately when true. Otherwise wait for eight goods or a timetable departure.',
  trade: 'Trade full lots of arriving goods when true. Otherwise, send arrivals to the warehouse.',
  boost: 'Work 50% faster while drawing twice the power when true. Overloading the grid can slow the city.',
}
function RuleBuilder({
  s,
  c,
  on,
  research,
}: {
  s: Game
  c: Cell
  on: (program: Program | null) => void
  research: () => void
}) {
  const initial: Program = { conditions: [makeTest('stock', c.item || 'Planks')], mode: 'all', action: 'run' }
  const [p, set] = useState<Program>(c.program || initial)
  const unlocked = s.tech.includes('Programmable Control')
  const change = (index: number, edit: Partial<Test>) =>
    set({ ...p, conditions: p.conditions.map((t, n) => (n === index ? { ...t, ...edit } : t)) })
  const test = triggered(s, c, p)
  const dirty = JSON.stringify(c.program) !== JSON.stringify(p)
  return (
    <>
      {!unlocked && (
        <section>
          <p>Try the preview now. Programmable Control unlocks live rules for every city.</p>
          <button onClick={research}>Research Programmable Control</button>
        </section>
      )}
      <section className="ix-script">
        <div className="row">
          <strong>When</strong>
          {(['all', 'any'] as const).map((mode) => (
            <button
              key={mode}
              className={p.mode === mode ? 'active' : ''}
              onClick={() => set({ ...p, mode })}
            >
              {mode === 'all' ? 'All match' : 'Any match'}
            </button>
          ))}
        </div>
        {p.conditions.map((t, n) => {
          const val = measure(s, c, t),
            ok = match(val, t)
          const items = t.source === 'stock' || t.source === 'input'
          const opts = items
            ? recipes.map((r) => r.name).sort()
            : t.source === 'treasury' || t.source === 'line' || t.source === 'magic'
              ? options[t.source]
              : null
          return (
            <div key={n} className={'ix-rule' + (ok ? ' ok' : '')}>
              {n > 0 && <small>{p.mode === 'all' ? 'AND' : 'OR'}</small>}
              <div className="ix-comparison">
                <select
                  aria-label={'Signal ' + (n + 1)}
                  value={t.source}
                  onChange={(e) => change(n, makeTest(e.target.value as Test['source'], c.item || 'Planks'))}
                >
                  {Object.entries(signals).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
                {p.conditions.length > 1 && (
                  <button
                    aria-label={'Remove condition ' + (n + 1)}
                    onClick={() => set({ ...p, conditions: p.conditions.filter((_, i) => i !== n) })}
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
              {opts && (
                <select
                  aria-label={'Signal subject ' + (n + 1)}
                  value={t.key}
                  onChange={(e) => change(n, { key: e.target.value })}
                >
                  {opts.map((item) => (
                    <option key={item} value={item}>
                      {t.source === 'line' ? 'Line ' : ''}
                      {buyer(item)}
                    </option>
                  ))}
                </select>
              )}
              {t.source === 'timer' && (
                <label className="ix-comparison">
                  Cycle in seconds
                  <input
                    aria-label="Cycle in seconds"
                    type="number"
                    inputMode="numeric"
                    min={2}
                    max={3600}
                    value={t.period}
                    onChange={(e) => change(n, { period: +e.target.value })}
                  />
                </label>
              )}
              {t.source === 'sky' ? (
                <select
                  aria-label="Tide"
                  value={t.threshold}
                  onChange={(e) => change(n, { threshold: +e.target.value })}
                >
                  <option value={1}>Skytide</option>
                  <option value={0}>Groundtide</option>
                </select>
              ) : (
                <div className="ix-comparison ix-op">
                  <select
                    aria-label={'Comparison ' + (n + 1)}
                    value={t.op}
                    onChange={(e) => change(n, { op: e.target.value as Test['op'] })}
                  >
                    {comparisons.map((x) => (
                      <option key={x}>{x}</option>
                    ))}
                  </select>
                  <input
                    aria-label={'Threshold ' + (n + 1)}
                    type="number"
                    inputMode="numeric"
                    min={0}
                    max={t.source === 'timer' ? t.period - 1 : 999999}
                    value={t.threshold}
                    onChange={(e) => change(n, { threshold: +e.target.value })}
                  />
                </div>
              )}
              <small>
                {ok ? 'True' : 'False'} ·{' '}
                {t.source === 'sky' ? (val ? 'Skytide' : 'Groundtide') : 'Current value ' + val}
              </small>
              {t.source === 'timer' && (
                <small>Each cycle counts from 0 to {Math.max(t.period - 1, 0)}.</small>
              )}
            </div>
          )
        })}
        {p.conditions.length < 4 && (
          <button onClick={() => set({ ...p, conditions: [...p.conditions, makeTest('sky')] })}>
            <Plus size={15} />
            Add condition
          </button>
        )}
        <div className="row">
          <strong>Then</strong>
          <span className={test ? 'good' : 'muted'}>Preview · {test ? 'True' : 'False'}</span>
        </div>
        <select
          aria-label="Rule action"
          value={p.action}
          onChange={(e) => set({ ...p, action: e.target.value as Program['action'] })}
        >
          {actionsFor(c.kind, s.tech).map((k) => (
            <option key={k} value={k}>
              {outputs[k]}
            </option>
          ))}
        </select>
        <small>{advice[p.action]}</small>
        {['run', 'stop'].includes(p.action) && (
          <small>Buildings held by a rule can still receive supplies.</small>
        )}
        {(c.paused || c.watch) && (
          <small className="cost">Manual pause and the stock limit still take priority.</small>
        )}
        <button className="primary" disabled={!dirty || !validProgram(s, c.kind, p)} onClick={() => on(p)}>
          {dirty ? 'Save rule' : 'Rule saved'}
        </button>
        {unlocked && !validProgram(s, c.kind, p) && (
          <small className="bad">
            Use whole numbers. Set the cycle between 2 and 3,600 seconds and the timer threshold below its
            length.
          </small>
        )}
        {c.program && (
          <div className="row">
            <button disabled={!dirty} onClick={() => set(c.program!)}>
              Revert
            </button>
            <button
              onClick={() => {
                on(null)
                set(initial)
              }}
            >
              Remove rule
            </button>
          </div>
        )}
      </section>
    </>
  )
}
