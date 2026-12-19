import { useState } from 'react'
import type { Course } from '../courses'
import { formatExactDuration, formatHours, sessionDateFormat, sessionMs, totalsByClass, type StudySession } from '../studySessions'
import { ClassTag } from './ClassTag'
import { DonutChart } from './DonutChart'

interface StudyTimeByClassProps {
  /** The sessions in the period shown. */
  periodSessions: StudySession[]
  coursesById: Map<string, Course>
  /** How the empty message names the period, e.g. "this week" or "in Sep 21 – Sep 27". */
  periodName: string
}

/** A donut of the period's study time by class, with each class's sessions a click away. */
export function StudyTimeByClass({ periodSessions, coursesById, periodName }: StudyTimeByClassProps) {
  const [expandedClassId, setExpandedClassId] = useState<string | null>(null)
  const totals = totalsByClass(periodSessions).filter((total) => coursesById.has(total.classId))
  const periodTotalMs = totals.reduce((sum, total) => sum + total.totalMs, 0)

  return (
    <section className="card" aria-label="Study time by class">
      {totals.length === 0 ? (
        <p className="empty stats-empty">No study time {periodName}.</p>
      ) : (
        <div className="stats-body">
          <DonutChart
            slices={totals.map(({ classId, totalMs }) => {
              const course = coursesById.get(classId)!
              return { key: classId, label: course.code, color: course.color, value: totalMs }
            })}
            centerValue={formatHours(periodTotalMs)}
            centerCaption="total"
          />
          <ul className="legend">
            {totals.map(({ classId, totalMs }) => {
              const course = coursesById.get(classId)!
              const classSessions = periodSessions.filter((session) => session.classId === classId)
              const expanded = expandedClassId === classId
              return (
                <li key={classId} className="legend-item">
                  <button
                    type="button"
                    className="legend-row"
                    aria-expanded={expanded}
                    onClick={() => setExpandedClassId(expanded ? null : classId)}
                  >
                    <span className="legend-name">
                      <ClassTag course={course} />
                      {course.name && <span className="legend-subtitle">{course.name}</span>}
                    </span>
                    <span className="legend-numbers">
                      <span className="legend-time">{formatExactDuration(totalMs)}</span>
                      <span className="legend-percent">
                        {Math.round((totalMs / periodTotalMs) * 100)}%
                      </span>
                    </span>
                    <span className={expanded ? 'chevron open' : 'chevron'} aria-hidden="true">
                      ›
                    </span>
                  </button>
                  {expanded && (
                    <ul className="legend-sessions" aria-label={`${course.code} sessions`}>
                      {classSessions.map((session) => (
                        <li key={session.id} className="legend-session">
                          <span>{sessionDateFormat.format(session.startedAt)}</span>
                          <span className="legend-time">{formatExactDuration(sessionMs(session))}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </section>
  )
}
