import { useLayoutEffect, useRef, type CSSProperties } from 'react'
import { Crown, Flag, Users, Shield, Compass } from 'lucide-react'
import { seats, distance, own, type Tile, type Game } from './shared'
import { ruins, equal, allTiles, inside, dx, dy, loot, point } from './geo'
import { plots, goods, placeIssue } from './atlas'
import { markers, seatNames } from './army'
import { screen, screenTile, limit, zoom, type View } from './view'
import { renderMap } from './renderer'
import { field, outposts } from './routes'
import { yields, civicCaravans } from './civic'

export function Art({ id, size = 36 }: { id: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="art"
      style={{
        width: size,
        height: size,
        backgroundPosition: ((id % 4) * 100) / 3 + '% ' + (Math.floor(id / 4) * 100) / 3 + '%',
      }}
    />
  )
}
export function Sprite({ id, size = 60 }: { id: number; size?: number }) {
  return (
    <span
      aria-hidden
      className="sprite"
      style={{
        width: size,
        height: size,
        backgroundImage: 'url(' + (id < 9 ? './sites.webp' : id < 18 ? './extras.webp' : './ages.webp') + ')',
        backgroundPosition: (id % 3) * 50 + '% ' + Math.floor((id % 9) / 3) * 50 + '%',
      }}
    />
  )
}

type Props = {
  s: Game
  v: View
  setV: (v: View) => void
  selected: Tile | null
  building: string
  pick: (t: Tile) => void
  layer: string
  grid: boolean
}
function drawAtlas(canvas: HTMLCanvasElement, { s, v, selected, building, layer, grid }: Props) {
  const d = Math.min(2, devicePixelRatio || 1)
  canvas.width = v.w * d
  canvas.height = v.h * d
  const ctx = canvas.getContext('2d')!
  ctx.scale(d, d)
  const ownCities = own(s)
  const shape = (x: number, y: number, f = 1) => {
    const z = f * v.z
    for (let j = 0; j < 7; j++) {
      const ax = x + (([0, 1, 1, 0, -1, -1, 0][j] * dx) / 2) * z,
        ay = y + (([-2, -1, 1, 2, 1, -1, -2][j] * dy) / 3) * z
      if (j === 0) ctx.moveTo(ax, ay)
      else ctx.lineTo(ax, ay)
    }
  }
  const visible = allTiles.filter((t) => {
    const { x, y } = screen(v, t)
    return x > -120 && y > -120 && x < v.w + 120 && y < v.h + 120
  })
  if ((grid && v.z > 0.39) || building) {
    ctx.beginPath()
    for (const t of visible) {
      const { x, y } = screen(v, t)
      shape(x, y)
    }
    ctx.strokeStyle = 'rgba(44,37,18,.28)'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.strokeStyle = building ? '#fffac197' : '#fffde94d'
    ctx.lineWidth = 0.82
    ctx.stroke()
  }
  function within(t: Tile) {
    return ownCities.some((c) => distance(t, c) <= 3)
  }
  const border = new Path2D()

  for (const t of visible) {
    const { x, y } = screen(v, t)
    if (within(t)) {
      if (layer === 'Territory') {
        ctx.beginPath()
        shape(x, y)
        ctx.fillStyle = '#267bbd64'
        ctx.fill()
      }
      for (let i = 0; i < 6; i++) {
        const a = [0, 1, 1, 0, -1, -1, 0],
          b = [-2, -1, 1, 2, 1, -1, -2]
        const tx = (a[i] + a[i + 1]) * 0.5,
          ty = (b[i] + b[i + 1]) / 3
        if (!within({ x: t.x + tx + (ty ? (t.y & 1) - 0.5 : 0), y: t.y + ty })) {
          border.moveTo(x + ((a[i] * dx) / 2) * v.z, y + ((b[i] * dy) / 3) * v.z)
          border.lineTo(x + ((a[i + 1] * dx) / 2) * v.z, y + ((b[i + 1] * dy) / 3) * v.z)
        }
      }
    } else if (layer === 'Territory') {
      const c = s.cities.find((c) => distance(c, t) <= (c.owner === 6 ? 1 : 3))
      if (c) {
        ctx.fillStyle = c.owner === 6 ? '#dfac4470' : '#cc443d65'
        ctx.beginPath()
        shape(x, y)
        ctx.fill()
      }
    }
    if (building && !placeIssue(s, t, building)) {
      ctx.beginPath()
      shape(x, y, 0.94)
      ctx.fillStyle = '#60efb44d'
      ctx.fill()
      ctx.lineWidth = 1.5
      ctx.strokeStyle = '#c6f7a8ce'
      ctx.stroke()
      if (!selected || !equal(selected, t)) {
        ctx.beginPath()
        ctx.moveTo(x - 6, y)
        ctx.lineTo(x + 6, y)
        ctx.moveTo(x, y - 6)
        ctx.lineTo(x, y + 6)
        ctx.stroke()
      }
    }
  }
  ctx.lineJoin = 'round'
  ctx.strokeStyle = 'rgba(93,62,16,.55)'
  ctx.lineWidth = v.z * 4 + 1
  ctx.stroke(border)
  ctx.strokeStyle = '#fbcc64'
  ctx.lineWidth = v.z * 2 + 1
  ctx.stroke(border)
  ctx.strokeStyle = '#fff7b7'
  ctx.lineWidth = 1
  ctx.stroke(border)
  // The dirt roads are the local service links to the nearest town.
  if (v.z > 0.3)
    for (const t of s.sites) {
      const home = ownCities.reduce((a, b) => (distance(a, t) <= distance(b, t) ? a : b))
      const a = screen(v, home),
        b = screen(v, t),
        z = v.z
      ctx.beginPath()
      ctx.moveTo(a.x, a.y + 20 * z)
      ctx.bezierCurveTo(
        a.x + (b.x - a.x) * 0.55,
        a.y + 48 * z,
        b.x - (b.x - a.x) * 0.4,
        b.y + 20 * z,
        b.x,
        b.y + 20 * z,
      )
      for (const [color, w] of [
        ['#482b1577', 13],
        ['#a87842d9', 11],
        ['#e2b973', 8],
        ['#c49862', 4],
      ] as const) {
        ctx.strokeStyle = color
        ctx.lineWidth = w * z
        ctx.stroke()
      }
      ctx.setLineDash([3, 6, 1, 8])
      ctx.lineWidth = 2 * z
      ctx.strokeStyle = '#f7d294b8'
      ctx.stroke()
      ctx.setLineDash([])
    }
  if (layer === 'Freight' || v.z > 0.45) {
    for (const r of outposts(s)) {
      const a = screen(v, r),
        b = screen(v, r.dest)
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.strokeStyle = '#14202394'
      ctx.lineWidth = 4
      ctx.stroke()
      ctx.setLineDash(r.vehicle === 1 ? [3, 3] : [8, 5])
      ctx.lineWidth = 2
      ctx.strokeStyle = r.active ? ['#fff09c', '#dceeff', '#a4e3ee', '#d1a2ff'][r.vehicle] : '#b2a399'
      ctx.stroke()
      ctx.setLineDash([])
    }
  }
  if (layer === 'Arcana') {
    ctx.setLineDash([5, 4])
    ctx.strokeStyle = '#efa4ff'
    ctx.lineWidth = 3
    for (const t of s.sites.filter((a) => a.kind === 'shrine')) {
      const a = screen(v, t),
        b = screen(
          v,
          ownCities.reduce((a, b) => (distance(t, a) < distance(t, b) ? a : b)),
        )
      ctx.beginPath()
      ctx.moveTo(a.x, a.y)
      ctx.lineTo(b.x, b.y)
      ctx.stroke()
    }
    ctx.setLineDash([])
  }
  if (selected) {
    const { x, y } = screen(v, selected)
    ctx.beginPath()
    shape(x, y, 0.98)
    ctx.fillStyle = 'rgba(255,232,149,.27)'
    ctx.fill()
    ctx.lineWidth = 4
    ctx.strokeStyle = '#58320488'
    ctx.stroke()
    ctx.lineWidth = 2.5
    ctx.strokeStyle = '#fff2ad'
    ctx.stroke()
  }
}
export function Atlas(props: Props) {
  const { s, v, setV, selected, building, pick, layer } = props
  const back = useRef<HTMLDivElement>(null),
    fg = useRef<HTMLCanvasElement>(null)
  const renderer = useRef<ReturnType<typeof renderMap> | null>(null)
  const fingers = useRef(new Map<number, Tile>()),
    down = useRef<Tile | null>(null)
  const latest = useRef(v)
  latest.current = v
  useLayoutEffect(() => {
    const el = back.current!,
      r = (renderer.current = renderMap(el, latest.current))
    const wheel = (e: WheelEvent) => {
      e.preventDefault()
      setV(
        zoom(
          latest.current,
          Math.exp(-Math.max(-200, Math.min(200, e.deltaY)) * 0.002),
          e.clientX,
          e.clientY,
        ),
      )
    }
    el.parentElement!.addEventListener('wheel', wheel, { passive: false })
    return () => {
      el.parentElement?.removeEventListener('wheel', wheel)
      r.destroy()
    }
  }, [])
  useLayoutEffect(() => {
    renderer.current?.resize(v)
  }, [v])
  useLayoutEffect(
    () => drawAtlas(fg.current!, props),
    [
      v,
      selected,
      building,
      layer,
      props.grid,
      s.sites.length,
      s.cities.length,
      JSON.stringify(outposts(s).map((r) => [r.vehicle, r.x, r.y, r.dest, r.active])),
    ],
  )
  const onscreen = (p: Tile) => {
    const { x, y } = screen(v, p)
    return x >= -170 && x < v.w + 170 && y >= -170 && y < v.h + 170
  }
  const style = (t: Tile): CSSProperties => {
    const pos = screen(v, t)
    return { left: pos.x, top: pos.y }
  }
  const scale = Math.max(0.45, Math.min(v.z, 1.55))
  const wide = v.z > 0.48
  const tappable = (t: Tile) => ({
    onClick: (e: React.MouseEvent) => {
      e.stopPropagation()
      if (e.detail === 0) pick(t)
    },
    'data-x': t.x,
    'data-y': t.y,
  })
  function press(x: number, y: number) {
    const el = document.elementFromPoint(x, y)?.closest<HTMLElement>('[data-x]')
    const t =
      el && !building
        ? { x: Number(el.dataset.x), y: Number(el.dataset.y) }
        : screenTile(latest.current, x, y)
    if (inside(t)) pick(t)
  }
  const fp = fingers.current
  return (
    <div
      className="atlas"
      aria-label="Map of Aevora"
      onContextMenu={(e) => e.preventDefault()}
      onPointerDown={(e) => {
        if (e.button !== 0) return
        if (e.pointerType === 'touch') e.preventDefault()
        e.currentTarget.setPointerCapture(e.pointerId)
        const t = { x: e.clientX, y: e.clientY }
        fp.set(e.pointerId, t)
        down.current = fp.size === 1 ? t : null
      }}
      onPointerMove={(e) => {
        const a = fp.get(e.pointerId)
        if (!a) return
        const b = { x: e.clientX, y: e.clientY },
          other = [...fp.entries()].find(([id]) => id !== e.pointerId)?.[1]
        const start = down.current
        if (start && Math.hypot(start.x - b.x, start.y - b.y) < 6) return
        down.current = null
        fp.set(e.pointerId, b)
        const cur = latest.current
        const view = other
          ? zoom(
              cur,
              Math.max(5, Math.hypot(b.x - other.x, b.y - other.y)) /
                Math.max(5, Math.hypot(a.x - other.x, a.y - other.y)),
              (a.x + other.x) / 2,
              (a.y + other.y) / 2,
            )
          : cur
        const factor = (other ? 2 : 1) * view.z
        latest.current = limit({
          ...view,
          x: view.x + (a.x - b.x) / factor,
          y: view.y + (a.y - b.y) / factor,
        })
        setV(latest.current)
      }}
      onPointerCancel={(e) => {
        fp.delete(e.pointerId)
        down.current = null
      }}
      onPointerUp={(e) => {
        if (!fp.delete(e.pointerId)) return
        if (down.current) press(e.clientX, e.clientY)
        down.current = null
      }}
    >
      <div className="scene" ref={back} />
      <div className={'weather' + (s.sky ? ' sky' : '')} />
      <canvas className="hex" ref={fg} />
      {ruins.filter(onscreen).map((r, i) => {
        const surveyed = s.atlas.seen.includes(r.x + r.y * 48)
        return (
          <button
            className="mapobject"
            key={'ruin' + i}
            style={{ ...style(r), opacity: surveyed ? 0.58 : 1 }}
            {...tappable(r)}
            aria-label="Ancient ruins"
          >
            <Sprite id={7} size={92 * scale} />
            {wide && !surveyed && <span className="mystery">?</span>}
          </button>
        )
      })}
      {seats.map(
        (t, i) =>
          onscreen(t) && (
            <button
              key={'seat' + i}
              {...tappable(t)}
              aria-label={seatNames[i]}
              style={style(t)}
              className={'mapobject seatpin ' + (layer === 'Command' ? 'marked' : '')}
            >
              <span className="pin">
                <Flag fill="currentColor" size={16} />
              </span>
              {layer === 'Command' && <span className="plate">{seatNames[i]}</span>}
            </button>
          ),
      )}
      {s.cities.map((c, i) => {
        const capital = i === 0,
          sz = scale * (capital ? 178 : c.owner === 6 ? 98 : 126)
        return (
          onscreen(c) && (
            <button
              className={'mapobject city ' + (c.owner === 0 ? 'ally' : c.owner === 6 ? 'neutral' : 'rival')}
              key={'city' + i}
              style={{ ...style(c), zIndex: capital ? 5 : 3 }}
              {...tappable(c)}
              aria-label={c.name}
            >
              <Sprite id={c.owner === 0 ? (s.age > 1 ? 16 + s.age : 0) : c.owner === 6 ? 6 : 8} size={sz} />
              {wide || capital || (c.owner < 6 && v.w >= 760) ? (
                <span className={'plate ' + (capital ? 'capital' : '')}>
                  {capital && <Crown strokeWidth={2} size={16} fill="currentColor" />}
                  {c.name}
                  {wide && (
                    <span className="pop">
                      <Users size={13} />
                      {c.pop}
                    </span>
                  )}
                </span>
              ) : (
                <span className="townDot" />
              )}
            </button>
          )
        )
      })}
      {s.sites.filter(onscreen).map((site, i) => {
        const [key, val] = Object.entries(yields[site.kind] || {})[0] || [
          site.kind === 'shrine' ? 'mana' : 'gold',
          0,
        ]
        return (
          <button
            key={'site' + i}
            aria-label={plots[site.kind].name}
            className="mapobject site"
            {...tappable(site)}
            style={{ ...style(site), opacity: v.z < 0.4 ? 0.62 : 1 }}
          >
            <Sprite
              id={
                (s.age >= 4 &&
                  ({ workshop: 23, farm: 24, shrine: 25, well: 26 } as Record<string, number>)[site.kind]) ||
                plots[site.kind].icon
              }
              size={109 * scale}
            />
            {site.kind === 'shrine' && <b className="glow" />}
            {wide && (
              <span className="plate yield">
                {site.kind === 'fort' ? (
                  <Shield size={14} />
                ) : site.kind === 'house' ? (
                  <Users size={14} />
                ) : (
                  <Art id={goods[key]} size={19} />
                )}
                {val
                  ? '+' + val * site.level
                  : site.kind === 'house'
                    ? '+' + 8 * site.level
                    : site.kind === 'shrine'
                      ? 'Shrine'
                      : 'Lv. ' + site.level}
              </span>
            )}
          </button>
        )
      })}
      {outposts(s).map((r) => {
        const a = screen(v, r),
          b = screen(v, r.dest),
          f = field(s, r)
        const part = r.trip ? (s.sec - r.trip.start) / (r.trip.end - r.trip.start) : 0
        return (
          <div key={'route' + r.x + ',' + r.y}>
            <button
              className="mapobject site"
              aria-label={f.key + ' outpost'}
              {...tappable(r)}
              style={style(r)}
            >
              <Sprite
                id={f.key === 'mana' ? 16 : f.key === 'food' ? 1 : f.key === 'wood' ? 2 : 17}
                size={75 * scale}
              />
              {(wide || layer === 'Freight') && (
                <span className="plate yield">
                  <Art id={goods[f.key]} size={18} />
                  {r.active ? r.cache : 'Idle'}
                </span>
              )}
            </button>
            {r.trip && (
              <span
                className="mapobject wagon"
                style={{ left: a.x + (b.x - a.x) * part, top: a.y + (b.y - a.y) * part }}
              >
                <Art id={goods[f.key]} size={20} />
              </span>
            )}
          </div>
        )
      })}
      {civicCaravans(s).map((r, i) => (
        <span key={'trade' + i} className="mapobject wagon" style={style(r)}>
          <Art id={3} size={24} />
          {layer === 'Freight' && r.name}
        </span>
      ))}
      {markers(s)
        .filter(onscreen)
        .map((t) => (
          <button key={t.id} className="mapobject unit" aria-label={t.name} {...tappable(t)} style={style(t)}>
            <Sprite id={15} size={75 * scale} />
            <span className="plate" style={{ color: t.enemy ? 'salmon' : 'white' }}>
              {t.name}
            </span>
          </button>
        ))}
      {layer === 'Resources' &&
        allTiles
          .filter(
            (t) =>
              onscreen(t) &&
              !s.atlas.seen.includes(t.x + t.y * 48) &&
              !s.sites.some((a) => equal(a, t)) &&
              !s.cities.some((c) => equal(c, t)),
          )
          .map((t) => {
            const { key, value } = loot(t, s.seed)
            return (
              <span key={t.x + '-' + t.y} className="mapobject resourcepoint" style={style(t)}>
                <Art id={goods[key]} size={Math.min(26, v.z * 48)} />
                {wide && value}
              </span>
            )
          })}
      {s.atlas.expeditions.map((t) => (
        <span className="mapobject exploring" key={t.due + '-' + t.x + '-' + t.y} style={style(t)}>
          <Compass size={22} />
          {t.due - s.sec}s
        </span>
      ))}
      {selected && building && !placeIssue(s, selected, building) && (
        <span style={style(selected)} className="mapobject ghost">
          <Sprite id={plots[building].icon} size={110 * scale} />
        </span>
      )}
      <div className="motes" aria-hidden>
        {Array.from({ length: 13 }, (_, i) => (
          <i
            key={i}
            style={{ left: ((i * 61) % 97) + '%', top: ((i * 31) % 95) + '%', animationDelay: -i * 2 + 's' }}
          />
        ))}
      </div>
      <div className="vignette" />
    </div>
  )
}
export function MiniMap({ v, s, setV }: { v: View; s: Game; setV: (v: View) => void }) {
  const x = (v.x / (dx * 49) + 0.5) * 100,
    y = (v.y / (dy * 33) + 0.5) * 100
  return (
    <div className="miniWrap">
      <button
        className="mini"
        aria-label="Navigate world map"
        onClick={(e) => {
          const r = e.currentTarget.getBoundingClientRect()
          setV(
            limit({
              ...v,
              x: ((e.clientX - r.left) / r.width - 0.5) * 49 * dx,
              y: ((e.clientY - r.top) / r.height - 0.5) * dy * 33,
            }),
          )
        }}
      >
        {s.cities.map((c, i) => {
          const p = point(c)
          return (
            <i
              key={i}
              className={'dot ' + (c.owner === 0 ? 'ally' : c.owner === 6 ? 'neutral' : 'rival')}
              style={{ left: (0.5 + p.x / (dx * 49)) * 100 + '%', top: (0.5 + p.y / (dy * 33)) * 100 + '%' }}
            />
          )
        })}
        <span
          style={{
            left: x + '%',
            top: y + '%',
            width: (v.w / v.z / (dx * 49)) * 100 + '%',
            height: (v.h / v.z / (dy * 33)) * 100 + '%',
          }}
        />
      </button>
    </div>
  )
}
