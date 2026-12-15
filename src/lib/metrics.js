// The metric library: named measures that can be broken down by a dimension.
// Each measure reads one flat table from datasets.js, so the same definitions
// can later be recreated as measures in Power BI.
const eq = (f, v) => (r) => r[f] === v

export const MEASURES = [
  { id: 'active_learners', name: 'Active learners', table: 'Learners', agg: 'count', filter: eq('Status', 'Active'), unit: 'count', dims: ['Cohort', 'Mentor', 'JoinedMonth'], desc: 'Learners with an active account.' },
  { id: 'course_completion', name: 'Average course completion', table: 'Learners', agg: 'avg', field: 'CourseCompletionPct', filter: eq('Status', 'Active'), unit: 'pct', dims: ['Cohort', 'Mentor'], desc: 'Average progress across the courses each active learner is enrolled in.' },
  { id: 'applications', name: 'Applications received', table: 'Applications', agg: 'count', unit: 'count', dims: ['Status', 'Type', 'Employer', 'Opportunity', 'Cohort', 'AppliedMonth'], desc: 'Internship and learnership applications.' },
  { id: 'placements', name: 'Learners placed', table: 'Applications', agg: 'count', filter: eq('Status', 'Placed'), unit: 'count', dims: ['Employer', 'Type', 'Cohort'], desc: 'Applications that ended in a placement with a host employer.' },
  { id: 'bursary_requested', name: 'Bursary amount requested', table: 'Bursaries', agg: 'sum', field: 'RequestedAmount', unit: 'money', dims: ['Type', 'Status', 'Cohort', 'AppliedMonth'], desc: 'Total rand value requested across bursary applications.' },
  { id: 'bursary_paid', name: 'Bursary paid out', table: 'Bursaries', agg: 'sum', field: 'PaidAmount', unit: 'money', dims: ['Type', 'Cohort', 'AppliedMonth'], desc: 'Rand value already disbursed to learners.' },
  { id: 'bursary_count', name: 'Bursary applications', table: 'Bursaries', agg: 'count', unit: 'count', dims: ['Type', 'Status', 'Cohort'], desc: 'Number of bursary applications.' },
  { id: 'sessions_logged', name: 'Coaching sessions held', table: 'CoachingSessions', agg: 'count', filter: (r) => r.Attendance !== 'Scheduled', unit: 'count', dims: ['Mentor', 'Cohort', 'Month', 'Topic', 'Attendance'], desc: 'Coaching sessions that took place or were missed (not future bookings).' },
  { id: 'attendance', name: 'Coaching attendance rate', table: 'CoachingSessions', agg: 'avg', field: 'AttendedPct', filter: (r) => r.Attendance !== 'Scheduled', unit: 'pct', dims: ['Mentor', 'Cohort', 'Month'], desc: 'Share of held sessions the learner attended.' },
  { id: 'submission_rate', name: 'Submission rate', table: 'Submissions', agg: 'avg', field: 'SubmittedPct', filter: (r) => r.Status !== 'Pending', unit: 'pct', dims: ['Assignment', 'Course', 'Cohort'], desc: 'Share of learners who handed in work, among those it has fallen due for.' },
  { id: 'avg_mark', name: 'Average mark', table: 'Submissions', agg: 'avg', field: 'MarkPct', filter: (r) => r.MarkPct !== '', unit: 'pct', dims: ['Assignment', 'Course', 'Cohort'], desc: 'Average mark as a percentage of the maximum.' },
]

export const measureById = (id) => MEASURES.find((m) => m.id === id)

export const CHARTS = [
  { id: 'bar', label: 'Bars' },
  { id: 'column', label: 'Columns' },
  { id: 'donut', label: 'Donut' },
  { id: 'line', label: 'Line' },
  { id: 'table', label: 'Table' },
]

const isMonthDim = (d) => /Month$/.test(d)

export function evalMeasure(tables, measureId, dim) {
  const m = measureById(measureId)
  if (!m) return []
  const rows = (tables[m.table] || []).filter(m.filter || (() => true))
  const calc = (rs) => {
    if (m.agg === 'count') return rs.length
    const vals = rs.map((r) => Number(r[m.field])).filter((x) => !Number.isNaN(x))
    if (!vals.length) return 0
    const sum = vals.reduce((a, b) => a + b, 0)
    return m.agg === 'sum' ? sum : Math.round((sum / vals.length) * 10) / 10
  }
  if (!dim) return [{ label: 'Total', value: calc(rows) }]
  const groups = new Map()
  rows.forEach((r) => {
    const k = String(r[dim] ?? '–')
    if (!groups.has(k)) groups.set(k, [])
    groups.get(k).push(r)
  })
  const out = [...groups].map(([label, rs]) => ({ label, value: calc(rs) }))
  return isMonthDim(dim) ? out.sort((a, b) => (a.label < b.label ? -1 : 1)) : out.sort((a, b) => b.value - a.value)
}

export const defaultChart = (dim) => (!dim ? 'table' : isMonthDim(dim) ? 'line' : 'bar')

export function fmtValue(unit, v) {
  if (unit === 'money') return 'R' + Math.round(v).toLocaleString('en-ZA').replace(/ /g, ' ')
  if (unit === 'pct') return `${Math.round(v)}%`
  return Math.round(v).toLocaleString('en-ZA')
}

export const PACKS = [
  {
    id: 'funder', name: 'Funder summary', blurb: 'Headline picture for funders: learners, completion, spend and placements.',
    visuals: [
      { title: 'Active learners by cohort', measure: 'active_learners', dim: 'Cohort', chart: 'column' },
      { title: 'Course completion by cohort', measure: 'course_completion', dim: 'Cohort', chart: 'bar' },
      { title: 'Bursary paid out by type', measure: 'bursary_paid', dim: 'Type', chart: 'donut' },
      { title: 'Applications by status', measure: 'applications', dim: 'Status', chart: 'bar' },
      { title: 'Coaching sessions per month', measure: 'sessions_logged', dim: 'Month', chart: 'line' },
    ],
  },
  {
    id: 'employer', name: 'Host employer report', blurb: 'Applications and placements by employer and opportunity type.',
    visuals: [
      { title: 'Applications by employer', measure: 'applications', dim: 'Employer', chart: 'bar' },
      { title: 'Internships vs learnerships', measure: 'applications', dim: 'Type', chart: 'donut' },
      { title: 'Learners placed by employer', measure: 'placements', dim: 'Employer', chart: 'bar' },
    ],
  },
  {
    id: 'bursary', name: 'Bursary report', blurb: 'Where the fund is going, by type and stage.',
    visuals: [
      { title: 'Amount requested by status', measure: 'bursary_requested', dim: 'Status', chart: 'bar' },
      { title: 'Paid out by type', measure: 'bursary_paid', dim: 'Type', chart: 'donut' },
      { title: 'Applications by type', measure: 'bursary_count', dim: 'Type', chart: 'column' },
    ],
  },
  {
    id: 'coaching', name: 'Coaching report', blurb: 'Mentor activity, attendance and topics.',
    visuals: [
      { title: 'Sessions held by mentor', measure: 'sessions_logged', dim: 'Mentor', chart: 'bar' },
      { title: 'Attendance rate by mentor', measure: 'attendance', dim: 'Mentor', chart: 'bar' },
      { title: 'What sessions are about', measure: 'sessions_logged', dim: 'Topic', chart: 'donut' },
    ],
  },
  {
    id: 'learning', name: 'Learning progress', blurb: 'Completion, submissions and marks.',
    visuals: [
      { title: 'Submission rate by assignment', measure: 'submission_rate', dim: 'Assignment', chart: 'bar' },
      { title: 'Average mark by course', measure: 'avg_mark', dim: 'Course', chart: 'bar' },
      { title: 'Course completion by mentor', measure: 'course_completion', dim: 'Mentor', chart: 'column' },
    ],
  },
]
