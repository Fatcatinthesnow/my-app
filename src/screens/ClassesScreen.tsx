import { useState } from 'react'
import { ClassExams } from '../components/ClassExams'
import { ClassForm } from '../components/ClassForm'
import { nextCourseColor, type Course, type CourseInput } from '../courses'
import type { Exam, ExamInput } from '../exams'
import { dayKey } from '../studyPlan'
import { formatHours, totalsByClass, type StudySession } from '../studySessions'

interface ClassesScreenProps {
  courses: Course[]
  sessions: StudySession[]
  runningClassId: string | null
  exams: Exam[]
  onAddExam: (classId: string, input: ExamInput) => void
  onRemoveExam: (id: string) => void
  onAdd: (input: CourseInput) => void
  onUpdate: (id: string, input: CourseInput) => void
  onRemove: (id: string) => void
}

export function ClassesScreen({
  courses,
  sessions,
  runningClassId,
  exams,
  onAddExam,
  onRemoveExam,
  onAdd,
  onUpdate,
  onRemove,
}: ClassesScreenProps) {
  const [editingId, setEditingId] = useState<string | null>(null)
  const [confirmingRemoveId, setConfirmingRemoveId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  const [addFormKey, setAddFormKey] = useState(0)
  // Fixed when the screen opens, like the rest of the app's "today".
  const [today] = useState(() => dayKey(Date.now()))

  const totalsById = new Map(totalsByClass(sessions).map((total) => [total.classId, total.totalMs]))
  const sessionCounts = new Map<string, number>()
  for (const session of sessions) {
    sessionCounts.set(session.classId, (sessionCounts.get(session.classId) ?? 0) + 1)
  }

  return (
    <div className="classes">
      <section className="card" aria-labelledby="add-class-heading">
        <h2 id="add-class-heading" className="card-title">
          Add a class
        </h2>
        {/* Changing `key` remounts the form, clearing it and picking a fresh color after each add. */}
        <ClassForm
          key={addFormKey}
          initial={{ code: '', name: '', color: nextCourseColor(courses) }}
          courses={courses}
          submitLabel="Add class"
          onSubmit={(input) => {
            onAdd(input)
            setAddFormKey(addFormKey + 1)
            setStatusMessage(`Added ${input.code}.`)
          }}
        />
        {statusMessage && (
          <p className="hint" role="status">
            {statusMessage}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="your-classes-heading">
        <h2 id="your-classes-heading" className="card-title">
          Your classes
        </h2>
        {courses.length === 0 ? (
          <p className="empty">No classes yet. Add one above to choose it in the timer.</p>
        ) : (
          <ul className="class-list">
            {courses.map((course) => {
              const sessionCount = sessionCounts.get(course.id) ?? 0
              const isRunning = course.id === runningClassId

              if (editingId === course.id) {
                return (
                  <li key={course.id} className="class-row editing">
                    <ClassForm
                      initial={course}
                      courses={courses}
                      editingId={course.id}
                      submitLabel="Save"
                      onSubmit={(input) => {
                        onUpdate(course.id, input)
                        setEditingId(null)
                        setStatusMessage(`Saved ${input.code}.`)
                      }}
                      onCancel={() => setEditingId(null)}
                    />
                  </li>
                )
              }

              return (
                <li key={course.id} className="class-row">
                  <span className="color-dot large" style={{ background: course.color }} aria-hidden="true" />
                  <span className="class-info">
                    <span className="class-code">{course.code}</span>
                    {course.name && <span className="class-name">{course.name}</span>}
                  </span>
                  <span className="class-stats">
                    {formatHours(totalsById.get(course.id) ?? 0)} · {sessionCount}{' '}
                    {sessionCount === 1 ? 'session' : 'sessions'}
                  </span>
                  {confirmingRemoveId === course.id ? (
                    <span className="class-actions confirm">
                      <span className="confirm-text">
                        {sessionCount > 0
                          ? `Remove ${course.code} and its ${sessionCount} ${sessionCount === 1 ? 'session' : 'sessions'}?`
                          : `Remove ${course.code}?`}
                      </span>
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => setConfirmingRemoveId(null)}
                      >
                        Cancel
                      </button>
                      <button
                        type="button"
                        className="button button-danger"
                        onClick={() => {
                          onRemove(course.id)
                          setConfirmingRemoveId(null)
                          setStatusMessage(`Removed ${course.code}.`)
                        }}
                      >
                        Remove
                      </button>
                    </span>
                  ) : (
                    <span className="class-actions">
                      <button
                        type="button"
                        className="button button-secondary"
                        onClick={() => {
                          setEditingId(course.id)
                          setConfirmingRemoveId(null)
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="button button-secondary"
                        disabled={isRunning}
                        title={isRunning ? 'Stop the timer before removing this class' : undefined}
                        onClick={() => setConfirmingRemoveId(course.id)}
                      >
                        Remove
                      </button>
                    </span>
                  )}
                  <ClassExams
                    classCode={course.code}
                    exams={exams.filter((exam) => exam.classId === course.id)}
                    today={today}
                    onAdd={(input) => {
                      onAddExam(course.id, input)
                      setStatusMessage(`Added ${course.code} ${input.name}.`)
                    }}
                    onRemove={(exam) => {
                      onRemoveExam(exam.id)
                      setStatusMessage(`Removed ${course.code} ${exam.name}.`)
                    }}
                  />
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
