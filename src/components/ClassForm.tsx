import { useState, type FormEvent } from 'react'
import {
  COURSE_COLORS,
  MAX_CODE_LENGTH,
  MAX_NAME_LENGTH,
  validateCourse,
  type Course,
  type CourseInput,
} from '../courses'

interface ClassFormProps {
  initial: CourseInput
  courses: Course[]
  editingId?: string
  submitLabel: string
  onSubmit: (input: CourseInput) => void
  onCancel?: () => void
}

/** The fields for adding a class or editing one: code, optional name, and color. */
export function ClassForm({ initial, courses, editingId, submitLabel, onSubmit, onCancel }: ClassFormProps) {
  const [code, setCode] = useState(initial.code)
  const [name, setName] = useState(initial.name)
  const [color, setColor] = useState(initial.color)
  const [error, setError] = useState<string | null>(null)
  const idPrefix = editingId ?? 'new'

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const input = { code: code.trim(), name: name.trim(), color }
    const problem = validateCourse(input, courses, editingId)
    if (problem) {
      setError(problem)
    } else {
      onSubmit(input)
    }
  }

  return (
    <form className="class-form" onSubmit={handleSubmit} noValidate>
      <div className="class-form-fields">
        <label className="field field-code">
          <span className="field-label">Code</span>
          <input
            type="text"
            placeholder="CS 124"
            value={code}
            maxLength={MAX_CODE_LENGTH}
            aria-invalid={error !== null}
            aria-describedby={error ? `${idPrefix}-error` : undefined}
            onChange={(event) => {
              setCode(event.target.value)
              setError(null)
            }}
          />
        </label>
        <label className="field">
          <span className="field-label">Name (optional)</span>
          <input
            type="text"
            placeholder="Intro to Computer Science"
            value={name}
            maxLength={MAX_NAME_LENGTH}
            onChange={(event) => setName(event.target.value)}
          />
        </label>
      </div>
      <div className="class-form-footer">
        <div className="swatches" role="radiogroup" aria-label="Color">
          {COURSE_COLORS.map((swatch) => (
            <button
              key={swatch}
              type="button"
              role="radio"
              aria-checked={swatch === color}
              aria-label={`Color ${swatch}`}
              className={swatch === color ? 'swatch selected' : 'swatch'}
              style={{ background: swatch }}
              onClick={() => setColor(swatch)}
            />
          ))}
        </div>
        <div className="form-actions">
          {onCancel && (
            <button type="button" className="button button-secondary" onClick={onCancel}>
              Cancel
            </button>
          )}
          <button type="submit" className="button button-primary">
            {submitLabel}
          </button>
        </div>
      </div>
      {error && (
        <p id={`${idPrefix}-error`} className="field-error" role="alert">
          {error}
        </p>
      )}
    </form>
  )
}
