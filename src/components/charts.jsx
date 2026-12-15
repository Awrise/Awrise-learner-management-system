import { useState } from 'react'
import { cx } from './ui.jsx'
import { fmtValue, evalMeasure, measureById } from '../lib/metrics.js'
import { fmtMonth } from '../lib/format.js'

// Brand-derived categorical order. Colour follows the label, never its rank.
export const CAT = ['#1f6fb2', '#d08a35', '#0e2340', '#2e7d4f', '#8e5ba8', '#4f9d9a', '#b5432f', '#7a8494']
const MAIN = '#1f6fb2'
const GRID = '#e9dfcf'
const INK = '#5d6b80'

const labelFor = (l) => (/^\d{4}-\d{2}$/.test(l) ? fmtMonth(l) : l)
const niceMax = (v) => {
  if (v <= 0) return 1
  const p = Math.pow(10, Math.floor(Math.log10(v)))
  const n = v / p
  return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 5 ? 5 : 10) * p
}

export function BarList({ data, unit }) {
  const max = Math.max(...data.map((d) => d.value), 1)
  return (
    <ul className="space-y-2.5">
      {data.map((d) => (
        <li key={d.label} className="group" title={`${labelFor(d.label)}: ${fmtValue(unit, d.value)}`}>
          <div className="mb-1 flex justify-between gap-3 text-xs">
            <span className="truncate font-medium">{labelFor(d.label)}</span>
            <span className="font-bold tabular-nums">{fmtValue(unit, d.value)}</span>
          </div>
          <div className="h-2.5 rounded-full bg-navy/8">
            <div className="h-full rounded-r-full rounded-l-sm transition-opacity group-hover:opacity-80" style={{ width: `${(d.value / max) * 100}%`, background: MAIN }} />
          </div>
        </li>
      ))}
    </ul>
  )
}

export function Columns({ data, unit }) {
  const [hover, setHover] = useState(null)
  const W = 520, H = 220, pl = 40, pb = 46, pt = 14
  const max = niceMax(Math.max(...data.map((d) => d.value), 1))
  const bw = (W - pl) / data.length
  const ticks = [0, 0.5, 1].map((t) => t * max)
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Column chart">
      {ticks.map((t) => {
        const y = H - pb - (t / max) * (H - pb - pt)
        return (
          <g key={t}>
            <line x1={pl} x2={W} y1={y} y2={y} stroke={GRID} strokeWidth="1" />
            <text x={pl - 6} y={y + 4} textAnchor="end" fontSize="10" fill={INK}>{fmtValue(unit, t)}</text>
          </g>
        )
      })}
      {data.map((d, i) => {
        const h = (d.value / max) * (H - pb - pt)
        const x = pl + i * bw + bw * 0.22
        const w = bw * 0.56
        const lbl = labelFor(d.label).split(' · ')[0]
        return (
          <g key={d.label} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <rect x={pl + i * bw} y={pt} width={bw} height={H - pb - pt} fill="transparent" />
            <path d={`M${x},${H - pb} V${H - pb - h + 4} Q${x},${H - pb - h} ${x + 4},${H - pb - h} H${x + w - 4} Q${x + w},${H - pb - h} ${x + w},${H - pb - h + 4} V${H - pb} Z`} fill={MAIN} opacity={hover === null || hover === i ? 1 : 0.55} />
            <text x={x + w / 2} y={H - pb - h - 5} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0e2340">{fmtValue(unit, d.value)}</text>
            <text x={x + w / 2} y={H - pb + 15} textAnchor="middle" fontSize="10" fill={INK}>{lbl.length > 16 ? lbl.slice(0, 15) + '…' : lbl}</text>
            <title>{`${lbl}: ${fmtValue(unit, d.value)}`}</title>
          </g>
        )
      })}
    </svg>
  )
}

export function Donut({ data, unit }) {
  const [hover, setHover] = useState(null)
  const items = data.slice(0, 8)
  const total = items.reduce((a, b) => a + b.value, 0) || 1
  const R = 52, C = 2 * Math.PI * R
  let acc = 0
  return (
    <div className="flex flex-wrap items-center gap-6">
      <svg viewBox="0 0 140 140" className="h-36 w-36 shrink-0 -rotate-90" role="img" aria-label="Donut chart">
        {items.map((d, i) => {
          const len = (d.value / total) * C
          const el = (
            <circle key={d.label} cx="70" cy="70" r={R} fill="none" stroke={CAT[i % CAT.length]} strokeWidth="20" strokeDasharray={`${Math.max(len - 2, 0)} ${C}`} strokeDashoffset={-acc} opacity={hover === null || hover === i ? 1 : 0.5} onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
              <title>{`${labelFor(d.label)}: ${fmtValue(unit, d.value)} (${Math.round((d.value / total) * 100)}%)`}</title>
            </circle>
          )
          acc += len
          return el
        })}
      </svg>
      <ul className="min-w-[10rem] flex-1 space-y-1.5 text-xs">
        {items.map((d, i) => (
          <li key={d.label} className="flex items-center justify-between gap-3" onMouseEnter={() => setHover(i)} onMouseLeave={() => setHover(null)}>
            <span className="flex items-center gap-2"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: CAT[i % CAT.length] }} />{labelFor(d.label)}</span>
            <span className="font-bold tabular-nums">{fmtValue(unit, d.value)} <span className="font-normal text-mute">· {Math.round((d.value / total) * 100)}%</span></span>
          </li>
        ))}
      </ul>
    </div>
  )
}

export function LineChart({ data, unit }) {
  const [hover, setHover] = useState(null)
  const W = 520, H = 220, pl = 40, pb = 34, pt = 16, pr = 14
  const max = niceMax(Math.max(...data.map((d) => d.value), 1))
  const step = data.length > 1 ? (W - pl - pr) / (data.length - 1) : 0
  const pts = data.map((d, i) => [pl + i * step + (data.length === 1 ? (W - pl - pr) / 2 : 0), H - pb - (d.value / max) * (H - pb - pt)])
  const path = pts.map((p, i) => `${i ? 'L' : 'M'}${p[0]},${p[1]}`).join(' ')
  return (
    <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="Line chart" onMouseLeave={() => setHover(null)}>
      {[0, 0.5, 1].map((t) => {
        const y = H - pb - t * (H - pb - pt)
        return (
          <g key={t}>
            <line x1={pl} x2={W - pr} y1={y} y2={y} stroke={GRID} />
            <text x={pl - 6} y={y + 4} textAnchor="end" fontSize="10" fill={INK}>{fmtValue(unit, t * max)}</text>
          </g>
        )
      })}
      <path d={path} fill="none" stroke={MAIN} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      {pts.map((p, i) => (
        <g key={i} onMouseEnter={() => setHover(i)}>
          <rect x={p[0] - Math.max(step / 2, 10)} y={pt} width={Math.max(step, 20)} height={H - pb - pt} fill="transparent" />
          <circle cx={p[0]} cy={p[1]} r={hover === i ? 5 : 4} fill={MAIN} stroke="#fff" strokeWidth="2" />
          <text x={p[0]} y={H - pb + 16} textAnchor="middle" fontSize="10" fill={INK}>{labelFor(data[i].label)}</text>
          {(hover === i || data.length <= 4) && <text x={p[0]} y={p[1] - 10} textAnchor="middle" fontSize="11" fontWeight="700" fill="#0e2340">{fmtValue(unit, data[i].value)}</text>}
          <title>{`${labelFor(data[i].label)}: ${fmtValue(unit, data[i].value)}`}</title>
        </g>
      ))}
    </svg>
  )
}

export function DataTable({ data, unit, dim }) {
  return (
    <table className="w-full text-left text-sm">
      <thead><tr className="text-xs text-mute"><th className="border-b border-line py-2 font-semibold">{dim || 'Measure'}</th><th className="border-b border-line py-2 text-right font-semibold">Value</th></tr></thead>
      <tbody>
        {data.map((d) => (
          <tr key={d.label}><td className="border-b border-line/60 py-2">{labelFor(d.label)}</td><td className="border-b border-line/60 py-2 text-right font-bold tabular-nums">{fmtValue(unit, d.value)}</td></tr>
        ))}
      </tbody>
    </table>
  )
}

// One report visual: a measure, optionally broken down by a dimension, drawn as a chart.
export function Visual({ spec, tables, asTable }) {
  const m = measureById(spec.measure)
  if (!m) return null
  const data = evalMeasure(tables, spec.measure, spec.dim)
  if (!data.length) return <p className="py-6 text-center text-sm text-mute">No data yet for this measure.</p>
  const chart = asTable || !spec.dim ? 'table' : spec.chart
  if (chart === 'table') return <DataTable data={data} unit={m.unit} dim={spec.dim} />
  const Comp = { bar: BarList, column: Columns, donut: Donut, line: LineChart }[chart] || BarList
  return <Comp data={data} unit={m.unit} />
}

export function Sparkbar({ value, className }) {
  return <div className={cx('h-1.5 rounded-full bg-navy/8', className)}><div className="h-full rounded-full bg-globe" style={{ width: `${value}%` }} /></div>
}
