import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { Button, Card, PageHeader, Progress, useToast } from '../../components/ui.jsx'
import { ComposeModal } from '../../components/ComposeForm.jsx'
import PowerBIModal from '../../components/PowerBIModal.jsx'
import { useStore } from '../../store.jsx'
import { activeLearners, completionPct, dueSoon, pipeline, userName } from '../../lib/selectors.js'
import { fmtDate, fmtDateTime, fmtNum, fmtR, TODAY } from '../../lib/format.js'

function Tile({ value, label, sub, subTone, to }) {
  const inner = (
    <Card className="h-full !p-4 transition-shadow hover:shadow-md">
      <div className="text-3xl font-extrabold tracking-tight">{value}</div>
      <div className="mt-0.5 text-xs text-mute">{label}</div>
      <div className={`mt-1 text-xs font-bold ${subTone === 'ok' ? 'text-ok' : subTone === 'ochre' ? 'text-[#8a5a14]' : 'text-globe'}`}>{sub}</div>
    </Card>
  )
  return to ? <Link to={to}>{inner}</Link> : inner
}

export default function Overview() {
  const { state, fund, runRules } = useStore()
  const nav = useNavigate()
  const toast = useToast()
  const [pbi, setPbi] = useState(false)
  const [compose, setCompose] = useState(false)

  const act = activeLearners(state)
  const joinedThisMonth = act.filter((l) => l.joined.startsWith(TODAY.slice(0, 7))).length
  const pipe = pipeline(state)
  const heldThisMonth = state.sessions.filter((x) => !x.scheduled && x.date.startsWith(TODAY.slice(0, 7))).length
  const activeMentors = new Set(state.sessions.filter((x) => !x.scheduled && x.date.startsWith(TODAY.slice(0, 7))).map((x) => x.mentorId)).size
  const reviewCount = state.bursaries.filter((b) => b.status === 'review').length
  const overflow = fund.remaining < Math.max(0, ...state.bursaries.filter((b) => b.status === 'review').map((b) => b.amount))
  const openFlags = state.flags.filter((f) => f.status === 'open')
  const due = dueSoon(state, 2)
  const hosts = new Set(state.opportunities.filter((o) => o.status !== 'draft').map((o) => o.employer)).size
  const learnershipsOpen = state.opportunities.filter((o) => o.type === 'learnership' && o.status === 'open').length
  const steps = [
    ['Received', pipe.received, 'bg-globe'], ['Shortlisted', pipe.shortlisted, 'bg-globe'],
    ['Accepted', pipe.accepted, 'bg-ochre'], ['Placed with employer', pipe.placed, 'bg-ok'],
  ]

  const todo = []
  if (reviewCount) todo.push({ n: reviewCount, tone: 'bg-ochre', title: `Bursar${reviewCount === 1 ? 'y' : 'ies'} waiting for a decision`, sub: overflow ? 'One would take the fund past its limit' : 'Documents and fund checked on the next screen', btn: 'Review', go: '/admin/bursaries' })
  openFlags.forEach((f) => todo.push({ n: '⚑', tone: 'bg-bad', title: `${userName(state, f.learnerId)} flagged at risk`, sub: `Raised by mentor ${userName(state, f.mentorId)} · ${fmtDate(f.raised, false)}`, btn: 'Respond', go: '/admin/coaching?tab=flags' }))
  due.forEach(({ a, missing }) => todo.push({ n: missing.length, tone: 'bg-globe', title: `Haven't submitted “${a.title}”`, sub: `Due ${fmtDate(a.due, false)} · auto-reminder goes out ${a.due === TODAY ? 'today' : 'before the deadline'}`, btn: 'See who', go: `/admin/courses?a=${a.id}` }))
  const newApps = pipe.newToReview
  if (newApps) todo.push({ n: newApps, tone: 'bg-navy-2 ring-1 ring-white/30', title: 'Applications waiting for review', sub: 'Shortlist or decline so learners are not left waiting', btn: 'Open', go: '/admin/opportunities' })

  return (
    <>
      <PageHeader title="Programme overview" sub="December 2026 · all cohorts">
        <Button variant="secondary" onClick={() => setPbi(true)}>Export to Power BI</Button>
        <Button variant="primary" onClick={() => setCompose(true)}>New announcement</Button>
      </PageHeader>

      <section className="grid grid-cols-2 gap-3 lg:grid-cols-5" aria-label="Headline numbers">
        <Tile value={act.length} label="Active learners" sub={`+${joinedThisMonth} this month`} subTone="ok" to="/admin/people" />
        <Tile value={state.applications.length} label="Applications" sub={`${pipe.newToReview} new to review`} to="/admin/opportunities" />
        <Tile value={`${completionPct(state)}%`} label="Course completion" sub={`avg across ${state.courses.length} courses`} to="/admin/courses" />
        <Tile value={fmtR(fund.paid)} label="Bursaries paid" sub={`of ${fmtR(fund.total)} fund`} subTone="ochre" to="/admin/bursaries" />
        <Tile value={fmtNum(heldThisMonth)} label="Coaching sessions" sub={`${activeMentors} mentors active`} to="/admin/coaching" />
      </section>

      <div className="mt-5 grid gap-5 lg:grid-cols-[1.15fr_1fr]">
        <section className="rounded-2xl bg-navy p-5 text-white">
          <h2 className="mb-3 text-lg font-extrabold">Needs your decision today</h2>
          {todo.length === 0 && <p className="rounded-xl bg-white/10 p-4 text-sm">Nothing waiting. Well done.</p>}
          <ul className="space-y-2.5">
            {todo.map((t, i) => (
              <li key={i} className="flex items-center gap-3 rounded-xl bg-white/10 p-3">
                <span className={`grid h-9 w-9 shrink-0 place-items-center rounded-lg text-sm font-extrabold ${t.tone}`}>{t.n}</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-sm font-bold">{t.title}</div>
                  <div className="truncate text-xs text-white/70">{t.sub}</div>
                </div>
                <Button size="sm" className="shrink-0 !bg-sand !text-navy hover:!bg-white" onClick={() => nav(t.go)}>{t.btn}</Button>
              </li>
            ))}
          </ul>
          <div className="mt-4 flex items-center justify-between border-t border-white/15 pt-3 text-xs text-white/70">
            <span>Reminder rules check due dates each night.</span>
            <button type="button" className="font-bold text-white underline-offset-2 hover:underline" onClick={() => { const n = runRules(); toast(n ? `${n} automatic reminder${n === 1 ? '' : 's'} logged. See Notifications › Delivery log.` : 'No rule is due to fire today.', 'info') }}>Run rules now</button>
          </div>
        </section>

        <Card>
          <h2 className="mb-4 text-lg font-extrabold">Application pipeline</h2>
          <ul className="space-y-3">
            {steps.map(([label, n, c]) => (
              <li key={label}>
                <div className="mb-1 flex justify-between text-xs"><span>{label}</span><b className="tabular-nums">{n}</b></div>
                <div className="h-2.5 rounded-full bg-navy/8"><div className={`h-full rounded-full ${c}`} style={{ width: `${(n / Math.max(pipe.received, 1)) * 100}%` }} /></div>
              </li>
            ))}
          </ul>
          <p className="mt-4 border-t border-line pt-3 text-xs text-mute">Across {hosts} host employers · {learnershipsOpen} learnerships open</p>
        </Card>
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Bursary fund</h2><Link className="text-xs font-bold text-globe hover:underline" to="/admin/bursaries">Open</Link></div>
          <Progress value={(fund.committed / fund.total) * 100} tone="ochre" />
          <p className="mt-2 text-xs text-mute"><b className="text-navy">{fmtR(fund.committed)}</b> committed of {fmtR(fund.total)} · <b className="text-navy">{fmtR(fund.remaining)}</b> remaining</p>
        </Card>
        <Card>
          <div className="mb-3 flex items-center justify-between"><h2 className="text-lg font-extrabold">Recent activity</h2><Link className="text-xs font-bold text-globe hover:underline" to="/admin/reports?tab=audit">Audit log</Link></div>
          <ul className="space-y-2 text-sm">
            {state.audit.slice(0, 4).map((a) => (
              <li key={a.id} className="flex justify-between gap-3"><span className="truncate"><b>{a.action}</b> <span className="text-mute">{a.detail}</span></span><span className="shrink-0 text-xs text-mute">{fmtDateTime(a.at)}</span></li>
            ))}
          </ul>
        </Card>
      </div>

      {pbi && <PowerBIModal onClose={() => setPbi(false)} />}
      {compose && <ComposeModal onClose={() => setCompose(false)} />}
    </>
  )
}
