import { useState } from 'react'
import { Button, Check, Field, Input, Select, Textarea, Modal, useToast } from './ui.jsx'
import { useStore } from '../store.jsx'
import { activeLearners } from '../lib/selectors.js'

export function ComposeForm({ onDone, initial }) {
  const { state, send } = useStore()
  const toast = useToast()
  const [tpl, setTpl] = useState(initial?.templateId || 'T4')
  const t0 = state.templates.find((t) => t.id === (initial?.templateId || 'T4'))
  const [subject, setSubject] = useState(initial?.subject ?? t0.subject)
  const [body, setBody] = useState(initial?.body ?? t0.body)
  const [kind, setKind] = useState('everyone')
  const [target, setTarget] = useState('')
  const [inApp, setInApp] = useState(true)
  const [email, setEmail] = useState(true)

  const pick = (id) => {
    setTpl(id)
    const t = state.templates.find((x) => x.id === id)
    setSubject(t.subject)
    setBody(t.body)
  }
  const people = state.users.filter((u) => u.status === 'active')
  const count =
    kind === 'everyone' ? people.length
    : kind === 'learners' ? activeLearners(state).length
    : kind === 'mentors' ? state.users.filter((u) => u.role === 'mentor').length
    : kind === 'cohort' ? activeLearners(state).filter((l) => l.cohortId === target).length
    : target ? 1 : 0
  const valid = subject.trim() && body.trim() && (inApp || email) && (['everyone', 'learners', 'mentors'].includes(kind) || target)

  const submit = () => {
    const channels = [inApp && 'in-app', email && 'email'].filter(Boolean)
    const n = send({ subject, body, channels, audience: { kind: ['cohort', 'person'].includes(kind) ? kind : kind, id: target } })
    toast(`Sent to ${n} ${n === 1 ? 'person' : 'people'}. Email is simulated in the prototype and appears in the delivery log.`)
    onDone?.()
  }

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Message template">{(id) => (
          <Select id={id} value={tpl} onChange={(e) => pick(e.target.value)}>
            {state.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </Select>
        )}</Field>
        <Field label="Send to">{(id) => (
          <Select id={id} value={kind} onChange={(e) => { setKind(e.target.value); setTarget('') }}>
            <option value="everyone">Everyone</option>
            <option value="learners">All learners</option>
            <option value="mentors">All mentors</option>
            <option value="cohort">A cohort</option>
            <option value="person">One person</option>
          </Select>
        )}</Field>
      </div>
      {kind === 'cohort' && (
        <Field label="Cohort">{(id) => (
          <Select id={id} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Choose a cohort…</option>
            {state.cohorts.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
          </Select>
        )}</Field>
      )}
      {kind === 'person' && (
        <Field label="Person">{(id) => (
          <Select id={id} value={target} onChange={(e) => setTarget(e.target.value)}>
            <option value="">Choose a person…</option>
            {people.map((u) => <option key={u.id} value={u.id}>{u.name} · {u.role}</option>)}
          </Select>
        )}</Field>
      )}
      <Field label="Subject">{(id) => <Input id={id} value={subject} onChange={(e) => setSubject(e.target.value)} />}</Field>
      <Field label="Message" hint="Use {name} to insert each person's first name.">{(id) => <Textarea id={id} value={body} onChange={(e) => setBody(e.target.value)} />}</Field>
      <div>
        <div className="mb-1 text-xs font-semibold">Channels</div>
        <div className="flex flex-wrap gap-4">
          <Check label="In-app" checked={inApp} onChange={(e) => setInApp(e.target.checked)} />
          <Check label="Email" checked={email} onChange={(e) => setEmail(e.target.checked)} />
          <Check label="SMS / WhatsApp (to be decided with management)" disabled />
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line pt-4">
        <span className="text-sm text-mute">This will reach <b className="text-navy">{count}</b> {count === 1 ? 'person' : 'people'}.</span>
        <Button variant="primary" disabled={!valid} onClick={submit}>Send notification</Button>
      </div>
    </div>
  )
}

export function ComposeModal({ onClose }) {
  return (
    <Modal title="New announcement" onClose={onClose} wide>
      <ComposeForm onDone={onClose} />
    </Modal>
  )
}
