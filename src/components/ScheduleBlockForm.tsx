import { useState, type FormEvent } from 'react'
import type { Course } from '../courses'
import { MAX_BLOCK_TITLE_LENGTH, parseTime, timeInputValue, type BlockInput } from '../schedule'

interface ScheduleBlockFormProps {
  initial: BlockInput
  courses: Course[]
  submitLabel: string
  /** Why the block can't be saved, or null to save it. */
  validate: (input: BlockInput) => string | null
  onSubmit: (input: BlockInput) => void
  onCancel: () => void
  /** Shown only when editing. */
  onDelete?: () => void
}

/** The fields for adding a time block to the day, or editing one. */
export function ScheduleBlockForm({ initial, courses, submitLabel, validate, onSubmit, onCancel, onDelete }: ScheduleBlockFormProps) {
  const [title, setTitle] = useState(initial.title)
  const [classId, setClassId] = useState(initial.classId ?? '')
  const [startText, setStartText] = useState(timeInputValue(initial.start))
  const [endText, setEndText] = useState(timeInputValue(initial.end))
  const [error, setError] = useState<string | null>(null)

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const start = parseTime(startText)
    const end = parseTime(endText, true)
    if (start === null || end === null) {
      setError('Enter a start and an end time.')
      return
    }
    const input = { title: title.trim(), classId: classId || null, start, end }
    const problem = validate(input)
    if (problem) setError(problem)
    else onSubmit(input)
  }

  const describedBy = error ? 'schedule-block-error' : undefined
  return (
    <form className="schedule-form" onSubmit={handleSubmit} noValidate>
      <div className="schedule-form-grid">
        <label className="field schedule-title-field">
          <span className="field-label">What</span>
          <input
            type="text"
            placeholder="CS 124 homework"
            value={title}
            maxLength={MAX_BLOCK_TITLE_LENGTH}
            aria-describedby={describedBy}
            onChange={(event) => {
              setTitle(event.target.value)
              setError(null)
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">Class (optional)</span>
          <select value={classId} onChange={(event) => setClassId(event.target.value)}>
            <option value="">None</option>
            {courses.map((course) => (
              <option key={course.id} value={course.id}>
                {course.code}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Start</span>
          <input
            type="time"
            step={900}
            value={startText}
            aria-describedby={describedBy}
            onChange={(event) => {
              setStartText(event.target.value)
              setError(null)
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">End</span>
          <input
            type="time"
            step={900}
            value={endText}
            aria-describedby={describedBy}
            onChange={(event) => {
              setEndText(event.target.value)
              setError(null)
            }}
          />
        </label>
      </div>
      {error && (
        <p id="schedule-block-error" className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
        {onDelete && (
          <button type="button" className="button button-danger schedule-delete" onClick={onDelete}>
            Delete
          </button>
        )}
        <button type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="submit" className="button button-primary">
          {submitLabel}
        </button>
      </div>
    </form>
  )
}
