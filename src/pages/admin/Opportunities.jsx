import { useState } from 'react'
import { Button, Chip, Empty, Field, Input, Modal, PageHeader, Pills, Select, StatusChip, TableWrap, Tabs, Td, Textarea, Th, useToast } from '../../components/ui.jsx'
import { useStore } from '../../store.jsx'
import { cohortName, oppOf, userName } from '../../lib/selectors.js'
import { addMonths, daysBetween, fmtDate, fmtR, TODAY } from '../../lib/format.js'

const BLANK = { type: 'internship', title: '', employer: '', location: '', months: 6, stipend: 3000, closing: '', slots: 1, requirements: '', status: 'draft' }

function OppModal({ opp, onClose }) {
  const { state, saveOpportunity } = useStore()
  const toast = useToast()
  const [f, setF] = useState(opp || BLANK)
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const employers = [...new Set(state.opportunities.map((o) => o.employer))]
  const valid = f.title.trim() && f.employer.trim() && f.location.trim() && f.closing
  const save = (status) => {
    saveOpportunity({ ...f, status, months: +f.months, stipend: +f.stipend, slots: +f.slots })
    toast(status === 'open' ? 'Opportunity published. Learners can now apply.' : 'Opportunity saved.')
    onClose()
  }
  return (
    <Modal title={opp ? 'Edit opportunity' : 'New opportunity'} wide onClose={onClose} footer={<>
      <Button onClick={onClose}>Cancel</Button>
      <Button disabled={!valid} onClick={() => save(opp ? f.status : 'draft')}>{opp ? 'Save changes' : 'Save as draft'}</Button>
      {(!opp || f.status === 'draft') && <Button variant="primary" disabled={!valid} onClick={() => save('open')}>Publish</Button>}
    </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Type">{(id) => <Select id={id} value={f.type} onChange={set('type')}><option value="internship">Internship</option><option value="learnership">Learnership</option></Select>}</Field>
        <Field label="Title">{(id) => <Input id={id} value={f.title} onChange={set('title')} />}</Field>
        <Field label="Host employer">{(id) => <><Input id={id} list="employers" value={f.employer} onChange={set('employer')} /><datalist id="employers">{employers.map((e) => <option key={e} value={e} />)}</datalist></>}</Field>
        <Field label="Location">{(id) => <Input id={id} value={f.location} onChange={set('location')} />}</Field>
        <Field label="Duration (months)">{(id) => <Input id={id} type="number" min="1" value={f.months} onChange={set('months')} />}</Field>
        <Field label="Monthly stipend (R)">{(id) => <Input id={id} type="number" min="0" value={f.stipend} onChange={set('stipend')} />}</Field>
        <Field label="Closing date">{(id) => <Input id={id} type="date" value={f.closing} onChange={set('closing')} />}</Field>
        <Field label="Places available">{(id) => <Input id={id} type="number" min="1" value={f.slots} onChange={set('slots')} />}</Field>
      </div>
      <Field label="Requirements">{(id) => <Textarea id={id} rows={3} value={f.requirements} onChange={set('requirements')} />}</Field>
      {f.type === 'learnership' && <p className="rounded-lg bg-[#efe6f7] px-3 py-2 text-xs text-[#5a3a73]"><b>Ask management:</b> does a learnership form need extra details such as NQF level and ID? For now both types share one form.</p>}
    </Modal>
  )
}

function PlaceModal({ app, onClose }) {
  const { state, setAppStatus } = useStore()
  const toast = useToast()
  const o = oppOf(state, app.oppId)
  const [start, setStart] = useState('2027-01-12')
  const end = start ? addMonths(start, o.months) : ''
  return (
    <Modal title="Record placement" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!start} onClick={() => { setAppStatus(app.id, 'placed', { start, end }); toast(`${userName(state, app.learnerId)} placed with ${o.employer}.`); onClose() }}>Confirm placement</Button></>}>
      <p className="text-sm"><b>{userName(state, app.learnerId)}</b> with <b>{o.employer}</b> as <b>{o.title}</b>.</p>
      <Field label="Start date">{(id) => <Input id={id} type="date" value={start} onChange={(e) => setStart(e.target.value)} />}</Field>
      <p className="text-sm text-mute">End date: <b className="text-navy">{end ? fmtDate(end) : '–'}</b> ({o.months} months)</p>
    </Modal>
  )
}

export default function Opportunities() {
  const { state, setOppStatus, setAppStatus } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('applications')
  const [oppFilter, setOppFilter] = useState('all')
  const [stFilter, setStFilter] = useState('all')
  const [typeF, setTypeF] = useState('all')
  const [modal, setModal] = useState(null)

  const apps = state.applications.filter((a) => (oppFilter === 'all' || a.oppId === oppFilter) && (stFilter === 'all' || a.status === stFilter))
  const count = (st) => state.applications.filter((a) => (oppFilter === 'all' || a.oppId === oppFilter) && a.status === st).length
  const learner = (id) => state.users.find((u) => u.id === id)
  const placements = state.applications.filter((a) => a.status === 'placed')
  const opps = state.opportunities.filter((o) => typeF === 'all' || o.type === typeF)
  const move = (a, st, msg) => { setAppStatus(a.id, st); toast(msg, st === 'declined' ? 'info' : 'ok') }

  return (
    <>
      <PageHeader title="Internships & learnerships" sub={`${state.opportunities.filter((o) => o.status === 'open').length} open opportunities · ${state.applications.length} applications`}>
        <Button variant="primary" onClick={() => setModal({ t: 'opp' })}>New opportunity</Button>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'applications', label: 'Applications', count: state.applications.length }, { value: 'opportunities', label: 'Opportunities', count: state.opportunities.length }, { value: 'placements', label: 'Placements', count: placements.length }]} />

      {tab === 'applications' && (
        <>
          <div className="mb-4 space-y-3">
            <Select aria-label="Opportunity" className="max-w-md" value={oppFilter} onChange={(e) => setOppFilter(e.target.value)}>
              <option value="all">All opportunities</option>
              {state.opportunities.filter((o) => o.status !== 'draft').map((o) => <option key={o.id} value={o.id}>{o.title} · {o.employer}</option>)}
            </Select>
            <Pills value={stFilter} onChange={setStFilter} options={[{ value: 'all', label: 'All', count: state.applications.filter((a) => oppFilter === 'all' || a.oppId === oppFilter).length }, ...['received', 'shortlisted', 'accepted', 'placed', 'declined'].map((s) => ({ value: s, label: s[0].toUpperCase() + s.slice(1), count: count(s) }))]} />
          </div>
          {apps.length === 0 ? <Empty>No applications here yet.</Empty> : (
            <TableWrap>
              <thead><tr><Th>Learner</Th><Th>Opportunity</Th><Th>Applied</Th><Th>Status</Th><Th className="text-right">Decision</Th></tr></thead>
              <tbody>
                {apps.map((a) => {
                  const o = oppOf(state, a.oppId); const l = learner(a.learnerId)
                  return (
                    <tr key={a.id}>
                      <Td><div className="font-bold">{l?.name}</div><div className="text-xs text-mute">{cohortName(state, l?.cohortId)}</div></Td>
                      <Td><div>{o?.title}</div><div className="text-xs text-mute">{o?.employer} · {o?.type}</div></Td>
                      <Td className="text-xs">{fmtDate(a.applied)}</Td>
                      <Td><StatusChip status={a.status} />{a.start && <div className="mt-1 text-xs text-mute">{fmtDate(a.start, false)} → {fmtDate(a.end, false)}</div>}</Td>
                      <Td className="whitespace-nowrap text-right">
                        {a.status === 'received' && <><Button size="sm" variant="primary" onClick={() => move(a, 'shortlisted', `${l.name} shortlisted. They have been notified.`)}>Shortlist</Button> <Button size="sm" variant="danger" onClick={() => move(a, 'declined', `${l.name}'s application declined. They have been notified.`)}>Decline</Button></>}
                        {a.status === 'shortlisted' && <><Button size="sm" variant="success" onClick={() => move(a, 'accepted', `${l.name} accepted. They have been notified.`)}>Accept</Button> <Button size="sm" variant="danger" onClick={() => move(a, 'declined', `${l.name}'s application declined.`)}>Decline</Button></>}
                        {a.status === 'accepted' && <Button size="sm" variant="navy" onClick={() => setModal({ t: 'place', a })}>Record placement</Button>}
                        {['placed', 'declined'].includes(a.status) && <Button size="sm" variant="ghost" onClick={() => move(a, 'received', 'Moved back to received.')}>Reopen</Button>}
                      </Td>
                    </tr>
                  )
                })}
              </tbody>
            </TableWrap>
          )}
        </>
      )}

      {tab === 'opportunities' && (
        <>
          <div className="mb-4"><Pills value={typeF} onChange={setTypeF} options={[{ value: 'all', label: 'All' }, { value: 'internship', label: 'Internships' }, { value: 'learnership', label: 'Learnerships' }]} /></div>
          <TableWrap>
            <thead><tr><Th>Opportunity</Th><Th>Host employer</Th><Th>Closes</Th><Th>Applicants</Th><Th>Status</Th><Th className="text-right">Actions</Th></tr></thead>
            <tbody>
              {opps.map((o) => {
                const left = daysBetween(TODAY, o.closing)
                return (
                  <tr key={o.id}>
                    <Td><div className="font-bold">{o.title}</div><div className="text-xs text-mute"><Chip tone={o.type === 'internship' ? 'blue' : 'ochre'} className="mr-1.5">{o.type}</Chip>{o.months} months · {fmtR(o.stipend)}/month</div></Td>
                    <Td><div>{o.employer}</div><div className="text-xs text-mute">{o.location}</div></Td>
                    <Td className={left >= 0 && left <= 5 && o.status === 'open' ? 'font-bold text-bad' : ''}>{fmtDate(o.closing)}{o.status === 'open' && left >= 0 && left <= 5 && <div className="text-xs">{left === 0 ? 'today' : `in ${left} day${left === 1 ? '' : 's'}`}</div>}</Td>
                    <Td className="tabular-nums">{state.applications.filter((a) => a.oppId === o.id).length}<span className="text-xs text-mute"> / {o.slots} places</span></Td>
                    <Td><StatusChip status={o.status} /></Td>
                    <Td className="whitespace-nowrap text-right">
                      <Button size="sm" variant="ghost" onClick={() => setModal({ t: 'opp', o })}>Edit</Button>
                      {o.status === 'draft' && <Button size="sm" variant="primary" onClick={() => { setOppStatus(o.id, 'open'); toast('Published. Learners can now apply.') }}>Publish</Button>}
                      {o.status === 'open' && <Button size="sm" onClick={() => { setOppStatus(o.id, 'closed'); toast('Closed to new applications.') }}>Close</Button>}
                      {o.status === 'closed' && <Button size="sm" onClick={() => { setOppStatus(o.id, 'open'); toast('Reopened.') }}>Reopen</Button>}
                    </Td>
                  </tr>
                )
              })}
            </tbody>
          </TableWrap>
        </>
      )}

      {tab === 'placements' && (placements.length === 0 ? <Empty>No placements recorded yet. Accept an application, then record the placement.</Empty> : (
        <TableWrap>
          <thead><tr><Th>Learner</Th><Th>Host employer</Th><Th>Role</Th><Th>Start</Th><Th>End</Th></tr></thead>
          <tbody>{placements.map((a) => { const o = oppOf(state, a.oppId); return (
            <tr key={a.id}><Td className="font-bold">{userName(state, a.learnerId)}</Td><Td>{o.employer}</Td><Td>{o.title}</Td><Td>{fmtDate(a.start)}</Td><Td>{fmtDate(a.end)}</Td></tr>
          ) })}</tbody>
        </TableWrap>
      ))}

      {modal?.t === 'opp' && <OppModal opp={modal.o} onClose={() => setModal(null)} />}
      {modal?.t === 'place' && <PlaceModal app={modal.a} onClose={() => setModal(null)} />}
    </>
  )
}
