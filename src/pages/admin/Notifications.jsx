import { useState } from 'react'
import { Button, Card, Check, Chip, Empty, Field, Input, Modal, PageHeader, Pills, Select, StatusChip, TableWrap, Tabs, Td, Th, useToast } from '../../components/ui.jsx'
import { ComposeForm } from '../../components/ComposeForm.jsx'
import { useStore } from '../../store.jsx'
import { fmtDateTime } from '../../lib/format.js'

const TRIGGERS = { assignment_due: 'Before an assignment is due (to those who have not submitted)', session: 'Before a coaching session', bursary_docs: 'A bursary document has been missing for' }

function RuleModal({ rule, onClose }) {
  const { state, saveRule } = useStore()
  const toast = useToast()
  const [f, setF] = useState(rule || { name: '', trigger: 'assignment_due', days: 3, templateId: 'T1', channels: ['in-app', 'email'], enabled: true })
  const ch = (c) => (e) => setF({ ...f, channels: e.target.checked ? [...new Set([...f.channels, c])] : f.channels.filter((x) => x !== c) })
  const valid = f.name.trim() && +f.days > 0 && f.channels.length
  return (
    <Modal title={rule ? 'Edit rule' : 'New automatic rule'} onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="primary" disabled={!valid} onClick={() => { saveRule({ ...f, days: +f.days }); toast('Rule saved.'); onClose() }}>Save rule</Button></>}>
      <Field label="Rule name">{(id) => <Input id={id} value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="e.g. Assignment due in 3 days" />}</Field>
      <Field label="When">{(id) => <Select id={id} value={f.trigger} onChange={(e) => setF({ ...f, trigger: e.target.value })}>{Object.entries(TRIGGERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</Select>}</Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Number of days">{(id) => <Input id={id} type="number" min="1" value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} />}</Field>
        <Field label="Message template">{(id) => <Select id={id} value={f.templateId} onChange={(e) => setF({ ...f, templateId: e.target.value })}>{state.templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}</Select>}</Field>
      </div>
      <div className="flex gap-4"><Check label="In-app" checked={f.channels.includes('in-app')} onChange={ch('in-app')} /><Check label="Email" checked={f.channels.includes('email')} onChange={ch('email')} /></div>
    </Modal>
  )
}

export default function Notifications() {
  const { state, toggleRule, runRules } = useStore()
  const toast = useToast()
  const [tab, setTab] = useState('send')
  const [rule, setRule] = useState(null)
  const [st, setSt] = useState('all')
  const log = state.notifLog.filter((n) => st === 'all' || n.status === st)
  const c = (s) => state.notifLog.filter((n) => n.status === s).length

  return (
    <>
      <PageHeader title="Notifications" sub="One notification engine for all three portals" />
      <Tabs value={tab} onChange={setTab} tabs={[{ value: 'send', label: 'Send a message' }, { value: 'rules', label: 'Automatic rules', count: state.rules.filter((r) => r.enabled).length }, { value: 'log', label: 'Delivery log', count: state.notifLog.length }]} />

      {tab === 'send' && <Card className="max-w-3xl"><ComposeForm key={state.notifLog.length} /></Card>}

      {tab === 'rules' && (
        <>
          <div className="mb-4 flex flex-wrap justify-end gap-2">
            <Button onClick={() => { const n = runRules(); toast(n ? `${n} rule${n === 1 ? '' : 's'} fired. See the delivery log.` : 'Nothing is due to fire today.', 'info') }}>Run rules now</Button>
            <Button variant="primary" onClick={() => setRule({})}>New rule</Button>
          </div>
          <ul className="space-y-3">
            {state.rules.map((r) => (
              <li key={r.id}><Card className="flex flex-wrap items-center justify-between gap-4 !p-4">
                <div className="min-w-0">
                  <div className="font-bold">{r.name}</div>
                  <div className="text-xs text-mute">{TRIGGERS[r.trigger]} {r.days} day{r.days === 1 ? '' : 's'} · {state.templates.find((t) => t.id === r.templateId)?.name} · {r.channels.join(' + ')}</div>
                </div>
                <div className="flex items-center gap-2">
                  <Button size="sm" variant="ghost" onClick={() => setRule(r)}>Edit</Button>
                  <button type="button" role="switch" aria-checked={r.enabled} aria-label={`${r.name} enabled`} onClick={() => toggleRule(r.id)} className={`relative h-6 w-11 rounded-full transition-colors ${r.enabled ? 'bg-ok' : 'bg-navy/20'}`}><span className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${r.enabled ? 'left-[22px]' : 'left-0.5'}`} /></button>
                </div>
              </Card></li>
            ))}
          </ul>
          <p className="mt-3 text-xs text-mute">In the real system these run on their own every night. Here, “Run rules now” shows what would go out today.</p>
        </>
      )}

      {tab === 'log' && (
        <>
          <p className="mb-3 rounded-xl bg-ochre/10 px-4 py-2.5 text-xs text-[#6b4510]">Prototype: nothing is actually emailed yet. “Queued” means an email would be handed to the email service once the back-end exists.</p>
          <div className="mb-4"><Pills value={st} onChange={setSt} options={[{ value: 'all', label: 'All', count: state.notifLog.length }, { value: 'Delivered', label: 'Delivered', count: c('Delivered') }, { value: 'Queued', label: 'Queued', count: c('Queued') }, { value: 'Failed', label: 'Failed', count: c('Failed') }]} /></div>
          {log.length === 0 ? <Empty>Nothing in this view.</Empty> : (
            <TableWrap>
              <thead><tr><Th>Sent</Th><Th>Subject</Th><Th>To</Th><Th>Channel</Th><Th>Source</Th><Th>Status</Th></tr></thead>
              <tbody>{log.map((n) => (
                <tr key={n.id}><Td className="whitespace-nowrap text-xs">{fmtDateTime(n.at)}</Td><Td className="font-semibold">{n.subject}</Td><Td className="text-xs">{n.audience}<div className="text-mute">{n.recipients} recipient{n.recipients === 1 ? '' : 's'}</div></Td><Td className="text-xs">{n.channel}</Td><Td><Chip>{n.source}</Chip></Td><Td><StatusChip status={n.status} /></Td></tr>
              ))}</tbody>
            </TableWrap>
          )}
        </>
      )}
      {rule && <RuleModal rule={rule.id ? rule : null} onClose={() => setRule(null)} />}
    </>
  )
}
