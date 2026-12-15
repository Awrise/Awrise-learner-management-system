// Sample data only. Names, employers and amounts are invented for illustration.
// Generated with a seeded random so the prototype always opens with the same picture.
import { TODAY, addDays, addMonths } from '../lib/format.js'

function rng(seed) {
  return function () {
    seed |= 0
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

const FIRST = ['Kagiso', 'Lwazi', 'Palesa', 'Themba', 'Nandi', 'Bongani', 'Refilwe', 'Mpho', 'Karabo', 'Sizwe', 'Anele', 'Tshepo', 'Lindiwe', 'Siyabonga', 'Busisiwe', 'Katlego', 'Ntombi', 'Junaid', 'Charlene', 'Aphiwe', 'Zodwa', 'Tumelo', 'Amahle', 'Given', 'Rethabile', 'Yusuf']
const SURN = ['Ndlovu', 'Sithole', 'Molefe', 'Dube', 'Naidoo', 'Pretorius', 'Mthembu', 'Radebe', 'Khoza', 'Botha', 'Zwane', 'Maseko', 'Tshabalala', 'Ngcobo', 'Mabaso', 'Jacobs', 'Petersen', 'Mkhize', 'Baloyi', 'Nel', 'Msimang', 'Phiri', 'Lekota', 'Gumede', 'Sibiya', 'Adams']

export const BURSARY_TYPES_SEED = [
  { id: 'BT1', name: 'Tuition', requiredDocs: ['ID copy', 'Proof of registration', 'Proof of address'] },
  { id: 'BT2', name: 'Data & devices', requiredDocs: ['ID copy', 'Proof of address'] },
  { id: 'BT3', name: 'Transport', requiredDocs: ['ID copy', 'Proof of address'] },
]

export function buildSeed() {
  const r = rng(2026)
  const shuffle = (a) => {
    const x = [...a]
    for (let i = x.length - 1; i > 0; i--) {
      const j = Math.floor(r() * (i + 1))
      ;[x[i], x[j]] = [x[j], x[i]]
    }
    return x
  }
  const between = (a, b) => a + Math.floor(r() * (b - a + 1))
  const randDate = (from, to) => addDays(from, between(0, Math.round((new Date(to) - new Date(from)) / 86400000)))
  let seq = 1000
  const nid = (p) => `${p}${++seq}`

  // ---------- cohorts, people ----------
  const cohorts = [
    { id: 'C-A', name: 'Cohort A · Digital & Data' },
    { id: 'C-B', name: 'Cohort B · Business Admin' },
    { id: 'C-C', name: 'Cohort C · Green Skills' },
    { id: 'C-D', name: 'Cohort D · Customer Service' },
  ]
  const mentors = [
    { id: 'M1', name: 'Sipho Dlamini' },
    { id: 'M2', name: 'Nomsa Zulu' },
    { id: 'M3', name: 'Pieter van Wyk' },
    { id: 'M4', name: 'Ayanda Cele' },
  ]
  const slug = (s) => s.toLowerCase().replace(/[^a-z]+/g, '.').replace(/^\.|\.$/g, '')
  const users = []
  users.push({ id: 'A1', name: 'Zanele Mahlangu', email: 'zanele.mahlangu@awrise.example', role: 'administrator', status: 'active', cohortId: null, mentorId: null, joined: '2026-01-12' })
  users.push({ id: 'A2', name: 'Thabang Modisadife', email: 'thabang.modisadife@awrise.example', role: 'administrator', status: 'active', cohortId: null, mentorId: null, joined: '2026-01-12' })
  mentors.forEach((m, i) =>
    users.push({ id: m.id, name: m.name, email: `${slug(m.name)}@awrise.example`, role: 'mentor', status: 'active', cohortId: null, mentorId: null, joined: `2026-0${i + 1}-15` }),
  )

  const named = { 0: 'Lerato Mokoena', 2: 'Naledi Khumalo', 4: 'Thando Nkosi' }
  const used = new Set(Object.values(named))
  const N = 52
  const learners = []
  for (let i = 0; i < N; i++) {
    let name = named[i]
    while (!name) {
      const c = `${FIRST[between(0, FIRST.length - 1)]} ${SURN[between(0, SURN.length - 1)]}`
      if (!used.has(c)) { name = c; used.add(c) }
    }
    const active = i < 48
    const joined = i >= 42 && i < 48 ? `2026-12-0${(i % 6) + 1}` : randDate('2026-03-02', '2026-10-30')
    learners.push({
      id: `L${String(i + 1).padStart(3, '0')}`,
      name,
      email: `${slug(name)}@mail.example`,
      role: 'learner',
      status: active ? 'active' : 'inactive',
      cohortId: cohorts[i % 4].id,
      mentorId: mentors[i % 4].id,
      joined,
    })
  }
  users.push(...learners)
  const L = (i) => learners[i]
  const activeLearners = learners.filter((l) => l.status === 'active')

  // ---------- courses & progress ----------
  const courses = [
    { id: 'CR1', name: 'Digital Literacy', description: 'Everyday computer, internet and online safety skills.', modules: 6, cohortIds: ['C-A', 'C-B', 'C-C', 'C-D'] },
    { id: 'CR2', name: 'Workplace Readiness', description: 'CVs, interviews, communication and professional conduct.', modules: 8, cohortIds: ['C-A', 'C-B', 'C-C', 'C-D'] },
    { id: 'CR3', name: 'Financial Literacy', description: 'Budgeting, saving, debt and your first payslip.', modules: 5, cohortIds: ['C-A', 'C-B'] },
    { id: 'CR4', name: 'Customer Service Basics', description: 'Serving customers with confidence and care.', modules: 5, cohortIds: ['C-C', 'C-D'] },
  ]
  const progress = {}
  for (const l of learners) {
    const base = 35 + r() * 55
    progress[l.id] = {}
    courses.filter((c) => c.cohortIds.includes(l.cohortId)).forEach((c) => {
      progress[l.id][c.id] = Math.max(0, Math.min(100, Math.round(base + (r() - 0.5) * 24)))
    })
  }
  const completionOf = () => {
    const per = courses.map((c) => {
      const ps = activeLearners.map((l) => progress[l.id][c.id]).filter((x) => x !== undefined)
      return ps.reduce((a, b) => a + b, 0) / (ps.length || 1)
    })
    return per.reduce((a, b) => a + b, 0) / per.length
  }
  for (let pass = 0; pass < 6; pass++) {
    const shift = 63.6 - completionOf()
    for (const l of learners) for (const k in progress[l.id]) progress[l.id][k] = Math.max(0, Math.min(100, Math.round(progress[l.id][k] + shift)))
  }
  Object.keys(progress['L001']).forEach((k) => (progress['L001'][k] = 72))
  Object.keys(progress['L005']).forEach((k) => (progress['L005'][k] = 28))

  // ---------- assignments & submissions ----------
  const ALL = cohorts.map((c) => c.id)
  const assignments = [
    { id: 'AS1', courseId: 'CR2', title: 'Build a one-page CV', type: 'assignment', due: '2026-12-12', cohortIds: ['C-A', 'C-B'], maxMark: 100, timeLimit: null, attempts: null, marksReleased: false },
    { id: 'AS2', courseId: 'CR1', title: 'Digital safety quiz', type: 'quiz', due: '2026-12-18', cohortIds: ALL, maxMark: 20, timeLimit: 20, attempts: 2, marksReleased: false },
    { id: 'AS3', courseId: 'CR3', title: 'Budget your first salary', type: 'assignment', due: '2026-12-15', cohortIds: ['C-A', 'C-B'], maxMark: 50, timeLimit: null, attempts: null, marksReleased: false },
    { id: 'AS4', courseId: 'CR4', title: 'Customer role-play reflection', type: 'assignment', due: '2026-12-08', cohortIds: ['C-C', 'C-D'], maxMark: 40, timeLimit: null, attempts: null, marksReleased: false },
    { id: 'AS5', courseId: 'CR1', title: 'Spreadsheet basics task', type: 'assignment', due: '2026-11-27', cohortIds: ALL, maxMark: 50, timeLimit: null, attempts: null, marksReleased: true },
    { id: 'AS6', courseId: 'CR2', title: 'Interview skills quiz', type: 'quiz', due: '2026-11-20', cohortIds: ALL, maxMark: 25, timeLimit: 30, attempts: 1, marksReleased: false },
  ]
  const submissions = []
  for (const a of assignments) {
    const eligible = activeLearners.filter((l) => a.cohortIds.includes(l.cohortId))
    const order = shuffle(eligible)
    let missing
    if (a.id === 'AS1') missing = 9
    else if (a.due >= TODAY) missing = Math.round(eligible.length * (a.id === 'AS2' ? 0.75 : 0.6))
    else missing = Math.round(eligible.length * 0.12)
    order.slice(missing).forEach((l) => {
      const late = a.due < TODAY && r() < 0.15
      submissions.push({
        assignmentId: a.id,
        learnerId: l.id,
        submittedOn: late ? addDays(a.due, between(1, 3)) : addDays(a.due, -between(0, 6)),
        late,
        mark: a.due < TODAY ? Math.round(a.maxMark * (0.45 + r() * 0.5)) : null,
      })
    })
  }

  // ---------- opportunities & applications ----------
  const opportunities = [
    { id: 'O1', type: 'internship', title: 'Junior Data Capturer', employer: 'Ubuntu Tech Hub', location: 'Johannesburg', months: 6, stipend: 3500, closing: '2026-12-20', status: 'open', slots: 3, requirements: 'Matric, basic computer skills' },
    { id: 'O2', type: 'internship', title: 'IT Support Intern', employer: 'Ubuntu Tech Hub', location: 'Johannesburg', months: 12, stipend: 4200, closing: '2026-12-18', status: 'open', slots: 2, requirements: 'Matric, interest in IT support' },
    { id: 'O3', type: 'internship', title: 'Warehouse Admin Intern', employer: 'Kopano Logistics', location: 'Pretoria', months: 6, stipend: 3200, closing: '2026-12-15', status: 'open', slots: 2, requirements: 'Matric, attention to detail' },
    { id: 'O4', type: 'internship', title: 'Retail Operations Intern', employer: 'Sunrise Retail Group', location: 'Soweto', months: 6, stipend: 3000, closing: '2026-12-13', status: 'open', slots: 4, requirements: 'Matric, customer-facing skills' },
    { id: 'O5', type: 'internship', title: 'Solar Install Assistant', employer: 'Greenfield Energy', location: 'Midrand', months: 9, stipend: 3800, closing: '2026-11-30', status: 'closed', slots: 2, requirements: 'Matric with Maths or Technical Maths' },
    { id: 'O6', type: 'learnership', title: 'Business Administration NQF 4', employer: 'Mthunzi Health Services', location: 'Johannesburg', months: 12, stipend: 3600, closing: '2026-12-22', status: 'open', slots: 5, requirements: 'Matric, certified ID copy' },
    { id: 'O7', type: 'learnership', title: 'Customer Service NQF 3', employer: 'Sunrise Retail Group', location: 'Soweto', months: 12, stipend: 3300, closing: '2027-01-10', status: 'open', slots: 6, requirements: 'Grade 11 or higher' },
    { id: 'O8', type: 'learnership', title: 'IT Systems Support NQF 5', employer: 'Ubuntu Tech Hub', location: 'Johannesburg', months: 12, stipend: 4500, closing: '2027-01-15', status: 'open', slots: 3, requirements: 'Matric with Maths Literacy or better' },
    { id: 'O9', type: 'internship', title: 'Community Health Intern', employer: 'Mthunzi Health Services', location: 'Johannesburg', months: 6, stipend: 3100, closing: '2027-02-01', status: 'draft', slots: 2, requirements: 'Matric' },
  ]
  const oppOf = (id) => opportunities.find((o) => o.id === id)
  const appStatuses = [...Array(12).fill('received'), ...Array(8).fill('shortlisted'), ...Array(2).fill('accepted'), ...Array(4).fill('placed'), ...Array(11).fill('declined')]
  const openOpps = opportunities.filter((o) => o.status !== 'draft')
  const appPool = shuffle(activeLearners)
  const applications = shuffle(appStatuses).map((status, i) => {
    const learner = appPool[i % appPool.length]
    const opp = openOpps[(i * 5 + between(0, 2)) % openOpps.length]
    const applied = randDate('2026-11-01', '2026-12-10')
    const app = { id: nid('AP'), learnerId: learner.id, oppId: opp.id, status, applied, start: null, end: null }
    if (status === 'placed') { app.start = '2027-01-12'; app.end = addMonths('2027-01-12', opp.months) }
    return app
  })

  // spread the four placements across different host employers
  applications.filter((a) => a.status === 'placed').forEach((a, i) => {
    const o = oppOf(['O1', 'O3', 'O6', 'O7'][i])
    a.oppId = o.id
    a.end = addMonths(a.start, o.months)
  })

  // ---------- bursaries ----------
  const bursaryTypes = BURSARY_TYPES_SEED
  const typeByName = Object.fromEntries(bursaryTypes.map((t) => [t.name, t]))
  const pool = shuffle(activeLearners.filter((l) => !['L001', 'L003'].includes(l.id)))
  let pi = 0
  const mkB = (learnerId, type, amount, status, extra = {}) => ({
    id: nid('B'),
    learnerId,
    type,
    amount,
    status,
    applied: randDate('2026-02-01', '2026-11-28'),
    uploaded: [...typeByName[type].requiredDocs],
    approvedAmount: ['approved', 'disbursed'].includes(status) ? amount : null,
    decidedBy: null,
    decidedOn: null,
    disbursedOn: null,
    note: '',
    ...extra,
  })
  const bursaries = []
  const disb = [8000, 6500, 9000, 7200, 5400, 12000, 8800, 6000, 9500, 7000, 7000]
  disb.forEach((amt, i) => {
    const type = amt >= 8000 ? 'Tuition' : i % 2 ? 'Data & devices' : 'Transport'
    const b = mkB(pool[pi++].id, type, amt, 'disbursed')
    b.decidedBy = 'Zanele Mahlangu'
    b.decidedOn = addDays(b.applied, 9)
    b.disbursedOn = addDays(b.applied, 16)
    bursaries.push(b)
  })
  ;[15000, 12000, 9000, 5000].forEach((amt, i) => {
    const b = mkB(pool[pi++].id, i < 3 ? 'Tuition' : 'Data & devices', amt, 'approved')
    b.applied = randDate('2026-10-01', '2026-11-20')
    b.decidedBy = 'Zanele Mahlangu'
    b.decidedOn = addDays(b.applied, 8)
    bursaries.push(b)
  })
  bursaries.push(mkB('L003', 'Tuition', 28000, 'review', { applied: '2026-12-03', note: 'Mentor: “Strong case, top of cohort”' }))
  bursaries.push(mkB('L001', 'Transport', 1200, 'review', { applied: '2026-12-04', uploaded: ['ID copy'] }))
  bursaries.push(mkB(pool[pi++].id, 'Data & devices', 4500, 'applied', { applied: '2026-12-08' }))
  bursaries.push(mkB(pool[pi++].id, 'Transport', 2400, 'applied', { applied: '2026-12-09', uploaded: ['ID copy'] }))
  bursaries.push(mkB(pool[pi++].id, 'Tuition', 9000, 'applied', { applied: '2026-12-10', uploaded: ['ID copy', 'Proof of address'] }))
  const dec = mkB(pool[pi++].id, 'Tuition', 14000, 'declined', { applied: '2026-10-12', note: 'Outside funding criteria' })
  dec.decidedBy = 'Zanele Mahlangu'
  dec.decidedOn = '2026-10-20'
  bursaries.push(dec)

  // ---------- coaching ----------
  const topics = ['Goal setting', 'CV and interview prep', 'Time management', 'Wellbeing check-in', 'Course progress', 'Bursary and finances', 'Workplace readiness']
  const neglectedIdx = [4, 7, 11, 19, 26, 33, 38]
  const neglected = new Set(neglectedIdx.map((i) => L(i).id))
  const sessions = []
  const workdays = ['2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11']
  const mk = (l, date, attended = true, scheduled = false) =>
    sessions.push({ id: nid('S'), mentorId: l.mentorId, learnerId: l.id, date, duration: [30, 45, 60][between(0, 2)], topic: topics[between(0, topics.length - 1)], attended, scheduled })
  activeLearners.forEach((l, i) => {
    if (neglected.has(l.id)) {
      mk(l, randDate('2026-08-10', '2026-10-12'))
      return
    }
    mk(l, workdays[i % workdays.length], i % 14 !== 3)
    for (let k = 0; k < between(1, 2); k++) mk(l, randDate('2026-09-01', '2026-11-28'), r() > 0.08)
  })
  const upcoming = ['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-18']
  shuffle(activeLearners.filter((l) => !neglected.has(l.id))).slice(0, 6).forEach((l, i) => mk(l, upcoming[i], null, true))
  sessions.sort((a, b) => (a.date < b.date ? 1 : -1))
  const flags = [
    { id: 'F1', learnerId: 'L005', mentorId: 'M1', raised: '2026-12-09', reason: 'Missed two sessions and has not submitted work since November.', status: 'open', response: '', respondedOn: null },
    { id: 'F2', learnerId: L(11).id, mentorId: 'M4', raised: '2026-11-18', reason: 'Not attending sessions; mentor unable to reach learner.', status: 'resolved', response: 'Called learner. Data issue resolved with a data bursary.', respondedOn: '2026-11-20' },
  ]

  // ---------- notifications ----------
  const templates = [
    { id: 'T1', name: 'Assignment reminder', subject: 'Reminder: {assignment} is due {date}', body: 'Hi {name}, this is a reminder that "{assignment}" is due on {date}. Open the portal to submit your work.' },
    { id: 'T2', name: 'Application update', subject: 'Your application has been updated', body: 'Hi {name}, there is an update on your application. Sign in to see the next step.' },
    { id: 'T3', name: 'Session reminder', subject: 'Your coaching session is coming up', body: 'Hi {name}, a reminder of your coaching session with your mentor. Please confirm your attendance.' },
    { id: 'T4', name: 'Announcement', subject: 'Message from AWRISE', body: 'Hi {name}, ' },
    { id: 'T5', name: 'Document request', subject: 'We need one more document', body: 'Hi {name}, please upload the missing document for your bursary application so we can review it.' },
  ]
  const rules = [
    { id: 'R1', name: 'Assignment due in 3 days', trigger: 'assignment_due', days: 3, templateId: 'T1', channels: ['in-app', 'email'], enabled: true },
    { id: 'R2', name: 'Assignment due tomorrow', trigger: 'assignment_due', days: 1, templateId: 'T1', channels: ['in-app', 'email'], enabled: true },
    { id: 'R3', name: 'Coaching session tomorrow', trigger: 'session', days: 1, templateId: 'T3', channels: ['in-app', 'email'], enabled: true },
    { id: 'R4', name: 'Bursary document missing for 5 days', trigger: 'bursary_docs', days: 5, templateId: 'T5', channels: ['in-app', 'email'], enabled: false },
  ]
  const at = (d, t) => `${d}T${t}:00.000Z`
  const notifLog = [
    { id: nid('N'), at: at('2026-12-10', '16:00'), subject: 'Reminder: Build a one-page CV is due 12 Dec', audience: 'Learners who have not submitted (9)', channel: 'In-app + email', recipients: 9, status: 'Delivered', source: 'Automatic rule' },
    { id: nid('N'), at: at('2026-12-09', '08:30'), subject: 'Your application has been updated', audience: 'Individual', channel: 'In-app + email', recipients: 1, status: 'Delivered', source: 'Manual' },
    { id: nid('N'), at: at('2026-12-08', '09:00'), subject: 'Year-end office hours', audience: 'Everyone', channel: 'In-app + email', recipients: 56, status: 'Delivered', source: 'Manual' },
    { id: nid('N'), at: at('2026-12-07', '09:15'), subject: 'Your coaching session is coming up', audience: 'Cohort B · Business Admin', channel: 'Email', recipients: 12, status: 'Failed', source: 'Automatic rule' },
    { id: nid('N'), at: at('2026-12-04', '10:00'), subject: 'Reminder: Customer role-play reflection is due 8 Dec', audience: 'Cohort C and D', channel: 'In-app + email', recipients: 20, status: 'Delivered', source: 'Automatic rule' },
  ]

  const audit = [
    { id: nid('AU'), at: at('2026-12-02', '11:20'), actor: 'Zanele Mahlangu', action: 'Bursary disbursed', detail: 'R7 000 paid to a Transport bursary learner' },
    { id: nid('AU'), at: at('2026-11-24', '14:05'), actor: 'Zanele Mahlangu', action: 'Role changed', detail: 'Ayanda Cele set as mentor' },
    { id: nid('AU'), at: at('2026-11-20', '09:12'), actor: 'Thabang Modisadife', action: 'Opportunity published', detail: 'Business Administration NQF 4 (Mthunzi Health Services)' },
    { id: nid('AU'), at: at('2026-10-20', '15:40'), actor: 'Zanele Mahlangu', action: 'Bursary declined', detail: 'R14 000 Tuition · outside funding criteria' },
  ]

  return {
    version: 1,
    seq,
    session: null,
    fund: { year: 2026, total: 150000 },
    bursaryTypes,
    cohorts,
    users,
    courses,
    progress,
    assignments,
    submissions,
    opportunities,
    applications,
    bursaries,
    sessions,
    flags,
    templates,
    rules,
    notifLog,
    audit,
    visuals: [],
  }
}
