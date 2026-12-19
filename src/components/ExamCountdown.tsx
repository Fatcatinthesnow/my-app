import { useState } from 'react'
import type { Course } from '../courses'
import { countdownLabel, formatExamDate, recentStudyMs, upcomingExams, type Exam } from '../exams'
import { dayKey } from '../studyPlan'
import { formatHours, type StudySession } from '../studySessions'

interface ExamCountdownProps {
  exams: Exam[]
  coursesById: Map<string, Course>
  sessions: StudySession[]
}

/** The Timer screen's countdown to each upcoming exam, with how much its class was studied this past week. */
export function ExamCountdown({ exams, coursesById, sessions }: ExamCountdownProps) {
  // Fixed when the Timer screen opens, like the rest of the app's "today".
  const [now] = useState(() => Date.now())
  const today = dayKey(now)
  const upcoming = upcomingExams(exams, today).filter((exam) => coursesById.has(exam.classId))

  return (
    <section className="card" aria-labelledby="exams-heading">
      <h2 id="exams-heading" className="card-title">
        Upcoming exams
      </h2>
      {upcoming.length === 0 ? (
        <p className="empty">
          No exams coming up. <a href="#/study/classes">Add exam dates</a> to your classes to count down to them here.
        </p>
      ) : (
        <ul className="exam-countdown">
          {upcoming.map((exam) => {
            const course = coursesById.get(exam.classId)!
            const countdown = countdownLabel(exam.date, today)
            return (
              <li key={exam.id} className="exam-row">
                <span className="color-dot" style={{ background: course.color }} aria-hidden="true" />
                <span className="exam-row-main">
                  <span className="exam-row-title">
                    {course.code} {exam.name}
                  </span>
                  <span className="exam-row-detail">
                    {formatExamDate(exam.date)} · {formatHours(recentStudyMs(sessions, course.id, now))} studied in the last 7
                    days
                  </span>
                </span>
                <span className={countdown === 'Today' || countdown === 'Tomorrow' ? 'exam-countdown-days soon' : 'exam-countdown-days'}>
                  {countdown}
                </span>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
