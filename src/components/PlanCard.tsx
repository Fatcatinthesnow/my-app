import { useEffect, useState, type FormEvent } from 'react'
import type { Course } from '../courses'
import { loadMentalMathGames, loadPuzzleUnderstoodAt } from '../storage'
import {
  dayKey,
  LIMITS,
  planFor,
  targetProgress,
  validatePlan,
  withDayPlan,
  withDefaultPlan,
  type PlanTarget,
  type StudyPlans,
} from '../studyPlan'
import type { RunningTimer, StudySession } from '../studySessions'

interface PlanCardProps {
  courses: Course[]
  sessions: StudySession[]
  runningTimer: RunningTimer | null
  plans: StudyPlans
  onPlansChange: (plans: StudyPlans) => void
}

/** Today's study plan on the Timer screen: progress toward each target, or a form to change them. */
export function PlanCard({ courses, sessions, runningTimer, plans, onPlansChange }: PlanCardProps) {
  const [now, setNow] = useState(() => Date.now())
  const [editing, setEditing] = useState(false)
  // Played and marked on other tabs; this card is rebuilt each time the Timer tab opens.
  const [games] = useState(loadMentalMathGames)
  const [understoodAt] = useState(loadPuzzleUnderstoodAt)

  // While studying, the class's minutes count up live; otherwise refresh now and then for midnight.
  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), runningTimer ? 15000 : 60000)
    return () => clearInterval(intervalId)
  }, [runningTimer])

  const today = dayKey(now)
  const { targets, isCustom } = planFor(plans, today, courses)
  const activity = { sessions, runningTimer, games, understoodAt, now }
  const progress = targets.map((target) => targetProgress(target, courses, activity))
  const allDone = progress.length > 0 && progress.every((target) => target.done)

  if (editing) {
    return (
      <PlanEditor
        initial={targets}
        courses={courses}
        onCancel={() => setEditing(false)}
        onSave={(newTargets, asDefault) => {
          onPlansChange(asDefault ? withDefaultPlan(plans, today, newTargets) : withDayPlan(plans, today, newTargets))
          setEditing(false)
        }}
      />
    )
  }

  return (
    <section className="card plan-card" aria-label="Today’s plan">
      <div className="plan-header">
        <div>
          <h2 className="card-title">Today’s plan</h2>
          {targets.length > 0 && <p className="plan-source">{isCustom ? 'Changed for today' : 'Your daily plan'}</p>}
        </div>
        {targets.length > 0 && (
          <button type="button" className="button button-secondary" onClick={() => setEditing(true)}>
            Edit plan
          </button>
        )}
      </div>

      {targets.length === 0 ? (
        <div className="plan-empty">
          <p className="empty">No plan for today. Set study goals, and Solaris tracks them as you go.</p>
          <button type="button" className="button button-primary" onClick={() => setEditing(true)}>
            Set a plan
          </button>
        </div>
      ) : (
        <>
          {allDone && (
            <p className="plan-done" role="status">
              ✓ Plan done for today. Nice work.
            </p>
          )}
          <ul className="plan-targets">
            {progress.map((target) => (
              <li key={target.label} className={target.done ? 'plan-target done' : 'plan-target'}>
                <div className="plan-target-row">
                  <span className="plan-target-label">
                    {target.done && <span aria-hidden="true">✓ </span>}
                    {target.label}
                  </span>
                  <span className="plan-target-value">
                    {target.current} / {target.goal} {target.unit}
                  </span>
                </div>
                <div
                  className="progress-bar"
                  role="progressbar"
                  aria-label={target.label}
                  aria-valuemin={0}
                  aria-valuemax={target.goal}
                  aria-valuenow={target.current}
                >
                  <span className="progress-understood" style={{ width: `${(target.current / target.goal) * 100}%` }} />
                </div>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  )
}

function PlanEditor({
  initial,
  courses,
  onSave,
  onCancel,
}: {
  initial: PlanTarget[]
  courses: Course[]
  onSave: (targets: PlanTarget[], asDefault: boolean) => void
  onCancel: () => void
}) {
  const [draft, setDraft] = useState<PlanTarget[]>(initial)
  const [error, setError] = useState<string | null>(null)

  const inPlan = (course: Course) => draft.some((target) => target.kind === 'class' && target.classId === course.id)
  const unusedCourse = courses.find((course) => !inPlan(course))
  const hasKind = (kind: PlanTarget['kind']) => draft.some((target) => target.kind === kind)

  function update(index: number, target: PlanTarget) {
    setDraft((current) => current.map((existing, position) => (position === index ? target : existing)))
    setError(null)
  }

  function add(target: PlanTarget) {
    setDraft((current) => [...current, target])
    setError(null)
  }

  function save(event: FormEvent, asDefault: boolean) {
    event.preventDefault()
    const problem = validatePlan(draft)
    if (problem) {
      setError(problem)
    } else {
      onSave(draft, asDefault)
    }
  }

  return (
    <section className="card plan-card" aria-label="Edit today’s plan">
      <form onSubmit={(event) => save(event, false)} noValidate>
        <h2 className="card-title">Edit plan</h2>
        {draft.length === 0 && <p className="empty">Add a goal below.</p>}
        <ul className="plan-editor-rows">
          {draft.map((target, index) => (
            <li key={target.kind === 'class' ? `class-${index}` : target.kind} className="plan-editor-row">
              {target.kind === 'class' ? (
                <>
                  <label className="field">
                    <span className="field-label">Class</span>
                    <select
                      value={target.classId}
                      onChange={(event) => update(index, { ...target, classId: event.target.value })}
                    >
                      {courses.map((course) => (
                        <option key={course.id} value={course.id}>
                          {course.code}
                        </option>
                      ))}
                    </select>
                  </label>
                  <NumberField
                    label="Minutes"
                    value={target.minutes}
                    limits={LIMITS.minutes}
                    step={5}
                    onChange={(minutes) => update(index, { ...target, minutes })}
                  />
                </>
              ) : target.kind === 'mental-math' ? (
                <NumberField
                  label="Mental math games"
                  value={target.games}
                  limits={LIMITS.games}
                  onChange={(games) => update(index, { ...target, games })}
                />
              ) : (
                <NumberField
                  label="Brainteasers understood"
                  value={target.count}
                  limits={LIMITS.count}
                  onChange={(count) => update(index, { ...target, count })}
                />
              )}
              <button
                type="button"
                className="button-reset plan-remove"
                aria-label="Remove goal"
                onClick={() => setDraft((current) => current.filter((_, position) => position !== index))}
              >
                ×
              </button>
            </li>
          ))}
        </ul>

        <div className="plan-add">
          <button
            type="button"
            className="button button-secondary"
            disabled={!unusedCourse}
            title={courses.length === 0 ? 'Add a class first' : undefined}
            onClick={() => unusedCourse && add({ kind: 'class', classId: unusedCourse.id, minutes: 60 })}
          >
            + Class time
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={hasKind('mental-math')}
            onClick={() => add({ kind: 'mental-math', games: 1 })}
          >
            + Mental math
          </button>
          <button
            type="button"
            className="button button-secondary"
            disabled={hasKind('brainteasers')}
            onClick={() => add({ kind: 'brainteasers', count: 2 })}
          >
            + Brainteasers
          </button>
        </div>

        {error && (
          <p className="field-error" role="alert">
            {error}
          </p>
        )}

        <div className="plan-actions">
          <button type="submit" className="button button-primary">
            Save for today
          </button>
          <button type="button" className="button button-secondary" onClick={(event) => save(event, true)}>
            Save as daily plan
          </button>
          <button type="button" className="button button-secondary" onClick={onCancel}>
            Cancel
          </button>
        </div>
        <p className="hint">“Save for today” changes only today. “Save as daily plan” repeats it every day.</p>
      </form>
    </section>
  )
}

function NumberField({
  label,
  value,
  limits,
  step = 1,
  onChange,
}: {
  label: string
  value: number
  limits: { min: number; max: number }
  step?: number
  onChange: (value: number) => void
}) {
  return (
    <label className="field plan-number">
      <span className="field-label">{label}</span>
      <input
        type="number"
        inputMode="numeric"
        min={limits.min}
        max={limits.max}
        step={step}
        value={Number.isNaN(value) ? '' : value}
        onChange={(event) => onChange(event.target.value === '' ? Number.NaN : Number(event.target.value))}
      />
    </label>
  )
}
