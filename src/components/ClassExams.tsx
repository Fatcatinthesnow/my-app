import { useState, type FormEvent } from 'react'
import { formatExamDate, MAX_EXAM_NAME_LENGTH, upcomingExams, validateExam, type Exam, type ExamInput } from '../exams'

interface ClassExamsProps {
  classCode: string
  /** This class's exams. */
  exams: Exam[]
  today: string
  onAdd: (input: ExamInput) => void
  onRemove: (exam: Exam) => void
}

/** A class's upcoming exams on the Classes screen, with a small form to add one. */
export function ClassExams({ classCode, exams, today, onAdd, onRemove }: ClassExamsProps) {
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [date, setDate] = useState('')
  const [error, setError] = useState<string | null>(null)
  const upcoming = upcomingExams(exams, today)
  const errorId = `${classCode}-exam-error`.replace(/\s+/g, '-')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const input = { name: name.trim(), date }
    const problem = validateExam(input, today)
    if (problem) {
      setError(problem)
      return
    }
    onAdd(input)
    setAdding(false)
    setName('')
    setDate('')
  }

  return (
    <div className="class-exams">
      {upcoming.length > 0 && (
        <ul className="exam-chips" aria-label={`${classCode} exams`}>
          {upcoming.map((exam) => (
            <li key={exam.id} className="exam-chip">
              {exam.name} · {formatExamDate(exam.date)}
              <button
                type="button"
                className="exam-chip-remove"
                aria-label={`Remove ${classCode} ${exam.name}`}
                onClick={() => onRemove(exam)}
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}
      {adding ? (
        <form className="exam-form" onSubmit={handleSubmit} noValidate>
          <label className="field">
            <span className="field-label">Exam</span>
            <input
              type="text"
              placeholder="Midterm 2"
              value={name}
              maxLength={MAX_EXAM_NAME_LENGTH}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setName(event.target.value)
                setError(null)
              }}
            />
          </label>
          <label className="field">
            <span className="field-label">Date</span>
            <input
              type="date"
              value={date}
              min={today}
              aria-describedby={error ? errorId : undefined}
              onChange={(event) => {
                setDate(event.target.value)
                setError(null)
              }}
            />
          </label>
          <div className="form-actions">
            <button
              type="button"
              className="button button-secondary"
              onClick={() => {
                setAdding(false)
                setError(null)
              }}
            >
              Cancel
            </button>
            <button type="submit" className="button button-primary">
              Add exam
            </button>
          </div>
          {error && (
            <p id={errorId} className="field-error" role="alert">
              {error}
            </p>
          )}
        </form>
      ) : (
        <button
          type="button"
          className="button button-secondary exam-add"
          aria-label={`Add an exam for ${classCode}`}
          onClick={() => setAdding(true)}
        >
          + Add exam
        </button>
      )}
    </div>
  )
}
