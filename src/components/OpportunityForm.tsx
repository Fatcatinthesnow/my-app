import { useState, type FormEvent } from 'react'
import {
  GRAD_YEARS,
  KIND_LABELS,
  MAX_COMPANY_LENGTH,
  MAX_NOTES_LENGTH,
  MAX_PROGRAM_LENGTH,
  TRACK_LABELS,
  validateOpportunity,
  type GradYear,
  type OpportunityInput,
  type OpportunityKind,
  type Track,
} from '../quant/internships'

interface OpportunityFormProps {
  initial: OpportunityInput
  /** Keeps field ids unique when several forms are open. */
  idPrefix: string
  submitLabel: string
  onSubmit: (input: OpportunityInput) => void
  onCancel: () => void
}

/** The fields for adding a program or internship, or editing one. */
export function OpportunityForm({ initial, idPrefix, submitLabel, onSubmit, onCancel }: OpportunityFormProps) {
  const [input, setInput] = useState(initial)
  const [error, setError] = useState<string | null>(null)
  const errorId = `${idPrefix}-error`

  function change(update: Partial<OpportunityInput>) {
    setInput((previous) => ({ ...previous, ...update }))
    setError(null)
  }

  function toggleYear(year: GradYear) {
    const classYears = input.classYears.includes(year)
      ? input.classYears.filter((chosen) => chosen !== year)
      : [...input.classYears, year].sort()
    change({ classYears })
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const trimmed = {
      ...input,
      company: input.company.trim(),
      program: input.program.trim(),
      url: input.url.trim(),
      notes: input.notes.trim(),
    }
    const problem = validateOpportunity(trimmed)
    if (problem) setError(problem)
    else onSubmit(trimmed)
  }

  const describedBy = error ? errorId : undefined
  return (
    <form className="opportunity-form" onSubmit={handleSubmit} noValidate>
      <div className="opportunity-form-grid">
        <label className="field">
          <span className="field-label">Company</span>
          <input
            type="text"
            placeholder="Jane Street"
            value={input.company}
            maxLength={MAX_COMPANY_LENGTH}
            aria-describedby={describedBy}
            onChange={(event) => change({ company: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Program</span>
          <input
            type="text"
            placeholder="FTTP"
            value={input.program}
            maxLength={MAX_PROGRAM_LENGTH}
            aria-describedby={describedBy}
            onChange={(event) => change({ program: event.target.value })}
          />
        </label>
        <label className="field">
          <span className="field-label">Track</span>
          <select value={input.track} onChange={(event) => change({ track: event.target.value as Track })}>
            {Object.entries(TRACK_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Type</span>
          <select value={input.kind} onChange={(event) => change({ kind: event.target.value as OpportunityKind })}>
            {Object.entries(KIND_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label === 'Exploratory' ? 'Exploratory program' : label}
              </option>
            ))}
          </select>
        </label>
        <label className="field">
          <span className="field-label">Deadline (optional)</span>
          <input
            type="date"
            value={input.deadline ?? ''}
            aria-describedby={describedBy}
            onChange={(event) => change({ deadline: event.target.value || null })}
          />
        </label>
        <label className="field">
          <span className="field-label">Link (optional)</span>
          <input
            type="url"
            inputMode="url"
            placeholder="https://"
            value={input.url}
            aria-describedby={describedBy}
            onChange={(event) => change({ url: event.target.value })}
          />
        </label>
      </div>
      <fieldset className="opportunity-years">
        <legend className="field-label">For graduation in</legend>
        {GRAD_YEARS.map((year) => (
          <label key={year} className="checkbox">
            <input type="checkbox" checked={input.classYears.includes(year)} onChange={() => toggleYear(year)} />
            {year}
          </label>
        ))}
      </fieldset>
      <label className="field">
        <span className="field-label">Notes (optional)</span>
        <textarea
          rows={2}
          value={input.notes}
          maxLength={MAX_NOTES_LENGTH}
          placeholder="Dates, location, who it's for…"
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
