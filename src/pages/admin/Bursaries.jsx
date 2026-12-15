import { useMemo, useState } from 'react'
import { Button, Card, Chip, Empty, Field, Input, Modal, PageHeader, Pills, TableWrap, Td, Textarea, Th, useToast } from '../../components/ui.jsx'
import { useStore } from '../../store.jsx'
import { userName } from '../../lib/selectors.js'
import { fmtDate, fmtR } from '../../lib/format.js'

const STAGES = [['applied', 'Applied'], ['review', 'Under review'], ['approved', 'Approved'], ['disbursed', 'Disbursed'], ['declined', 'Declined']]

function FundModal({ onClose }) {
  const { state, fund, setFund, saveBursaryType } = useStore()
  const toast = useToast()
  const [total, setTotal] = useState(String(state.fund.total))
  const [name, setName] = useState('')
  const [docs, setDocs] = useState('ID copy, Proof of address')
  const tooLow = +total < fund.committed
  return (
    <Modal title="Fund and bursary types" onClose={onClose} wide footer={<><Button onClick={onClose}>Close</Button><Button variant="primary" disabled={!(+total > 0) || tooLow} onClick={() => { setFund(+total); toast('Fund updated.'); onClose() }}>Save fund</Button></>}>
      <Field label={`Total bursary fund for ${state.fund.year} (R)`} hint={tooLow ? `The fund cannot be less than the ${fmtR(fund.committed)} already committed.` : `${fmtR(fund.committed)} is already committed.`}>{(id) => <Input id={id} type="number" min="0" value={total} onChange={(e) => setTotal(e.target.value)} />}</Field>
      <div>
        <div className="mb-2 text-xs font-semibold">Bursary types and the documents each one needs</div>
        <ul className="divide-y divide-line rounded-xl border border-line">
          {state.bursaryTypes.map((t) => <li key={t.id} className="px-4 py-2.5 text-sm"><b>{t.name}</b><div className="text-xs text-mute">{t.requiredDocs.join(' · ')}</div></li>)}
        </ul>
        <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_2fr_auto] sm:items-end">
          <Field label="New type">{(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Exam fees" />}</Field>
          <Field label="Required documents (comma separated)">{(id) => <Input id={id} value={docs} onChange={(e) => setDocs(e.target.value)} />}</Field>
          <Button disabled={!name.trim()} onClick={() => { saveBursaryType({ name: name.trim(), requiredDocs: docs.split(',').map((d) => d.trim()).filter(Boolean) }); setName(''); toast('Bursary type added.') }}>Add type</Button>
        </div>
      </div>
    </Modal>
  )
}

function DeclineModal({ b, onClose }) {
  const { state, moveBursary } = useStore()
  const toast = useToast()
  const [reason, setReason] = useState('')
  return (
    <Modal title="Decline bursary" onClose={onClose} footer={<><Button onClick={onClose}>Cancel</Button><Button variant="danger" onClick={() => { moveBursary(b.id, 'declined', { reason }); toast('Declined and the learner was notified.', 'info'); onClose() }}>Decline application</Button></>}>
      <p className="text-sm">{userName(state, b.learnerId)} · {b.type} · {fmtR(b.amount)}</p>
      <Field label="Reason (kept in the audit trail)">{(id) => <Textarea id={id} rows={3} value={reason} onChange={(e) => setReason(e.target.value)} />}</Field>
    </Modal>
  )
}

export default function Bursaries() {
  const { state, fund, moveBursary, requestDocument } = useStore()
  const toast = useToast()
  const [stage, setStage] = useState('review')
  const [modal, setModal] = useState(null)
  const [warn, setWarn] = useState(null) // id of bursary whose approval would overflow
  const [reason, setReason] = useState('')

  const counts = Object.fromEntries(STAGES.map(([k]) => [k, state.bursaries.filter((b) => b.status === k).length]))
  const list = state.bursaries.filter((b) => b.status === stage)
  const reqDocs = (b) => state.bursaryTypes.find((t) => t.name === b.type)?.requiredDocs || []
  const missingDocs = (b) => reqDocs(b).filter((d) => !b.uploaded.includes(d))
  const warnB = state.bursaries.find((b) => b.id === warn)
  // the fund bar previews the shortfall of the first review item that would not fit
  const preview = warnB || state.bursaries.find((b) => b.status === 'review' && b.amount > fund.remaining)
  const short = preview ? Math.max(0, preview.amount - fund.remaining) : 0
  const pct = (n) => `${Math.max(0, Math.min(100, (n / Math.max(fund.total, fund.committed + short)) * 100))}%`
  const decisions = useMemo(() => state.audit.filter((a) => a.action.startsWith('Bursary') || a.action === 'Document requested').slice(0, 5), [state.audit])

  const approve = (b, amount) => { moveBursary(b.id, 'approved', { amount }); toast(`Approved ${fmtR(amount)}. The learner was notified.`); setWarn(null); setReason('') }
  const tryApprove = (b) => (b.amount > fund.remaining ? setWarn(b.id) : approve(b, b.amount))

  return (
    <>
      <PageHeader title="Bursaries" sub={`${state.fund.year} fund · ${state.bursaryTypes.map((t) => t.name.toLowerCase()).join(', ')}`}>
        <Button onClick={() => setModal({ t: 'fund' })}>Fund and types</Button>
      </PageHeader>

      <Card className="mb-5" aria-label="Fund position">
        <div className="mb-3 flex items-baseline justify-between"><h2 className="text-lg font-extrabold">Fund position</h2><span className="text-xs text-mute">Total fund <b className="text-navy">{fmtR(fund.total)}</b></span></div>
        <div className="flex h-5 overflow-hidden rounded-full bg-navy/8" role="img" aria-label={`Paid ${fmtR(fund.paid)}, approved ${fmtR(fund.approved)}, remaining ${fmtR(fund.remaining)}${short ? `, short ${fmtR(short)}` : ''}`}>
          <div className="bg-navy" style={{ width: pct(fund.paid) }} title="Paid out" />
          <div className="bg-ochre" style={{ width: pct(fund.approved) }} title="Approved, not paid" />
          {short > 0 && <div className="hatch" style={{ width: pct(short) }} title="Shortfall" />}
        </div>
        <dl className="mt-3 grid grid-cols-2 gap-3 text-xs sm:grid-cols-4">
          <div><dt className="flex items-center gap-1.5 text-mute"><i className="h-2.5 w-2.5 rounded-sm bg-navy" />Paid out</dt><dd className="text-base font-extrabold">{fmtR(fund.paid)}</dd></div>
          <div><dt className="flex items-center gap-1.5 text-mute"><i className="h-2.5 w-2.5 rounded-sm bg-ochre" />Approved, not paid</dt><dd className="text-base font-extrabold">{fmtR(fund.approved)}</dd></div>
          <div><dt className="flex items-center gap-1.5 text-mute"><i className="h-2.5 w-2.5 rounded-sm bg-navy/10" />Remaining</dt><dd className="text-base font-extrabold">{fmtR(fund.remaining)}</dd></div>
          {short > 0 && <div><dt className="flex items-center gap-1.5 text-bad"><i className="hatch h-2.5 w-2.5 rounded-sm" />Short, if {userName(state, preview.learnerId).split(' ')[0]}'s {fmtR(preview.amount)} is approved</dt><dd className="text-base font-extrabold text-bad">−{fmtR(short)}</dd></div>}
        </dl>
      </Card>

      <div className="mb-4"><Pills value={stage} onChange={(v) => { setStage(v); setWarn(null) }} options={STAGES.map(([value, label]) => ({ value, label, count: counts[value] }))} /></div>

      {list.length === 0 ? <Empty>No bursaries at this stage.</Empty> : (
        <TableWrap>
          <thead><tr><Th>Learner</Th><Th>Type</Th><Th>Amount</Th><Th>Documents</Th><Th className="text-right">Decision</Th></tr></thead>
          <tbody>
            {list.map((b) => {
              const miss = missingDocs(b)
              const need = reqDocs(b).length
              return (
                <tr key={b.id} className={warn === b.id ? 'bg-ochre/10' : ''}>
                  <Td><div className="font-bold">{userName(state, b.learnerId)}</div><div className="text-xs text-mute">{b.note || `Applied ${fmtDate(b.applied, false)}`}</div></Td>
                  <Td>{b.type}</Td>
                  <Td className="whitespace-nowrap font-bold tabular-nums">{fmtR(b.approvedAmount ?? b.amount)}{b.approvedAmount && b.approvedAmount !== b.amount && <div className="text-xs font-normal text-mute">asked {fmtR(b.amount)}</div>}</Td>
                  <Td className="text-xs">{miss.length === 0 ? <span className="font-semibold text-ok">{need} of {need} uploaded</span> : <span className="font-semibold text-[#8a5a14]">{miss[0]} missing{miss.length > 1 ? ` (+${miss.length - 1})` : ''}</span>}</Td>
                  <Td className="whitespace-nowrap text-right">
                    {b.status === 'applied' && <><Button size="sm" variant="primary" onClick={() => { moveBursary(b.id, 'review'); setStage('review'); toast('Moved to under review.') }}>Start review</Button> <Button size="sm" variant="danger" onClick={() => setModal({ t: 'decline', b })}>Decline</Button></>}
                    {b.status === 'review' && <>
                      {miss.length > 0 && <Button size="sm" variant="soft" onClick={() => { requestDocument(b.id, miss[0]); toast(`Asked ${userName(state, b.learnerId).split(' ')[0]} for: ${miss[0]}.`, 'info') }}>Ask for document</Button>}{' '}
                      <Button size="sm" variant="success" disabled={miss.length > 0} title={miss.length ? 'Missing documents must be uploaded first' : ''} onClick={() => tryApprove(b)}>Approve</Button>{' '}
                      <Button size="sm" variant="danger" onClick={() => setModal({ t: 'decline', b })}>Decline</Button>
                    </>}
                    {b.status === 'approved' && <Button size="sm" variant="navy" onClick={() => { moveBursary(b.id, 'disbursed'); toast(`Disbursement of ${fmtR(b.approvedAmount)} recorded.`) }}>Record disbursement</Button>}
                    {b.status === 'disbursed' && <span className="text-xs text-mute">Paid {fmtDate(b.disbursedOn, false)}</span>}
                    {b.status === 'declined' && <span className="text-xs text-mute">{b.decidedBy} · {fmtDate(b.decidedOn, false)}</span>}
                  </Td>
                </tr>
              )
            })}
          </tbody>
        </TableWrap>
      )}

      {warnB && (
        <div role="alert" className="mt-4 rounded-2xl border border-bad/30 bg-[#fbe6e1] p-5">
          <div className="flex gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-bad font-extrabold text-white">!</span>
            <div className="min-w-0 flex-1">
              <div className="font-bold text-bad">Approving {fmtR(warnB.amount)} would take the fund {fmtR(warnB.amount - fund.remaining)} over its limit</div>
              <div className="text-xs text-bad/80">Committed total would be {fmtR(fund.committed + warnB.amount)} against a {fmtR(fund.total)} fund.</div>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button variant="navy" size="sm" disabled={fund.remaining <= 0} onClick={() => approve(warnB, fund.remaining)}>Approve {fmtR(fund.remaining)} (what's left)</Button>
                <Button size="sm" variant="ghost" className="!text-navy" onClick={() => setWarn(null)}>Keep under review</Button>
              </div>
              <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
                <Input aria-label="Reason for approving over the limit" placeholder="Reason for approving anyway (required)" value={reason} onChange={(e) => setReason(e.target.value)} />
                <Button size="sm" variant="danger" disabled={!reason.trim()} onClick={() => { moveBursary(warnB.id, 'approved', { amount: warnB.amount, reason: `OVER LIMIT: ${reason}` }); toast('Approved over the limit. The reason is in the audit trail.', 'info'); setWarn(null); setReason('') }}>Approve anyway, with a reason</Button>
              </div>
              <p className="mt-2 text-xs text-bad/80">Every decision is recorded with who made it and when.</p>
            </div>
          </div>
        </div>
      )}

      <Card className="mt-6">
        <h2 className="mb-3 text-base font-extrabold">Audit trail <Chip className="ml-1">latest</Chip></h2>
        {decisions.length === 0 ? <p className="text-sm text-mute">Decisions will appear here as they are made.</p> : (
          <ul className="space-y-2 text-sm">{decisions.map((a) => <li key={a.id} className="flex flex-wrap justify-between gap-2"><span><b>{a.action}</b> <span className="text-mute">· {a.detail}</span></span><span className="text-xs text-mute">{a.actor} · {fmtDate(a.at)}</span></li>)}</ul>
        )}
      </Card>

      {modal?.t === 'fund' && <FundModal onClose={() => setModal(null)} />}
      {modal?.t === 'decline' && <DeclineModal b={modal.b} onClose={() => setModal(null)} />}
    </>
  )
}
