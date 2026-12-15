import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, Card, Chip, Empty, Field, Input, Modal, PageHeader, Pills, Select, StatusChip, TableWrap, Tabs, Td, Textarea, Th, useToast } from '../../components/ui.jsx'
import { useStore } from '../../store.jsx'
import { activeLearners, cohortName, lastSessionDate, userName } from '../../lib/selectors.js'
import { daysBetween, fmtDate, TODAY } from '../../lib/format.js'

function RespondModal({ flag, onClose }) {
  const { state, respondFlag } = useStore()
  const toast = useToast()
  const [text, setText] = useState(flag.response)
  const done = (st) => { respondFlag(flag.id, st, text.trim()); toast(st === 'resolved' ? 'Flag resolved. The mentor was told.' : 'Acknowledged. The mentor was told.'); onClose() }
  return (
    <Modal title="Respond to at-risk flag" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button disabled={!text.trim()} onClick={() => done('acknowledged')}>Acknowledge, keep open</Button><Button variant="success" disabled={!text.trim()} onClick={() => done('resolved')}>Mark resolved</Button></>}>
      <div className="rounded-xl bg-sand p-3 text-sm"><b>{userName(state, flag.learnerId)}</b> · flagged by {userName(state, flag.mentorId)} on {fmtDate(flag.raised)}<p className="mt-1 text-mute">{flag.reason}</p></div>
      <Field label="Your response and next step" hint="The mentor receives this as a notification.">{(id) => <Textarea id={id} rows={4} value={text} onChange={(e) => setText(e.target.value)} />}</Field>
    </Modal>
  )
}

export default function Coaching() {
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') || 'sessions'
  const setTab = (t) => setParams({ tab: t })
  const [mentor, setMentor] = useState('all')
  const [q, setQ] = useState('')
  const [from, setFrom] = useState('')
  const [to, setTo] = useState('')
  const [fstat, setFstat] = useState('open')
  const [respond, setRespond] = useState(null)
  const mentors = state.users.filter((u) => u.role === 'mentor')
  const learner = (id) => state.users.find((u) => u.id === id)

  const sessions = state.sessions.filter((s) =>
    (mentor === 'all' || s.mentorId === mentor) && (!from || s.date >= from) && (!to || s.date <= to) &&
    (!q || userName(state, s.learnerId).toLowerCase().includes(q.toLowerCase())))

  const stats = mentors.map((m) => {
    const mine = state.sessions.filter((s) => s.mentorId === m.id && !s.scheduled)
    const month = mine.filter((s) => s.date.startsWith(TODAY.slice(0, 7)))
    const mentees = activeLearners(state).filter((l) => l.mentorId === m.id)
    const stale = mentees.filter((l) => { const d = lastSessionDate(state, l.id); return !d || daysBetween(d, TODAY) > 30 })
    const att = mine.length ? Math.round((mine.filter((s) => s.attended).length / mine.length) * 100) : 0
    return { m, month: month.length, total: mine.length, mentees: mentees.length, stale, att }
  })
  const flags = state.flags.filter((f) => fstat === 'all' || (fstat === 'open' ? f.status !== 'resolved' : f.status === 'resolved'))
  const openFlags = state.flags.filter((f) => f.status !== 'resolved').length

  return (
    <>
      <PageHeader title="Coaching" sub="Every session across every mentor" />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'sessions', label: 'All sessions', count: state.sessions.length }, { value: 'mentors', label: 'Mentor activity' }, { value: 'flags', label: 'At-risk flags', count: openFlags }]} />

      {tab === 'sessions' && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Select aria-label="Mentor" value={mentor} onChange={(e) => setMentor(e.target.value)}><option value="all">All mentors</option>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>
            <Input aria-label="Search mentee" placeholder="Search mentee" value={q} onChange={(e) => setQ(e.target.value)} />
            <Input aria-label="From date" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
            <Input aria-label="To date" type="date" value={to} onChange={(e) => setTo(e.target.value)} />
          </div>
          <p className="mb-2 text-xs text-mute">{sessions.length} sessions</p>
          {sessions.length === 0 ? <Empty>No sessions match.</Empty> : (
            <TableWrap>
              <thead><tr><Th>Date</Th><Th>Mentee</Th><Th>Mentor</Th><Th>Topic</Th><Th>Length</Th><Th>Attendance</Th></tr></thead>
              <tbody>{sessions.slice(0, 100).map((s) => (
                <tr key={s.id}>
                  <Td className="whitespace-nowrap">{fmtDate(s.date)}</Td>
                  <Td><div className="font-bold">{userName(state, s.learnerId)}</div><div className="text-xs text-mute">{cohortName(state, learner(s.learnerId)?.cohortId)}</div></Td>
                  <Td>{userName(state, s.mentorId)}</Td><Td>{s.topic}</Td><Td className="tabular-nums">{s.duration} min</Td>
                  <Td>{s.scheduled ? <Chip tone="blue">Scheduled</Chip> : s.attended ? <Chip tone="green">Attended</Chip> : <Chip tone="red">Did not attend</Chip>}</Td>
                </tr>
              ))}</tbody>
            </TableWrap>
          )}
          {sessions.length > 100 && <p className="mt-2 text-xs text-mute">Showing the latest 100. Narrow the filters to see more.</p>}
        </>
      )}

      {tab === 'mentors' && (
        <div className="grid gap-4 lg:grid-cols-2">
          {stats.map(({ m, month, total, mentees, stale, att }) => (
            <Card key={m.id}>
              <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-extrabold">{m.name}</h3><p className="text-xs text-mute">{mentees} active mentees</p></div>{stale.length > 0 ? <Chip tone="ochre">{stale.length} not seen in 30+ days</Chip> : <Chip tone="green">All mentees seen</Chip>}</div>
              <dl className="mt-4 grid grid-cols-3 gap-3 text-center">
                <div className="rounded-xl bg-sand p-3"><dd className="text-2xl font-extrabold">{month}</dd><dt className="text-xs text-mute">this month</dt></div>
                <div className="rounded-xl bg-sand p-3"><dd className="text-2xl font-extrabold">{total}</dd><dt className="text-xs text-mute">all time</dt></div>
                <div className="rounded-xl bg-sand p-3"><dd className="text-2xl font-extrabold">{att}%</dd><dt className="text-xs text-mute">attendance</dt></div>
              </dl>
              {stale.length > 0 && <div className="mt-3 text-xs"><div className="mb-1 font-semibold">Needs a session</div><div className="flex flex-wrap gap-1.5">{stale.map((l) => { const d = lastSessionDate(state, l.id); return <Chip key={l.id} tone="gray" title={d ? `Last seen ${fmtDate(d)}` : 'Never seen'}>{l.name} · {d ? `${daysBetween(d, TODAY)}d` : 'never'}</Chip> })}</div></div>}
            </Card>
          ))}
        </div>
      )}

      {tab === 'flags' && (
        <>
          <div className="mb-4"><Pills value={fstat} onChange={setFstat} options={[{ value: 'open', label: 'Needs response', count: openFlags }, { value: 'resolved', label: 'Resolved', count: state.flags.length - openFlags }, { value: 'all', label: 'All', count: state.flags.length }]} /></div>
          {flags.length === 0 ? <Empty>No flags here.</Empty> : (
            <ul className="space-y-3">{flags.map((f) => (
              <li key={f.id}><Card className="flex flex-wrap items-start justify-between gap-4">
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2"><b>{userName(state, f.learnerId)}</b><StatusChip status={f.status} /></div>
                  <p className="mt-1 text-sm">{f.reason}</p>
                  <p className="mt-1 text-xs text-mute">Raised by {userName(state, f.mentorId)} · {fmtDate(f.raised)}</p>
                  {f.response && <p className="mt-2 rounded-lg bg-sand p-2.5 text-sm"><b>Response ({fmtDate(f.respondedOn, false)}):</b> {f.response}</p>}
                </div>
                <Button variant={f.status === 'open' ? 'primary' : 'secondary'} onClick={() => setRespond(f)}>{f.status === 'resolved' ? 'View' : 'Respond'}</Button>
              </Card></li>
            ))}</ul>
          )}
        </>
      )}
      {respond && <RespondModal flag={respond} onClose={() => setRespond(null)} />}
    </>
  )
}
