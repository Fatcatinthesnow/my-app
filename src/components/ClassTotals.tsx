import type { Course } from '../courses'
import { formatHours, type ClassTotal } from '../studySessions'
import { SCREEN_LINKS } from '../useScreen'
import { ClassTag } from './ClassTag'

interface ClassTotalsProps {
  totals: ClassTotal[]
  coursesById: Map<string, Course>
}

export function ClassTotals({ totals, coursesById }: ClassTotalsProps) {
  const largestTotal = totals[0]?.totalMs ?? 0

  return (
    <section className="card" aria-labelledby="totals-heading">
      <div className="card-header">
        <h2 id="totals-heading" className="card-title">
          Hours by class
        </h2>
        {totals.length > 0 && (
          <a href={SCREEN_LINKS.overview} className="inline-link">
            See overview
          </a>
        )}
      </div>
      {totals.length === 0 ? (
        <p className="empty">No study time yet. Your totals will show up here.</p>
      ) : (
        <ul className="totals-list">
          {totals.map(({ classId, totalMs }) => {
            const course = coursesById.get(classId)
            if (!course) return null
            return (
              <li key={classId}>
                <a href={SCREEN_LINKS.overview} className="totals-row">
                  <span className="totals-label">
                    <ClassTag course={course} />
                    <span className="totals-hours">{formatHours(totalMs)}</span>
                  </span>
                  <span className="bar" aria-hidden="true">
                    <span
                      className="bar-fill"
                      style={{
                        width: `${largestTotal > 0 ? (totalMs / largestTotal) * 100 : 0}%`,
                        background: course.color,
                      }}
                    />
                  </span>
                </a>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
