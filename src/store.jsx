// One shared store for the admin portal.
// It starts from sample data and saves to this browser (localStorage), so everything
// you do in the prototype survives a refresh. The real back-end replaces this later.
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import { buildSeed } from './data/sampleData.js'
import { PACKS } from './lib/metrics.js'
import { TODAY, addDays, addMonths, daysBetween, fmtDate, fmtR } from './lib/format.js'
import { activeLearners, fundPosition, notSubmitted, oppOf, userName } from './lib/selectors.js'

const KEY = 'awrise-lms-admin-v1'
const Ctx = createContext(null)
export const useStore = () => useContext(Ctx)

function seedWithDefaults() {
  const s = buildSeed()
  const funder = PACKS.find((p) => p.id === 'funder')
  s.visuals = funder.visuals.map((v, i) => ({ ...v, id: `V${i + 1}` }))
  return s
}

function load() {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return null
    const s = JSON.parse(raw)
    return s?.version === 1 ? s : null
  } catch {
    return null
  }
}

const CHANNEL_LABEL = (ch) => (ch.length === 2 ? 'In-app + email' : ch[0] === 'email' ? 'Email' : 'In-app')

export function StoreProvider({ children }) {
  const [state, setState] = useState(() => load() || seedWithDefaults())

  useEffect(() => {
    try { localStorage.setItem(KEY, JSON.stringify(state)) } catch { /* storage unavailable */ }
  }, [state])

  const mutate = useCallback((fn, audit) => {
    setState((s) => {
      const n = structuredClone(s)
      fn(n)
      if (audit) {
        n.audit.unshift({ id: `AU${++n.seq}`, at: new Date().toISOString(), actor: n.session?.name || 'Administrator', action: audit.action, detail: audit.detail })
      }
      return n
    })
  }, [])

  const actions = useMemo(() => {
    const nid = (n, p) => `${p}${++n.seq}`
    const log = (n, e) =>
      n.notifLog.unshift({ id: nid(n, 'N'), at: new Date().toISOString(), status: e.channels?.includes('email') ? 'Queued' : 'Delivered', source: 'Manual', ...e, channel: CHANNEL_LABEL(e.channels || ['in-app']) })
    const learnerName = (n, id) => n.users.find((u) => u.id === id)?.name || 'learner'

    return {
      // ----- session (pretend sign-in) -----
      signIn: (role) => mutate((n) => { n.session = { role, name: role === 'administrator' ? 'Zanele Mahlangu' : role } }),
      signOut: () => mutate((n) => { n.session = null }),
      resetDemo: () => setState((s) => ({ ...seedWithDefaults(), session: s.session })),

      // ----- people -----
      saveUser: (u) => mutate((n) => {
        if (u.id) {
          Object.assign(n.users.find((x) => x.id === u.id), u)
        } else {
          n.users.push({ ...u, id: nid(n, u.role === 'learner' ? 'L' : u.role === 'mentor' ? 'M' : 'A'), status: 'active', joined: TODAY })
        }
      }, { action: u.id ? 'User edited' : 'User created', detail: `${u.name} (${u.role})` }),
      setUserStatus: (id, status) => {
        mutate((n) => { n.users.find((x) => x.id === id).status = status }, { action: status === 'active' ? 'User reactivated' : 'User deactivated', detail: '' })
      },
      resetAccess: (id) => mutate((n) => {
        const u = n.users.find((x) => x.id === id)
        log(n, { subject: 'Reset your AWRISE password', audience: u.name, recipients: 1, channels: ['email'], source: 'Manual' })
      }, { action: 'Access reset', detail: 'Password reset link requested' }),
      assignMentor: (learnerIds, mentorId) => mutate((n) => {
        n.users.forEach((u) => { if (learnerIds.includes(u.id)) u.mentorId = mentorId })
      }, { action: 'Mentor assigned', detail: `${userName(state, mentorId)} assigned to ${learnerIds.length} learner(s)` }),
      bulkEnrol: (rows) => mutate((n) => {
        rows.forEach((r) => n.users.push({ id: nid(n, 'L'), name: r.name, email: r.email, role: 'learner', status: 'active', cohortId: r.cohortId, mentorId: r.mentorId, joined: TODAY }))
      }, { action: 'Bulk enrolment', detail: `${rows.length} learners enrolled` }),
      saveCohort: (c) => mutate((n) => {
        if (c.id) n.cohorts.find((x) => x.id === c.id).name = c.name
        else n.cohorts.push({ id: nid(n, 'C-'), name: c.name })
      }, { action: c.id ? 'Cohort renamed' : 'Cohort created', detail: c.name }),

      // ----- opportunities & applications -----
      saveOpportunity: (o) => mutate((n) => {
        if (o.id) Object.assign(n.opportunities.find((x) => x.id === o.id), o)
        else n.opportunities.push({ ...o, id: nid(n, 'O') })
      }, { action: o.id ? 'Opportunity edited' : 'Opportunity created', detail: `${o.title} (${o.employer})` }),
      setOppStatus: (id, status) => mutate((n) => {
        n.opportunities.find((x) => x.id === id).status = status
      }, { action: { open: 'Opportunity published', closed: 'Opportunity closed', draft: 'Opportunity unpublished' }[status], detail: oppOf(state, id)?.title }),
      setAppStatus: (id, status, extra = {}) => mutate((n) => {
        const a = n.applications.find((x) => x.id === id)
        a.status = status
        Object.assign(a, extra)
        const o = n.opportunities.find((x) => x.id === a.oppId)
        log(n, { subject: `Your application for ${o.title}: ${status}`, audience: learnerName(n, a.learnerId), recipients: 1, channels: ['in-app', 'email'] })
      }, { action: `Application ${status}`, detail: `${userName(state, state.applications.find((x) => x.id === id).learnerId)} · ${oppOf(state, state.applications.find((x) => x.id === id).oppId)?.title}` }),

      // ----- courses & assignments -----
      saveCourse: (c) => mutate((n) => {
        if (c.id) Object.assign(n.courses.find((x) => x.id === c.id), c)
        else n.courses.push({ ...c, id: nid(n, 'CR') })
      }, { action: c.id ? 'Course edited' : 'Course created', detail: c.name }),
      saveAssignment: (a) => mutate((n) => {
        if (a.id) Object.assign(n.assignments.find((x) => x.id === a.id), a)
        else n.assignments.push({ ...a, id: nid(n, 'AS'), marksReleased: false })
      }, { action: a.id ? 'Assessment edited' : 'Assessment created', detail: a.title }),
      deleteAssignment: (id) => mutate((n) => {
        n.assignments = n.assignments.filter((x) => x.id !== id)
        n.submissions = n.submissions.filter((x) => x.assignmentId !== id)
      }, { action: 'Assessment deleted', detail: state.assignments.find((x) => x.id === id)?.title }),
      releaseMarks: (id, released) => mutate((n) => {
        n.assignments.find((x) => x.id === id).marksReleased = released
      }, { action: released ? 'Marks released' : 'Marks withdrawn', detail: state.assignments.find((x) => x.id === id)?.title }),
      remindNonSubmitters: (id) => {
        const a = state.assignments.find((x) => x.id === id)
        const who = notSubmitted(state, a)
        mutate((n) => {
          log(n, { subject: `Reminder: ${a.title} is due ${fmtDate(a.due)}`, audience: `Learners who have not submitted (${who.length})`, recipients: who.length, channels: ['in-app', 'email'] })
        }, { action: 'Reminder sent', detail: `${a.title} · ${who.length} learners` })
        return who.length
      },

      // ----- bursaries -----
      setFund: (total) => mutate((n) => { n.fund.total = total }, { action: 'Bursary fund set', detail: fmtR(total) }),
      saveBursaryType: (t) => mutate((n) => {
        if (t.id) Object.assign(n.bursaryTypes.find((x) => x.id === t.id), t)
        else n.bursaryTypes.push({ ...t, id: nid(n, 'BT') })
      }, { action: 'Bursary type saved', detail: t.name }),
      moveBursary: (id, status, { amount, reason } = {}) => {
        const b = state.bursaries.find((x) => x.id === id)
        const who = userName(state, b.learnerId)
        const label = { review: 'moved to review', approved: 'approved', declined: 'declined', disbursed: 'disbursed' }[status]
        mutate((n) => {
          const x = n.bursaries.find((y) => y.id === id)
          x.status = status
          if (status === 'approved') { x.approvedAmount = amount ?? x.amount }
          if (['approved', 'declined'].includes(status)) { x.decidedBy = n.session?.name || 'Administrator'; x.decidedOn = TODAY }
          if (status === 'declined' && reason) x.note = reason
          if (status === 'disbursed') x.disbursedOn = TODAY
          if (['approved', 'declined', 'disbursed'].includes(status)) {
            log(n, { subject: `Your bursary application was ${label}`, audience: who, recipients: 1, channels: ['in-app', 'email'] })
          }
        }, {
          action: `Bursary ${label}`,
          detail: `${who} · ${fmtR(amount ?? b.amount)} ${b.type}${reason ? ` · reason: ${reason}` : ''}`,
        })
      },
      requestDocument: (id, doc) => {
        const b = state.bursaries.find((x) => x.id === id)
        mutate((n) => {
          log(n, { subject: `We need your ${doc}`, audience: userName(state, b.learnerId), recipients: 1, channels: ['in-app', 'email'] })
        }, { action: 'Document requested', detail: `${doc} · ${userName(state, b.learnerId)}` })
      },

      // ----- coaching -----
      respondFlag: (id, status, response) => mutate((n) => {
        const f = n.flags.find((x) => x.id === id)
        f.status = status
        f.response = response
        f.respondedOn = TODAY
        log(n, { subject: `Admin response on your at-risk flag`, audience: userName(state, f.mentorId), recipients: 1, channels: ['in-app'] })
      }, { action: status === 'resolved' ? 'At-risk flag resolved' : 'At-risk flag acknowledged', detail: userName(state, state.flags.find((x) => x.id === id).learnerId) }),

      // ----- notifications -----
      send: ({ subject, body, audience, channels }) => {
        const act = activeLearners(state)
        let label = 'Everyone', recipients = state.users.filter((u) => u.status === 'active').length
        if (audience.kind === 'cohort') {
          const c = state.cohorts.find((x) => x.id === audience.id)
          label = c.name; recipients = act.filter((l) => l.cohortId === c.id).length
        } else if (audience.kind === 'learners') { label = 'All learners'; recipients = act.length }
        else if (audience.kind === 'mentors') { label = 'All mentors'; recipients = state.users.filter((u) => u.role === 'mentor').length }
        else if (audience.kind === 'person') { label = userName(state, audience.id); recipients = 1 }
        mutate((n) => { log(n, { subject, audience: label, recipients, channels }) }, { action: 'Notification sent', detail: `${subject} → ${label} (${recipients})` })
        return recipients
      },
      saveRule: (r) => mutate((n) => {
        if (r.id) Object.assign(n.rules.find((x) => x.id === r.id), r)
        else n.rules.push({ ...r, id: nid(n, 'R') })
      }, { action: 'Automatic rule saved', detail: r.name }),
      toggleRule: (id) => mutate((n) => {
        const r = n.rules.find((x) => x.id === id)
        r.enabled = !r.enabled
      }, { action: 'Automatic rule toggled', detail: state.rules.find((x) => x.id === id)?.name }),
      runRules: () => {
        let fired = 0
        mutate((n) => {
          n.rules.filter((r) => r.enabled && r.trigger === 'assignment_due').forEach((r) => {
            n.assignments.forEach((a) => {
              if (daysBetween(TODAY, a.due) !== r.days) return
              const who = notSubmitted(n, a)
              if (!who.length) return
              fired++
              log(n, { subject: `Reminder: ${a.title} is due ${fmtDate(a.due)}`, audience: `Learners who have not submitted (${who.length})`, recipients: who.length, channels: r.channels, source: 'Automatic rule' })
            })
          })
        })
        return fired
      },

      // ----- reports -----
      addVisual: (v) => mutate((n) => { n.visuals.push({ ...v, id: nid(n, 'V') }) }),
      removeVisual: (id) => mutate((n) => { n.visuals = n.visuals.filter((v) => v.id !== id) }),
      addPack: (packId) => mutate((n) => {
        const p = PACKS.find((x) => x.id === packId)
        p.visuals.forEach((v) => n.visuals.push({ ...v, id: nid(n, 'V') }))
      }),
      clearVisuals: () => mutate((n) => { n.visuals = [] }),
    }
  }, [mutate, state])

  const value = useMemo(() => ({ state, ...actions, fund: fundPosition(state), addDays, addMonths }), [state, actions])
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>
}
