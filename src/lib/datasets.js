// Flat, Power BI-friendly tables built from the portal data.
// The same tables feed the in-app report builder and the Power BI export.
import { cohortName, userName, courseName, oppOf, learnerCompletion, submissionStatus, eligibleLearners, monthOf, learnersOf } from './selectors.js'

export function buildDatasets(s) {
  const learner = (id) => s.users.find((u) => u.id === id)
  const T = {}

  T.Learners = learnersOf(s).map((l) => ({
    LearnerID: l.id, Name: l.name, Email: l.email, Cohort: cohortName(s, l.cohortId), Mentor: userName(s, l.mentorId),
    Status: l.status === 'active' ? 'Active' : 'Inactive', JoinedDate: l.joined, JoinedMonth: monthOf(l.joined),
    CourseCompletionPct: learnerCompletion(s, l.id),
  }))

  T.Cohorts = s.cohorts.map((c) => ({ CohortID: c.id, Cohort: c.name, Learners: s.users.filter((u) => u.role === 'learner' && u.cohortId === c.id).length }))

  T.Mentors = s.users.filter((u) => u.role === 'mentor').map((m) => ({
    MentorID: m.id, Mentor: m.name, Mentees: s.users.filter((u) => u.role === 'learner' && u.mentorId === m.id && u.status === 'active').length,
  }))

  T.Opportunities = s.opportunities.map((o) => ({
    OpportunityID: o.id, Title: o.title, Type: o.type === 'internship' ? 'Internship' : 'Learnership', Employer: o.employer, Location: o.location,
    DurationMonths: o.months, MonthlyStipend: o.stipend, ClosingDate: o.closing, Status: o.status, Slots: o.slots,
  }))

  T.Applications = s.applications.map((a) => {
    const l = learner(a.learnerId), o = oppOf(s, a.oppId)
    return {
      ApplicationID: a.id, LearnerID: a.learnerId, Learner: l?.name, Cohort: cohortName(s, l?.cohortId), OpportunityID: a.oppId, Opportunity: o?.title,
      Type: o?.type === 'internship' ? 'Internship' : 'Learnership', Employer: o?.employer,
      Status: a.status[0].toUpperCase() + a.status.slice(1), AppliedDate: a.applied, AppliedMonth: monthOf(a.applied),
      PlacementStart: a.start || '', PlacementEnd: a.end || '',
    }
  })

  T.Bursaries = s.bursaries.map((b) => {
    const l = learner(b.learnerId)
    const req = s.bursaryTypes.find((t) => t.name === b.type)?.requiredDocs.length || 0
    const label = { applied: 'Applied', review: 'Under review', approved: 'Approved', disbursed: 'Disbursed', declined: 'Declined' }[b.status]
    return {
      BursaryID: b.id, LearnerID: b.learnerId, Learner: l?.name, Cohort: cohortName(s, l?.cohortId), Type: b.type, Status: label,
      RequestedAmount: b.amount, ApprovedAmount: b.approvedAmount ?? 0, PaidAmount: b.status === 'disbursed' ? (b.approvedAmount ?? b.amount) : 0,
      AppliedDate: b.applied, AppliedMonth: monthOf(b.applied), DocsUploaded: b.uploaded.length, DocsRequired: req,
    }
  })

  T.CoachingSessions = s.sessions.map((x) => {
    const l = learner(x.learnerId)
    return {
      SessionID: x.id, Mentor: userName(s, x.mentorId), LearnerID: x.learnerId, Learner: l?.name, Cohort: cohortName(s, l?.cohortId),
      Date: x.date, Month: monthOf(x.date), DurationMin: x.duration, Topic: x.topic,
      Attendance: x.scheduled ? 'Scheduled' : x.attended ? 'Attended' : 'Did not attend',
      AttendedPct: x.scheduled ? '' : x.attended ? 100 : 0,
    }
  })

  T.Assignments = s.assignments.map((a) => ({
    AssignmentID: a.id, Title: a.title, Course: courseName(s, a.courseId), Type: a.type === 'quiz' ? 'Quiz' : 'Assignment', DueDate: a.due,
    TimeLimitMin: a.timeLimit ?? '', Attempts: a.attempts ?? '', MaxMark: a.maxMark, MarksReleased: a.marksReleased ? 'Yes' : 'No',
  }))

  T.Submissions = s.assignments.flatMap((a) =>
    eligibleLearners(s, a).map((l) => {
      const st = submissionStatus(s, a, l.id)
      const sub = s.submissions.find((x) => x.assignmentId === a.id && x.learnerId === l.id)
      return {
        AssignmentID: a.id, Assignment: a.title, Course: courseName(s, a.courseId), LearnerID: l.id, Learner: l.name, Cohort: cohortName(s, l.cohortId),
        Status: st[0].toUpperCase() + st.slice(1), SubmittedPct: st === 'pending' ? '' : st === 'missing' ? 0 : 100,
        Mark: sub?.mark ?? '', MarkPct: sub?.mark != null ? Math.round((sub.mark / a.maxMark) * 100) : '', DueDate: a.due,
      }
    }),
  )

  T.NotificationLog = s.notifLog.map((n) => ({
    NotificationID: n.id, SentAt: n.at, Subject: n.subject, Audience: n.audience, Channel: n.channel, Recipients: n.recipients, Status: n.status, Source: n.source,
  }))

  return T
}
