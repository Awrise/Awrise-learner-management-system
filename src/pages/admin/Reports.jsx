import { useMemo, useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, Card, Chip, Empty, Field, Input, PageHeader, Select, TableWrap, Tabs, Td, Th, useToast } from '../../components/ui.jsx'
import { Visual } from '../../components/charts.jsx'
import PowerBIModal from '../../components/PowerBIModal.jsx'
import { useStore } from '../../store.jsx'
import { buildDatasets } from '../../lib/datasets.js'
import { CHARTS, MEASURES, PACKS, defaultChart, evalMeasure, fmtValue, measureById } from '../../lib/metrics.js'
import { fmtDateTime } from '../../lib/format.js'

function Builder({ tables }) {
  const { addVisual } = useStore()
  const toast = useToast()
  const [measure, setMeasure] = useState('active_learners')
  const [dim, setDim] = useState('Cohort')
  const [chart, setChart] = useState('column')
  const [title, setTitle] = useState('')
  const m = measureById(measure)
  const autoTitle = `${m.name}${dim ? ' by ' + dim.replace(/([A-Z])/g, ' $1').trim().toLowerCase() : ''}`

  const pickMeasure = (id) => {
    const nm = measureById(id)
    const d = nm.dims.includes(dim) ? dim : nm.dims[0]
    setMeasure(id); setDim(d); setChart(defaultChart(d))
  }
  const pickDim = (d) => { setDim(d); setChart(defaultChart(d)) }
  const spec = { measure, dim: dim || null, chart }

  return (
    <Card>
      <h2 className="text-lg font-extrabold">Build a visual</h2>
      <p className="text-xs text-mute">Choose what to measure and how to split it. The picture updates as you go.</p>
      <div className="mt-4 grid gap-5 lg:grid-cols-[18rem_1fr]">
        <div className="space-y-3">
          <Field label="Measure">{(id) => <Select id={id} value={measure} onChange={(e) => pickMeasure(e.target.value)}>{MEASURES.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</Select>}</Field>
          <Field label="Split by">{(id) => <Select id={id} value={dim} onChange={(e) => pickDim(e.target.value)}><option value="">Total only</option>{m.dims.map((d) => <option key={d} value={d}>{d.replace(/([A-Z])/g, ' $1').trim()}</option>)}</Select>}</Field>
          <Field label="Chart">{(id) => <Select id={id} value={chart} onChange={(e) => setChart(e.target.value)} disabled={!dim}>{CHARTS.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}</Select>}</Field>
          <Field label="Title">{(id) => <Input id={id} value={title} placeholder={autoTitle} onChange={(e) => setTitle(e.target.value)} />}</Field>
          <Button variant="primary" className="w-full" onClick={() => { addVisual({ ...spec, title: title.trim() || autoTitle }); setTitle(''); toast('Added to your report below.') }}>Add to my report</Button>
          <p className="text-xs text-mute">{m.desc}</p>
        </div>
        <div className="min-w-0 rounded-xl border border-dashed border-line bg-sand/50 p-4">
          <div className="mb-3 text-sm font-bold">{title.trim() || autoTitle}</div>
          <Visual spec={spec} tables={tables} />
        </div>
      </div>
    </Card>
  )
}

function ExcelPdfBand() {
  return (
    <div className="my-6 flex flex-col items-center gap-2 rounded-2xl border border-dashed border-line bg-white/70 px-5 py-6 text-center">
      <div className="flex flex-wrap justify-center gap-3">
        <Button disabled>Export to Excel / PDF</Button>
      </div>
      <p className="max-w-xl text-xs text-mute">Not switched on yet. Excel and PDF reports depend on the learner and mentor portals feeding in real data, so this one waits for those. This admin portal only manages everything centrally. <b className="text-navy">Export to Power BI</b> (top right) already works on the sample data.</p>
    </div>
  )
}

export default function Reports() {
  const { state, removeVisual, addPack, clearVisuals } = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'visuals'
  const setTab = (t) => setParams(t === 'visuals' ? {} : { tab: t })
  const [pbi, setPbi] = useState(false)
  const [tableView, setTableView] = useState({})
  const [actorF, setActorF] = useState('')
  const toast = useToast()
  const tables = useMemo(() => buildDatasets(state), [state])
  const audit = state.audit.filter((a) => !actorF || `${a.actor} ${a.action} ${a.detail}`.toLowerCase().includes(actorF.toLowerCase()))

  return (
    <>
      <PageHeader title="Reports" sub="Build visuals from the programme's data, then send it all to Power BI">
        <Button variant="primary" onClick={() => setPbi(true)}>Export to Power BI</Button>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'visuals', label: 'Visuals', count: state.visuals.length }, { value: 'metrics', label: 'Metric library', count: MEASURES.length }, { value: 'audit', label: 'Audit log', count: state.audit.length }]} />

      {tab === 'visuals' && (
        <>
          <section aria-label="Ready-made report packs" className="mb-6">
            <h2 className="mb-2 text-sm font-extrabold">Start from a ready-made pack</h2>
            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
              {PACKS.map((p) => (
                <Card key={p.id} className="flex flex-col !p-4">
                  <div className="text-sm font-bold">{p.name}</div>
                  <p className="mt-0.5 flex-1 text-xs text-mute">{p.blurb}</p>
                  <Button size="sm" className="mt-3" onClick={() => { addPack(p.id); toast(`${p.visuals.length} visuals from “${p.name}” added.`) }}>Add {p.visuals.length} visuals</Button>
                </Card>
              ))}
            </div>
          </section>

          <Builder tables={tables} />
          <ExcelPdfBand />

          <section aria-label="My report">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-lg font-extrabold">My report</h2>
              {state.visuals.length > 0 && <Button size="sm" variant="ghost" className="!text-bad" onClick={() => { if (confirm('Remove all visuals from your report?')) clearVisuals() }}>Clear all</Button>}
            </div>
            {state.visuals.length === 0 ? <Empty>Your report is empty. Add a pack above or build a visual.</Empty> : (
              <div className="grid gap-4 lg:grid-cols-2">
                {state.visuals.map((v) => (
                  <Card key={v.id}>
                    <div className="mb-3 flex items-start justify-between gap-3">
                      <div><h3 className="text-sm font-extrabold">{v.title}</h3><p className="text-xs text-mute">{measureById(v.measure)?.name}{v.dim ? ` · by ${v.dim}` : ''}</p></div>
                      <div className="flex shrink-0 gap-1">
                        {v.dim && <Button size="sm" variant="ghost" onClick={() => setTableView({ ...tableView, [v.id]: !tableView[v.id] })}>{tableView[v.id] ? 'Chart' : 'Table'}</Button>}
                        <Button size="sm" variant="ghost" className="!text-bad" aria-label={`Remove ${v.title}`} onClick={() => removeVisual(v.id)}>Remove</Button>
                      </div>
                    </div>
                    <Visual spec={v} tables={tables} asTable={tableView[v.id]} />
                  </Card>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      {tab === 'metrics' && (
        <>
          <p className="mb-4 max-w-3xl text-sm text-mute">Every number in the portal comes from one of these measures, so a figure means the same thing on the dashboard, in a visual and in Power BI. These definitions travel with the Power BI export as <code className="rounded bg-navy/5 px-1">metrics.json</code>.</p>
          <TableWrap>
            <thead><tr><Th>Measure</Th><Th>Current value</Th><Th>What it means</Th><Th>Can be split by</Th></tr></thead>
            <tbody>{MEASURES.map((m) => {
              const total = evalMeasure(tables, m.id)[0]?.value ?? 0
              return (
                <tr key={m.id}>
                  <Td><div className="font-bold">{m.name}</div><div className="text-xs text-mute">from {m.table}</div></Td>
                  <Td className="text-lg font-extrabold tabular-nums">{fmtValue(m.unit, total)}</Td>
                  <Td className="max-w-xs text-xs">{m.desc}</Td>
                  <Td><div className="flex flex-wrap gap-1">{m.dims.map((d) => <Chip key={d}>{d}</Chip>)}</div></Td>
                </tr>
              )
            })}</tbody>
          </TableWrap>
        </>
      )}

      {tab === 'audit' && (
        <>
          <div className="mb-4 max-w-sm"><Input aria-label="Search the audit log" placeholder="Search who, what or when" value={actorF} onChange={(e) => setActorF(e.target.value)} /></div>
          {audit.length === 0 ? <Empty>Nothing matches.</Empty> : (
            <TableWrap>
              <thead><tr><Th>When</Th><Th>Who</Th><Th>Action</Th><Th>Detail</Th></tr></thead>
              <tbody>{audit.map((a) => <tr key={a.id}><Td className="whitespace-nowrap text-xs">{fmtDateTime(a.at)}</Td><Td className="font-semibold">{a.actor}</Td><Td>{a.action}</Td><Td className="text-xs text-mute">{a.detail}</Td></tr>)}</tbody>
            </TableWrap>
          )}
        </>
      )}
      {pbi && <PowerBIModal onClose={() => setPbi(false)} />}
    </>
  )
}
