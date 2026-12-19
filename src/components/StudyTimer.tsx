import { useEffect, useState, type FormEvent } from 'react'
import { courseLabel, type Course } from '../courses'
import { formatElapsed, type RunningTimer } from '../studySessions'
import { SCREEN_LINKS } from '../useScreen'

interface StudyTimerProps {
  courses: Course[]
  defaultClassId: string | null
  runningTimer: RunningTimer | null
  statusMessage: string | null
  onStart: (classId: string) => void
  onStop: () => void
}

export function StudyTimer({
  courses,
  defaultClassId,
  runningTimer,
  statusMessage,
  onStart,
  onStop,
}: StudyTimerProps) {
  const [chosenClassId, setChosenClassId] = useState(defaultClassId)
  const [now, setNow] = useState(() => Date.now())

  useEffect(() => {
    if (!runningTimer) return
    const intervalId = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(intervalId)
  }, [runningTimer])

  // Fall back to the first class if the chosen one was removed.
  const selectedCourse = courses.find((course) => course.id === chosenClassId) ?? courses[0]
  const runningCourse = courses.find((course) => course.id === runningTimer?.classId)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (runningTimer) {
      onStop()
    } else if (selectedCourse) {
      onStart(selectedCourse.id)
    }
  }

  return (
    <section className="card timer" aria-label="Study timer">
      <form onSubmit={handleSubmit}>
        <div className="timer-display" aria-live="polite">
          <span className={runningTimer ? 'status-dot running' : 'status-dot'} />
          <span className="timer-class">{runningCourse ? runningCourse.code : 'Not studying'}</span>
          <span className="timer-elapsed" data-testid="elapsed">
            {formatElapsed(runningTimer ? now - runningTimer.startedAt : 0)}
          </span>
        </div>

        {courses.length === 0 ? (
          <div className="timer-empty">
            <p className="empty">Add the classes you study for, then pick one here to start the timer.</p>
            <a href={SCREEN_LINKS.classes} className="button button-primary">
              Add a class
            </a>
          </div>
        ) : (
          <>
            <div className="timer-controls">
              <label className="field">
                <span className="field-label">Class</span>
                <select
                  value={runningCourse?.id ?? selectedCourse?.id}
                  onChange={(event) => setChosenClassId(event.target.value)}
                  disabled={runningTimer !== null}
                >
                  {courses.map((course) => (
                    <option key={course.id} value={course.id}>
                      {courseLabel(course)}
                    </option>
                  ))}
                </select>
              </label>
              <button
                type="submit"
                className={runningTimer ? 'button button-stop' : 'button button-primary'}
              >
                {runningTimer ? 'Stop' : 'Start'}
              </button>
            </div>
            <p className="hint" role="status">
              {statusMessage ??
                (runningTimer
                  ? 'Timer keeps running if you refresh or close the tab.'
                  : 'Pick a class, then press Start.')}{' '}
              {!runningTimer && (
                <a href={SCREEN_LINKS.classes} className="inline-link">
                  Manage classes
                </a>
              )}
            </p>
          </>
        )}
      </form>
    </section>
  )
}
