import type { Course } from '../courses'
import { formatDuration, sessionDateFormat, sessionMs, type StudySession } from '../studySessions'
import { ClassTag } from './ClassTag'

interface SessionListProps {
  sessions: StudySession[]
  coursesById: Map<string, Course>
  onDelete: (id: string) => void
}

export function SessionList({ sessions, coursesById, onDelete }: SessionListProps) {
  const newestFirst = [...sessions].sort((a, b) => b.startedAt - a.startedAt)

  return (
    <section className="card" aria-labelledby="sessions-heading">
      <h2 id="sessions-heading" className="card-title">
        Recent sessions
      </h2>
      {newestFirst.length === 0 ? (
        <p className="empty">Sessions you finish with the timer will be listed here.</p>
      ) : (
        <ul className="session-list">
          {newestFirst.map((session) => {
            const course = coursesById.get(session.classId)
            if (!course) return null
            return (
              <li key={session.id} className="session-row">
                <span className="session-class">
                  <ClassTag course={course} />
                </span>
                <span className="session-date">{sessionDateFormat.format(session.startedAt)}</span>
                <span className="session-duration">{formatDuration(sessionMs(session))}</span>
                <button
                  type="button"
                  className="icon-button icon-button-danger"
                  aria-label={`Delete ${course.code} session`}
                  title="Delete session"
                  onClick={() => onDelete(session.id)}
                >
                  ×
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
