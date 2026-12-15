import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { Button, Card, Check, Chip, Empty, Field, Input, Modal, PageHeader, Pills, Progress, Select, StatusChip, TableWrap, Tabs, Td, Textarea, Th, useToast } from '../../components/ui.jsx'
import { useStore } from '../../store.jsx'
import { activeLearners, cohortName, courseName, eligibleLearners, notSubmitted, submissionStatus } from '../../lib/selectors.js'
import { daysBetween, fmtDate, TODAY } from '../../lib/format.js'

function CohortPicker({ cohorts, value, onChange }) {
  return (
    <div className="flex flex-wrap gap-x-5 gap-y-2">
      {cohorts.map((c) => (
        <Check key={c.id} label={c.name} checked={value.includes(c.id)} onChange={(e) => onChange(e.target.checked ? [...value, c.id] : value.filter((x) => x !== c.id))} />
      ))}
    </div>
  )
}

function CourseModal({ course, onClose }) {
  const { state, saveCourse } = useStore()
  const toast = useToast()
  const [f, setF] = useState(course || { name: '', description: '', modules: 4, cohortIds: [] })
  return (
    <Modal title={course ? 'Edit course' : 'New course'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!f.name.trim()} onClick={() => { saveCourse({ ...f, modules: +f.modules }); toast('Course saved.'); onClose() }}>Save course</Button></>}>
      <Field label="Course name">{(id) => <Input id={id} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />}</Field>
      <Field label="Description">{(id) => <Textarea id={id} rows={3} value={f.description} onChange={(e) => setF({ ...f, description: e.target.value })} />}</Field>
      <Field label="Number of modules">{(id) => <Input id={id} type="number" min="1" value={f.modules} onChange={(e) => setF({ ...f, modules: e.target.value })} />}</Field>
      <div><div className="mb-1 text-xs font-semibold">Assigned to cohorts</div><CohortPicker cohorts={state.cohorts} value={f.cohortIds} onChange={(v) => setF({ ...f, cohortIds: v })} /></div>
    </Modal>
  )
}

function AssignModal({ item, onClose }) {
  const { state, saveAssignment, deleteAssignment } = useStore()
  const toast = useToast()
  const [f, setF] = useState(item || { courseId: state.courses[0].id, title: '', type: 'assignment', due: '', cohortIds: [], maxMark: 100, timeLimit: 20, attempts: 1 })
  const set = (k) => (e) => setF({ ...f, [k]: e.target.value })
  const quiz = f.type === 'quiz'
  const valid = f.title.trim() && f.due && f.cohortIds.length
  const save = () => {
    saveAssignment({ ...f, maxMark: +f.maxMark, timeLimit: quiz ? +f.timeLimit : null, attempts: quiz ? +f.attempts : null })
    toast('Saved. Assigned cohorts can see it with the due date.'); onClose()
  }
  return (
    <Modal title={item ? 'Edit assignment or assessment' : 'New assignment or assessment'} wide onClose={onClose} footer={<>
      {item && <Button variant="danger" className="mr-auto" onClick={() => { if (confirm('Delete this and all its submissions?')) { deleteAssignment(item.id); toast('Deleted.', 'info'); onClose() } }}>Delete</Button>}
      <Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={save}>Save</Button>
    </>}>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Title">{(id) => <Input id={id} value={f.title} onChange={set('title')} />}</Field>
        <Field label="Course">{(id) => <Select id={id} value={f.courseId} onChange={set('courseId')}>{state.courses.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</Select>}</Field>
        <Field label="Kind">{(id) => <Select id={id} value={f.type} onChange={set('type')}><option value="assignment">Assignment (file or text)</option><option value="quiz">Quiz (auto-marked)</option></Select>}</Field>
        <Field label="Due date">{(id) => <Input id={id} type="date" value={f.due} onChange={set('due')} />}</Field>
        <Field label="Maximum mark">{(id) => <Input id={id} type="number" min="1" value={f.maxMark} onChange={set('maxMark')} />}</Field>
        {quiz && <>
          <Field label="Time limit (minutes)">{(id) => <Input id={id} type="number" min="1" value={f.timeLimit} onChange={set('timeLimit')} />}</Field>
          <Field label="Attempts allowed">{(id) => <Input id={id} type="number" min="1" value={f.attempts} onChange={set('attempts')} />}</Field>
        </>}
      </div>
      <div><div className="mb-1 text-xs font-semibold">Assign to cohorts</div><CohortPicker cohorts={state.cohorts} value={f.cohortIds} onChange={(v) => setF({ ...f, cohortIds: v })} /></div>
    </Modal>
  )
}

function Detail({ a, onEdit }) {
  const { state, remindNonSubmitters, releaseMarks } = useStore()
  const toast = useToast()
  const [f, setF] = useState('all')
  const people = eligibleLearners(state, a).map((l) => ({ l, st: submissionStatus(state, a, l.id), sub: state.submissions.find((x) => x.assignmentId === a.id && x.learnerId === l.id) }))
  const missing = notSubmitted(state, a).length
  const rows = people.filter((p) => f === 'all' || (f === 'not' ? ['pending', 'missing'].includes(p.st) : p.st === f))
  const done = people.length - missing
  return (
    <Card>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-extrabold">{a.title}</h2>
          <p className="text-xs text-mute">{courseName(state, a.courseId)} · {a.type === 'quiz' ? `Quiz · ${a.timeLimit} min · ${a.attempts} attempt${a.attempts === 1 ? '' : 's'}` : 'Assignment'} · due {fmtDate(a.due)}</p>
        </div>
        <Button size="sm" onClick={onEdit}>Edit</Button>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        <div className="sm:col-span-2"><div className="mb-1 flex justify-between text-xs"><span>{done} of {people.length} submitted</span><b>{people.length ? Math.round((done / people.length) * 100) : 0}%</b></div><Progress value={people.length ? (done / people.length) * 100 : 0} tone="ok" /></div>
        <div className="flex flex-wrap gap-2 sm:justify-end">
          <Button size="sm" variant="primary" disabled={!missing} onClick={() => { const n = remindNonSubmitters(a.id); toast(`Reminder sent to ${n} learner${n === 1 ? '' : 's'} (email simulated).`) }}>Remind {missing || ''}</Button>
          <Button size="sm" disabled={a.due >= TODAY} title={a.due >= TODAY ? 'Marks can be released after the due date' : ''} onClick={() => { releaseMarks(a.id, !a.marksReleased); toast(a.marksReleased ? 'Marks withdrawn.' : 'Marks and feedback released to learners.') }}>{a.marksReleased ? 'Withdraw marks' : 'Release marks'}</Button>
        </div>
      </div>
      <div className="my-4"><Pills value={f} onChange={setF} options={[{ value: 'all', label: 'Everyone', count: people.length }, { value: 'not', label: 'Not submitted', count: missing }, { value: 'submitted', label: 'Submitted', count: people.filter((p) => p.st === 'submitted').length }, { value: 'late', label: 'Late', count: people.filter((p) => p.st === 'late').length }]} /></div>
      {rows.length === 0 ? <Empty>Nobody in this view.</Empty> : (
        <TableWrap>
          <thead><tr><Th>Learner</Th><Th>Cohort</Th><Th>Status</Th><Th>Handed in</Th><Th>Mark</Th></tr></thead>
          <tbody>{rows.map(({ l, st, sub }) => (
            <tr key={l.id}><Td className="font-bold">{l.name}</Td><Td className="text-xs">{cohortName(state, l.cohortId)}</Td><Td><StatusChip status={st} /></Td><Td className="text-xs">{sub ? fmtDate(sub.submittedOn, false) : '–'}</Td><Td className="tabular-nums">{sub?.mark != null ? `${sub.mark} / ${a.maxMark}` : '–'}</Td></tr>
          ))}</tbody>
        </TableWrap>
      )}
    </Card>
  )
}

export default function Courses() {
  const { state } = useStore()
  const [params, setParams] = useSearchParams()
  const [tab, setTab] = useState('assess')
  const [modal, setModal] = useState(null)
  const selId = params.get('a') || state.assignments.slice().sort((x, y) => (x.due < y.due ? -1 : 1)).find((a) => a.due >= TODAY)?.id || state.assignments[0]?.id
  const sel = state.assignments.find((a) => a.id === selId)
  const act = activeLearners(state)

  return (
    <>
      <PageHeader title="Courses & assessments" sub={`${state.courses.length} courses · ${state.assignments.length} assignments and assessments`}>
        <Button onClick={() => setModal({ t: 'course' })}>New course</Button>
        <Button variant="primary" onClick={() => setModal({ t: 'assign' })}>New assignment / assessment</Button>
      </PageHeader>
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'assess', label: 'Assignments & submissions', count: state.assignments.length }, { value: 'courses', label: 'Courses', count: state.courses.length }]} />

      {tab === 'assess' && (
        <div className="grid gap-5 xl:grid-cols-[22rem_1fr]">
          <ul className="space-y-2">
            {state.assignments.slice().sort((x, y) => (x.due < y.due ? 1 : -1)).map((a) => {
              const total = eligibleLearners(state, a).length
              const miss = notSubmitted(state, a).length
              const left = daysBetween(TODAY, a.due)
              return (
                <li key={a.id}>
                  <button type="button" onClick={() => setParams({ a: a.id })} className={`w-full rounded-xl border p-3 text-left transition-colors ${a.id === selId ? 'border-globe bg-globe/5' : 'border-line bg-white hover:bg-sand'}`}>
                    <div className="flex items-start justify-between gap-2"><span className="text-sm font-bold">{a.title}</span><Chip tone={a.type === 'quiz' ? 'ochre' : 'blue'}>{a.type}</Chip></div>
                    <div className="mt-0.5 text-xs text-mute">{courseName(state, a.courseId)} · due {fmtDate(a.due, false)}{left >= 0 && left <= 3 && <b className="text-bad"> · {left === 0 ? 'today' : `${left}d left`}</b>}</div>
                    <div className="mt-2"><Progress value={total ? ((total - miss) / total) * 100 : 0} tone="ok" /></div>
                    <div className="mt-1 text-xs text-mute">{total - miss}/{total} handed in{miss > 0 && a.due < TODAY && <b className="text-bad"> · {miss} missing</b>}</div>
                  </button>
                </li>
              )
            })}
          </ul>
          {sel ? <Detail key={sel.id} a={sel} onEdit={() => setModal({ t: 'assign', a: sel })} /> : <Empty>Create an assignment to start tracking submissions.</Empty>}
        </div>
      )}

      {tab === 'courses' && (
        <div className="grid gap-4 md:grid-cols-2">
          {state.courses.map((c) => {
            const vals = act.map((l) => state.progress[l.id]?.[c.id]).filter((x) => x !== undefined)
            const avg = vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : 0
            return (
              <Card key={c.id}>
                <div className="flex items-start justify-between gap-3"><div><h3 className="text-base font-extrabold">{c.name}</h3><p className="mt-0.5 text-xs text-mute">{c.description}</p></div><Button size="sm" onClick={() => setModal({ t: 'course', c })}>Edit</Button></div>
                <div className="mt-4 flex items-center gap-3"><Progress value={avg} /><b className="text-sm tabular-nums">{avg}%</b></div>
                <p className="mt-1 text-xs text-mute">Average completion · {vals.length} learners enrolled · {c.modules} modules</p>
                <div className="mt-3 flex flex-wrap gap-1.5">{c.cohortIds.map((id) => <Chip key={id} tone="blue">{cohortName(state, id)}</Chip>)}{!c.cohortIds.length && <Chip>Not assigned</Chip>}</div>
              </Card>
            )
          })}
        </div>
      )}

      {modal?.t === 'course' && <CourseModal course={modal.c} onClose={() => setModal(null)} />}
      {modal?.t === 'assign' && <AssignModal item={modal.a} onClose={() => setModal(null)} />}
    </>
  )
}
