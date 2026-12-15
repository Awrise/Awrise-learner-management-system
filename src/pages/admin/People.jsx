import { useMemo, useState } from 'react'
import { Button, Card, Chip, Empty, Field, Input, Modal, PageHeader, Select, StatusChip, TableWrap, Tabs, Td, Th, Textarea, useToast } from '../../components/ui.jsx'
import { useStore } from '../../store.jsx'
import { cohortName, userName } from '../../lib/selectors.js'
import { parseCSV } from '../../lib/csv.js'

const ROLES = [['learner', 'Learner'], ['mentor', 'Mentor'], ['administrator', 'Administrator']]
const emailOk = (e) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)

function PersonModal({ person, onClose }) {
  const { state, saveUser } = useStore()
  const toast = useToast()
  const mentors = state.users.filter((u) => u.role === 'mentor')
  const [f, setF] = useState(person || { name: '', email: '', role: 'learner', cohortId: state.cohorts[0].id, mentorId: mentors[0]?.id })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const dupe = state.users.some((u) => u.email.toLowerCase() === f.email.toLowerCase() && u.id !== f.id)
  const valid = f.name.trim() && emailOk(f.email) && !dupe && (f.role !== 'learner' || (f.cohortId && f.mentorId))
  const submit = () => {
    const u = { ...f, name: f.name.trim(), email: f.email.trim(), cohortId: f.role === 'learner' ? f.cohortId : null, mentorId: f.role === 'learner' ? f.mentorId : null }
    saveUser(u)
    toast(`${u.name} ${person ? 'updated' : 'added'}.`)
    onClose()
  }
  return (
    <Modal title={person ? 'Edit person' : 'Add a person'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={submit}>{person ? 'Save changes' : 'Add person'}</Button></>}>
      <Field label="Full name">{(id) => <Input id={id} value={f.name} onChange={set('name')} />}</Field>
      <Field label="Email" hint={dupe ? 'Someone already uses this email.' : f.email && !emailOk(f.email) ? 'Enter a valid email address.' : undefined}>{(id) => <Input id={id} type="email" value={f.email} onChange={set('email')} />}</Field>
      <Field label="Role">{(id) => <Select id={id} value={f.role} onChange={set('role')}>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}</Select>}</Field>
      {f.role === 'learner' && (
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Cohort">{(id) => <Select id={id} value={f.cohortId} onChange={set('cohortId')}>{state.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
          <Field label="Mentor">{(id) => <Select id={id} value={f.mentorId} onChange={set('mentorId')}>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>}</Field>
        </div>
      )}
    </Modal>
  )
}

function BulkModal({ onClose }) {
  const { state, bulkEnrol } = useStore()
  const toast = useToast()
  const mentors = state.users.filter((u) => u.role === 'mentor')
  const [text, setText] = useState('')
  const [cohortId, setCohortId] = useState(state.cohorts[0].id)

  const rows = useMemo(() => {
    const parsed = parseCSV(text)
    const body = parsed.length && /name/i.test(parsed[0][0]) && /mail/i.test(parsed[0][1] || '') ? parsed.slice(1) : parsed
    const seen = new Set(state.users.map((u) => u.email.toLowerCase()))
    // balance new learners across mentors that have the fewest mentees
    const load = Object.fromEntries(mentors.map((m) => [m.id, state.users.filter((u) => u.mentorId === m.id).length]))
    return body.map(([name = '', email = '', cohort = ''], i) => {
      const c = state.cohorts.find((x) => x.name.toLowerCase() === cohort.toLowerCase() || x.id === cohort)
      let error = ''
      if (!name) error = 'Missing name'
      else if (!emailOk(email)) error = 'Invalid email'
      else if (seen.has(email.toLowerCase())) error = 'Email already in use'
      else if (cohort && !c) error = 'Unknown cohort'
      if (!error) seen.add(email.toLowerCase())
      let mentorId = null
      if (!error) {
        mentorId = Object.entries(load).sort((a, b) => a[1] - b[1])[0][0]
        load[mentorId]++
      }
      return { key: i, name, email, cohortId: c?.id || cohortId, mentorId, error }
    })
  }, [text, cohortId, state.users, state.cohorts]) // eslint-disable-line react-hooks/exhaustive-deps

  const good = rows.filter((r) => !r.error)
  const onFile = async (e) => { const f = e.target.files?.[0]; if (f) setText(await f.text()) }
  const go = () => { bulkEnrol(good); toast(`${good.length} learners enrolled and mentors assigned.`); onClose() }

  return (
    <Modal title="Bulk enrol learners" onClose={onClose} wide footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!good.length} onClick={go}>Enrol {good.length || ''} learner{good.length === 1 ? '' : 's'}</Button></>}>
      <p className="text-sm text-mute">Upload a spreadsheet saved as CSV, or paste rows. Columns: <b className="text-navy">name, email, cohort</b> (cohort is optional). New learners are shared evenly across mentors.</p>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="CSV file">{(id) => <input id={id} type="file" accept=".csv,text/csv,.txt" onChange={onFile} className="block w-full text-sm file:mr-3 file:rounded-lg file:border-0 file:bg-globe/10 file:px-3 file:py-2 file:font-semibold file:text-globe" />}</Field>
        <Field label="Default cohort" hint="Used when a row has no cohort.">{(id) => <Select id={id} value={cohortId} onChange={(e) => setCohortId(e.target.value)}>{state.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
      </div>
      <Field label="Or paste rows">{(id) => <Textarea id={id} value={text} onChange={(e) => setText(e.target.value)} placeholder={'name,email,cohort\nSimphiwe Dube,simphiwe@mail.example,Cohort B · Business Admin'} className="font-mono text-xs" />}</Field>
      {rows.length > 0 && (
        <div>
          <div className="mb-1 text-xs font-semibold">{good.length} ready · {rows.length - good.length} need attention</div>
          <div className="max-h-52 overflow-auto rounded-xl border border-line">
            <table className="w-full text-left text-xs">
              <tbody>
                {rows.map((r) => (
                  <tr key={r.key} className={r.error ? 'bg-bad/5' : ''}>
                    <td className="border-b border-line/60 px-3 py-1.5 font-semibold">{r.name || '–'}</td>
                    <td className="border-b border-line/60 px-3 py-1.5">{r.email}</td>
                    <td className="border-b border-line/60 px-3 py-1.5">{r.error ? <span className="font-bold text-bad">{r.error}</span> : <span className="text-ok">{cohortName(state, r.cohortId)} · {userName(state, r.mentorId)}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </Modal>
  )
}

function CohortModal({ cohort, onClose }) {
  const { saveCohort } = useStore()
  const toast = useToast()
  const [name, setName] = useState(cohort?.name || '')
  return (
    <Modal title={cohort ? 'Rename cohort' : 'New cohort'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!name.trim()} onClick={() => { saveCohort({ id: cohort?.id, name: name.trim() }); toast('Cohort saved.'); onClose() }}>Save</Button></>}>
      <Field label="Cohort name">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && name.trim() && (saveCohort({ id: cohort?.id, name: name.trim() }), toast('Cohort saved.'), onClose())} />}</Field>
    </Modal>
  )
}

export default function People() {
  const { state, setUserStatus, resetAccess, assignMentor } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('people')
  const [q, setQ] = useState('')
  const [role, setRole] = useState('all')
  const [cohort, setCohort] = useState('all')
  const [status, setStatus] = useState('all')
  const [modal, setModal] = useState(null)
  const [picked, setPicked] = useState(new Set())
  const [bulkMentor, setBulkMentor] = useState('')
  const mentors = state.users.filter((u) => u.role === 'mentor')

  const list = state.users.filter((u) =>
    (role === 'all' || u.role === role) && (cohort === 'all' || u.cohortId === cohort) && (status === 'all' || u.status === status) &&
    (!q || `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase())))
  const learnersShown = list.filter((u) => u.role === 'learner')
  const toggle = (id) => setPicked((p) => { const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n })

  const doAssign = () => {
    assignMentor([...picked], bulkMentor)
    toast(`${picked.size} learner${picked.size === 1 ? '' : 's'} now assigned to ${userName(state, bulkMentor)}.`)
    setPicked(new Set()); setBulkMentor('')
  }

  return (
    <>
      <PageHeader title="People & cohorts" sub={`${state.users.filter((u) => u.status === 'active').length} active accounts · ${state.cohorts.length} cohorts`}>
        <Button onClick={() => setModal({ t: 'bulk' })}>Bulk enrol</Button>
        <Button variant="primary" onClick={() => setModal({ t: 'person' })}>Add person</Button>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'people', label: 'People', count: state.users.length }, { value: 'cohorts', label: 'Cohorts', count: state.cohorts.length }]} />

      {tab === 'people' && (
        <>
          <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <Input aria-label="Search people" placeholder="Search name or email" value={q} onChange={(e) => setQ(e.target.value)} />
            <Select aria-label="Role" value={role} onChange={(e) => setRole(e.target.value)}><option value="all">All roles</option>{ROLES.map(([v, l]) => <option key={v} value={v}>{l}s</option>)}</Select>
            <Select aria-label="Cohort" value={cohort} onChange={(e) => setCohort(e.target.value)}><option value="all">All cohorts</option>{state.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>
            <Select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}><option value="all">Any status</option><option value="active">Active</option><option value="inactive">Inactive</option></Select>
          </div>
          {picked.size > 0 && (
            <div className="mb-3 flex flex-wrap items-center gap-3 rounded-xl bg-navy px-4 py-3 text-sm text-white">
              <b>{picked.size} selected</b>
              <Select aria-label="Assign mentor" className="!w-auto !py-1.5 text-navy" value={bulkMentor} onChange={(e) => setBulkMentor(e.target.value)}><option value="">Assign to mentor…</option>{mentors.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}</Select>
              <Button size="sm" variant="primary" disabled={!bulkMentor} onClick={doAssign}>Assign</Button>
              <button type="button" className="ml-auto text-xs underline" onClick={() => setPicked(new Set())}>Clear</button>
            </div>
          )}
          {list.length === 0 ? <Empty>No one matches these filters.</Empty> : (
            <TableWrap>
              <thead><tr>
                <Th className="w-10"><input type="checkbox" aria-label="Select all learners shown" className="accent-globe" checked={learnersShown.length > 0 && learnersShown.every((u) => picked.has(u.id))} onChange={(e) => setPicked(e.target.checked ? new Set(learnersShown.map((u) => u.id)) : new Set())} /></Th>
                <Th>Name</Th><Th>Role</Th><Th>Cohort</Th><Th>Mentor</Th><Th>Status</Th><Th className="text-right">Actions</Th>
              </tr></thead>
              <tbody>
                {list.map((u) => (
                  <tr key={u.id} className={u.status === 'inactive' ? 'opacity-60' : ''}>
                    <Td>{u.role === 'learner' && <input type="checkbox" aria-label={`Select ${u.name}`} className="accent-globe" checked={picked.has(u.id)} onChange={() => toggle(u.id)} />}</Td>
                    <Td><div className="font-bold">{u.name}</div><div className="text-xs text-mute">{u.email}</div></Td>
                    <Td className="capitalize">{u.role}</Td>
                    <Td className="text-xs">{u.cohortId ? cohortName(state, u.cohortId) : '–'}</Td>
                    <Td className="text-xs">{u.mentorId ? userName(state, u.mentorId) : '–'}</Td>
                    <Td><StatusChip status={u.status} /></Td>
                    <Td className="text-right whitespace-nowrap">
                      <Button size="sm" variant="ghost" onClick={() => setModal({ t: 'person', p: u })}>Edit</Button>
                      <Button size="sm" variant="ghost" onClick={() => { resetAccess(u.id); toast(`Reset link for ${u.name} logged (email is simulated).`, 'info') }}>Reset access</Button>
                      <Button size="sm" variant="ghost" className={u.status === 'active' ? '!text-bad' : ''} onClick={() => { setUserStatus(u.id, u.status === 'active' ? 'inactive' : 'active'); toast(`${u.name} ${u.status === 'active' ? 'deactivated' : 'reactivated'}.`) }}>{u.status === 'active' ? 'Deactivate' : 'Reactivate'}</Button>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </TableWrap>
          )}
        </>
      )}

      {tab === 'cohorts' && (
        <>
          <div className="mb-4 flex justify-end"><Button variant="primary" onClick={() => setModal({ t: 'cohort' })}>New cohort</Button></div>
          <div className="grid gap-4 md:grid-cols-2">
            {state.cohorts.map((c) => {
              const members = state.users.filter((u) => u.role === 'learner' && u.cohortId === c.id)
              const act = members.filter((u) => u.status === 'active')
              const mix = mentors.map((m) => [m.name, act.filter((u) => u.mentorId === m.id).length]).filter(([, n]) => n)
              return (
                <Card key={c.id}>
                  <div className="flex items-start justify-between gap-3">
                    <div><h3 className="text-base font-extrabold">{c.name}</h3><p className="text-xs text-mute">{act.length} active · {members.length - act.length} inactive</p></div>
                    <Button size="sm" onClick={() => setModal({ t: 'cohort', c })}>Rename</Button>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1.5">{mix.map(([n, k]) => <Chip key={n} tone="blue">{n} · {k}</Chip>)}</div>
                  <p className="mt-3 text-xs text-mute">Courses: {state.courses.filter((x) => x.cohortIds.includes(c.id)).map((x) => x.name).join(', ') || 'none yet'}</p>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {modal?.t === 'person' && <PersonModal person={modal.p} onClose={() => setModal(null)} />}
      {modal?.t === 'bulk' && <BulkModal onClose={() => setModal(null)} />}
      {modal?.t === 'cohort' && <CohortModal cohort={modal.c} onClose={() => setModal(null)} />}
    </>
  )
}
