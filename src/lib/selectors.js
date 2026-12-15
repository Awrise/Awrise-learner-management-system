import { TODAY } from './format.js'

export const learnersOf = (s) => s.users.filter((u) => u.role === 'learner')
export const activeLearners = (s) => learnersOf(s).filter((u) => u.status === 'active')
export const mentorsOf = (s) => s.users.filter((u) => u.role === 'mentor')
export const userName = (s, id) => s.users.find((u) => u.id === id)?.name || '–'
export const cohortName = (s, id) => s.cohorts.find((c) => c.id === id)?.name || '–'
export const oppOf = (s, id) => s.opportunities.find((o) => o.id === id)
export const courseName = (s, id) => s.courses.find((c) => c.id === id)?.name || '–'

export function fundPosition(s) {
  const paid = s.bursaries.filter((b) => b.status === 'disbursed').reduce((a, b) => a + (b.approvedAmount ?? b.amount), 0)
  const approved = s.bursaries.filter((b) => b.status === 'approved').reduce((a, b) => a + (b.approvedAmount ?? b.amount), 0)
  const total = s.fund.total
  return { total, paid, approved, committed: paid + approved, remaining: total - paid - approved }
}

export function completionPct(s) {
  const act = activeLearners(s)
  const per = s.courses.map((c) => {
    const ps = act.map((l) => s.progress[l.id]?.[c.id]).filter((x) => x !== undefined)
    return ps.length ? ps.reduce((a, b) => a + b, 0) / ps.length : null
  }).filter((x) => x !== null)
  return per.length ? Math.round(per.reduce((a, b) => a + b, 0) / per.length) : 0
}

export function learnerCompletion(s, learnerId) {
  const v = Object.values(s.progress[learnerId] || {})
  return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : 0
}

export function pipeline(s) {
  const a = s.applications
  const n = (st) => a.filter((x) => st.includes(x.status)).length
  return {
    received: a.length,
    shortlisted: n(['shortlisted', 'accepted', 'placed']),
    accepted: n(['accepted', 'placed']),
    placed: n(['placed']),
    newToReview: n(['received']),
  }
}

export function eligibleLearners(s, assignment) {
  return activeLearners(s).filter((l) => assignment.cohortIds.includes(l.cohortId))
}

// status of one learner on one assignment: submitted | late | missing | pending
export function submissionStatus(s, assignment, learnerId) {
  const sub = s.submissions.find((x) => x.assignmentId === assignment.id && x.learnerId === learnerId)
  if (sub) return sub.late ? 'late' : 'submitted'
  return assignment.due >= TODAY ? 'pending' : 'missing'
}

export function notSubmitted(s, assignment) {
  return eligibleLearners(s, assignment).filter((l) => ['pending', 'missing'].includes(submissionStatus(s, assignment, l.id)))
}

export function lastSessionDate(s, learnerId) {
  const held = s.sessions.filter((x) => x.learnerId === learnerId && !x.scheduled && x.attended)
  return held.length ? held.map((x) => x.date).sort().pop() : null
}

export function dueSoon(s, withinDays = 3) {
  return s.assignments
    .filter((a) => a.due >= TODAY && (new Date(a.due) - new Date(TODAY)) / 86400000 <= withinDays)
    .map((a) => ({ a, missing: notSubmitted(s, a) }))
    .filter((x) => x.missing.length)
}

export const monthOf = (iso) => iso.slice(0, 7)
