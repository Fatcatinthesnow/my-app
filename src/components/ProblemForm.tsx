import { useState, type FormEvent } from 'react'
import {
  DIFFICULTY_LABELS,
  MAX_NOTES_LENGTH,
  MAX_PROBLEM_NUMBER,
  MAX_TITLE_LENGTH,
  TOPICS,
  type Difficulty,
  type ProblemInput,
  type Topic,
} from '../leetcode'

interface ProblemFormProps {
  initial: ProblemInput
  /** Keeps field ids unique when several forms are open. */
  idPrefix: string
  submitLabel: string
  today: string
  /** Why the input can't be saved, or null to save it. */
  validate: (input: ProblemInput) => string | null
  onSubmit: (input: ProblemInput) => void
  onCancel: () => void
}

/** The fields for logging a solved LeetCode problem, or editing one. */
export function ProblemForm({ initial, idPrefix, submitLabel, today, validate, onSubmit, onCancel }: ProblemFormProps) {
  const [input, setInput] = useState(initial)
  // Kept as typed, so a blank box means "no number" and a half-typed one isn't rewritten.
  const [numberText, setNumberText] = useState(initial.number === null ? '' : String(initial.number))
  const [error, setError] = useState<string | null>(null)
  const errorId = `${idPrefix}-error`

  function change(update: Partial<ProblemInput>) {
    setInput((previous) => ({ ...previous, ...update }))
    setError(null)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmedNumber = numberText.trim()
    const trimmed = {
      ...input,
      number: trimmedNumber === '' ? null : Number(trimmedNumber),
      title: input.title.trim(),
      url: input.url.trim(),
      notes: input.notes.trim(),
    }
    const problem = validate(trimmed)
    if (problem) setError(problem)
    else onSubmit(trimmed)
  }

  const describedBy = error ? errorId : undefined
  return (
    <form className="problem-form" onSubmit={handleSubmit} noValidate>
      <div className="problem-form-grid">
        <label className="field problem-number-field">
          <span className="field-label">Number</span>
          <input
            type="text"
            inputMode="numeric"
            placeholder="1"
            value={numberText}
            maxLength={String(MAX_PROBLEM_NUMBER).length}
            aria-describedby={describedBy}
            onChange={(event) => {
              setNumberText(event.target.value)
              setError(null)
            }}
          />
        </label>
        <label className="field problem-title-field">
          <span className="field-label">Title</span>
          <input
            type="text"
            placeholder="Two Sum"
            value={input.title}
            maxLength={MAX_TITLE_LENGTH}
            aria-describedby={describedBy}
            onChange={(event) => change({ title: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Difficulty</span>
          <select value={input.difficulty} onChange={(event) => change({ difficulty: event.target.value as Difficulty })}>
            {Object.entries(DIFFICULTY_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Topic</span>
          <select value={input.topic} onChange={(event) => change({ topic: event.target.value as Topic })}>
            {TOPICS.map((topic) => (
              <option key={topic} value={topic}>
                {topic}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Solved on</span>
          <input
            type="date"
            value={input.solvedOn}
            max={today}
            aria-describedby={describedBy}
            onChange={(event) => change({ solvedOn: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Link (optional)</span>
          <input
            type="url"
            inputMode="url"
            placeholder="https://leetcode.com/problems/two-sum/"
            value={input.url}
            aria-describedby={describedBy}
            onChange={(event) => change({ url: event.target.value })}
          />
        </label>
      </div>
      <label className="field">
        <span className="field-label">Notes (optional)</span>
        <textarea
          rows={2}
          value={input.notes}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="The trick, what tripped you up, time taken…"
          onChange={(event) => change({ notes: event.target.value })}
        />
      </label>
      {error && (
        <p id={errorId} className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="form-actions">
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
