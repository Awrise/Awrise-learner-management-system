import { useMemo, useState } from 'react'
import JSZip from 'jszip'
import { Button, Check, Modal, Chip, useToast } from './ui.jsx'
import { useStore } from '../store.jsx'
import { buildDatasets } from '../lib/datasets.js'
import { MEASURES } from '../lib/metrics.js'
import { toCSV, download } from '../lib/csv.js'
import { TODAY } from '../lib/format.js'

const DESCRIBE = {
  Learners: 'One row per learner, with cohort, mentor and completion',
  Cohorts: 'Cohort list with learner counts',
  Mentors: 'Mentor list with mentee counts',
  Opportunities: 'Internships and learnerships',
  Applications: 'One row per application, with status and placement dates',
  Bursaries: 'One row per bursary, with requested, approved and paid amounts',
  CoachingSessions: 'One row per coaching session, with attendance',
  Assignments: 'Assignments and assessments with due dates',
  Submissions: 'One row per learner per assignment, with status and mark',
  NotificationLog: 'Every notification sent and its delivery status',
}

const README = (names) => `AWRISE LMS - Power BI export
Exported: ${TODAY} (prototype sample data)

HOW TO USE IN POWER BI DESKTOP
1. Open Power BI Desktop > Get data > Text/CSV (or Get data > Folder and point at the unzipped folder).
2. Load the tables you want: ${names.join(', ')}.
3. In Model view, relate tables on their ID or name columns, for example
   Learners[LearnerID] -> Applications[LearnerID], Bursaries[LearnerID], CoachingSessions[LearnerID], Submissions[LearnerID]
   Opportunities[OpportunityID] -> Applications[OpportunityID]
   Assignments[AssignmentID] -> Submissions[AssignmentID]
4. metrics.json lists the measures and report visuals defined in the AWRISE report builder, so they can be
   recreated as Power BI measures with the same meaning.

NOTE: this is a one-off file export of sample data. A live Power BI connection comes once the back-end and
the learner and mentor portals are feeding real data.
`

export default function PowerBIModal({ onClose }) {
  const { state } = useStore()
  const toast = useToast()
  const tables = useMemo(() => buildDatasets(state), [state])
  const names = Object.keys(tables)
  const [sel, setSel] = useState(() => new Set(names))
  const [withMetrics, setWithMetrics] = useState(true)
  const [busy, setBusy] = useState(false)

  const toggle = (n) => setSel((s) => { const x = new Set(s); x.has(n) ? x.delete(n) : x.add(n); return x })

  const run = async () => {
    setBusy(true)
    try {
      const zip = new JSZip()
      const picked = names.filter((n) => sel.has(n))
      picked.forEach((n) => zip.file(`${n}.csv`, '﻿' + toCSV(tables[n])))
      zip.file('README.txt', README(picked))
      if (withMetrics) {
        zip.file('metrics.json', JSON.stringify({
          exported: TODAY,
          measures: MEASURES.map((m) => ({ id: m.id, name: m.name, table: m.table, aggregation: m.agg, field: m.field || null, unit: m.unit, breakdowns: m.dims, definition: m.desc })),
          visuals: state.visuals.map((v) => ({ title: v.title, measure: v.measure, breakdown: v.dim || null, chart: v.chart })),
        }, null, 2))
      }
      const blob = await zip.generateAsync({ type: 'blob' })
      download(`awrise-powerbi-export-${TODAY}.zip`, blob)
      toast(`Downloaded ${picked.length} tables${withMetrics ? ' and metrics.json' : ''}. See README.txt inside for the Power BI steps.`)
      onClose()
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      title="Export to Power BI"
      onClose={onClose}
      wide
      footer={<>
        <Button onClick={onClose}>Cancel</Button>
        <Button variant="primary" disabled={!sel.size || busy} onClick={run}>{busy ? 'Preparing…' : `Download ${sel.size} table${sel.size === 1 ? '' : 's'} for Power BI`}</Button>
      </>}
    >
      <p className="text-sm text-mute">
        Pick the tables to send to Power BI. Each becomes a clean CSV you can load with <b className="text-navy">Get data</b> in Power BI Desktop. This works on the sample data today; a live connection comes once the other portals are producing real data.
      </p>
      <div className="flex items-center justify-between">
        <Check label="Select all" checked={sel.size === names.length} onChange={(e) => setSel(new Set(e.target.checked ? names : []))} />
        <Chip tone="ochre">Sample data</Chip>
      </div>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {names.map((n) => (
          <li key={n} className="flex items-start gap-3 px-4 py-3">
            <input id={`pbi-${n}`} type="checkbox" className="mt-1 h-4 w-4 accent-globe" checked={sel.has(n)} onChange={() => toggle(n)} />
            <label htmlFor={`pbi-${n}`} className="flex-1 cursor-pointer">
              <div className="text-sm font-bold">{n}</div>
              <div className="text-xs text-mute">{DESCRIBE[n]}</div>
            </label>
            <span className="text-xs tabular-nums text-mute">{tables[n].length} rows</span>
          </li>
        ))}
      </ul>
      <Check label={`Include metrics.json (${MEASURES.length} measures and ${state.visuals.length} report visuals, so they can be rebuilt in Power BI)`} checked={withMetrics} onChange={(e) => setWithMetrics(e.target.checked)} />
      <div className="rounded-xl border border-dashed border-line bg-sand p-4 text-sm">
        <div className="font-bold">Publish straight to a Power BI workspace</div>
        <p className="mt-0.5 text-xs text-mute">Needs the back-end and live data first. Not available in the prototype.</p>
        <Button size="sm" className="mt-2" disabled>Connect workspace</Button>
      </div>
    </Modal>
  )
}
