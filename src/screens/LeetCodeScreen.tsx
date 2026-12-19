import { useEffect, useState } from 'react'
import { FilterSelect } from '../components/FilterSelect'
import { ProblemForm } from '../components/ProblemForm'
import {
  ALL_PROBLEMS,
  countByDifficulty,
  DIFFICULTIES,
  DIFFICULTY_LABELS,
  dueForReview,
  emptyProblem,
  filterProblems,
  formatSolvedOn,
  problemName,
  REVIEW_INTERVALS,
  reviewLabel,
  reviewStatus,
  solveStreaks,
  TOPICS,
  validateProblem,
  type Difficulty,
  type ProblemFilter,
  type ProblemInput,
  type ReviewResult,
  type SolvedProblem,
  type Topic,
} from '../leetcode'
import { loadSolvedProblems, saveSolvedProblems } from '../storage'
import { dayKey } from '../studyPlan'

interface ProblemRowProps {
  problem: SolvedProblem
  today: string
  onEdit: () => void
  onRemove: () => void
}

function ProblemRow({ problem, today, onEdit, onRemove }: ProblemRowProps) {
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const name = problemName(problem)

  return (
    <li className="problem">
      <div className="problem-main">
        {problem.url ? (
          <a className="problem-title" href={problem.url} target="_blank" rel="noreferrer">
            {name} ↗
          </a>
        ) : (
          <span className="problem-title">{name}</span>
        )}
        <div className="problem-tags">
          <span className={`difficulty-badge ${problem.difficulty}`}>{DIFFICULTY_LABELS[problem.difficulty]}</span>
          <span className="opportunity-tag">{problem.topic}</span>
          <span className="problem-date">{formatSolvedOn(problem.solvedOn)}</span>
          <span className="problem-date">· {reviewLabel(problem, today)}</span>
        </div>
        {problem.notes && <p className="problem-notes">{problem.notes}</p>}
      </div>
      {confirmingRemove ? (
        <span className="problem-actions">
          <button type="button" className="button button-danger" onClick={onRemove}>
            Remove
          </button>
          <button type="button" className="button button-secondary" onClick={() => setConfirmingRemove(false)}>
            Keep
          </button>
        </span>
      ) : (
        <span className="problem-actions">
          <button type="button" className="button button-secondary" aria-label={`Edit ${name}`} onClick={onEdit}>
            Edit
          </button>
          <button
            type="button"
            className="button button-secondary"
            aria-label={`Remove ${name}`}
            onClick={() => setConfirmingRemove(true)}
          >
            Remove
          </button>
        </span>
      )}
    </li>
  )
}

interface DueRowProps {
  problem: SolvedProblem
  today: string
  onReview: (result: ReviewResult) => void
}

function DueRow({ problem, today, onReview }: DueRowProps) {
  const name = problemName(problem)
  const { stage } = reviewStatus(problem)

  return (
    <li className="problem">
      <div className="problem-main">
        {problem.url ? (
          <a className="problem-title" href={problem.url} target="_blank" rel="noreferrer">
            {name} ↗
          </a>
        ) : (
          <span className="problem-title">{name}</span>
        )}
        <div className="problem-tags">
          <span className={`difficulty-badge ${problem.difficulty}`}>{DIFFICULTY_LABELS[problem.difficulty]}</span>
          <span className="opportunity-tag">{problem.topic}</span>
          <span className="problem-date">
            Review {stage + 1} of {REVIEW_INTERVALS.length} · {reviewLabel(problem, today)}
          </span>
        </div>
      </div>
      <span className="problem-actions">
        <button
          type="button"
          className="button button-primary"
          aria-label={`Solved ${name} again`}
          onClick={() => onReview('solved')}
        >
          Solved again
        </button>
        <button
          type="button"
          className="button button-secondary"
          aria-label={`Struggled with ${name}`}
          onClick={() => onReview('struggled')}
        >
          Struggled
        </button>
      </span>
    </li>
  )
}

/** Practice → LeetCode: every problem solved, with counts by difficulty and a daily streak. */
export function LeetCodeScreen() {
  const [problems, setProblems] = useState(loadSolvedProblems)
  const [filter, setFilter] = useState<ProblemFilter>(ALL_PROBLEMS)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  // Fixed when the screen opens, like the rest of the app's "today".
  const [today] = useState(() => dayKey(Date.now()))

  useEffect(() => saveSolvedProblems(problems), [problems])

  const shown = filterProblems(problems, filter)
  const due = dueForReview(problems, today)
  const counts = countByDifficulty(problems)
  const streaks = solveStreaks(problems, today)
  const solvedToday = problems.some((problem) => problem.solvedOn === today)
  const isFiltered = filter.difficulty !== 'all' || filter.topic !== 'all'

  function validateAgainst(exceptId: string | null) {
    return (input: ProblemInput) =>
      validateProblem(
        input,
        problems.filter((problem) => problem.id !== exceptId),
        today,
      )
  }

  function add(input: ProblemInput) {
    setProblems((previous) => [...previous, { ...input, id: crypto.randomUUID(), reviews: [] }])
    setAdding(false)
    setStatusMessage(`Logged ${problemName(input)}.`)
  }

  function save(id: string, input: ProblemInput) {
    setProblems((previous) => previous.map((problem) => (problem.id === id ? { ...problem, ...input } : problem)))
    setEditingId(null)
    setStatusMessage(`Saved ${problemName(input)}.`)
  }

  function review(problem: SolvedProblem, result: ReviewResult) {
    const reviewed = { ...problem, reviews: [...problem.reviews, { on: today, result }] }
    setProblems((previous) => previous.map((entry) => (entry.id === problem.id ? reviewed : entry)))
    const { nextReviewOn } = reviewStatus(reviewed)
    setStatusMessage(
      nextReviewOn === null
        ? `${problemName(problem)} is done with reviews.`
        : `Next review of ${problemName(problem)} ${reviewLabel(reviewed, today).replace(/^Review /, '')}.`,
    )
  }

  function remove(problem: SolvedProblem) {
    setProblems((previous) => previous.filter((entry) => entry.id !== problem.id))
    setStatusMessage(`Removed ${problemName(problem)}.`)
  }

  return (
    <div className="leetcode">
      <section className="card" aria-labelledby="leetcode-heading">
        <div className="card-header">
          <h2 id="leetcode-heading" className="card-title">
            LeetCode
          </h2>
          {!adding && (
            <button type="button" className="button button-primary" onClick={() => setAdding(true)}>
              Log a problem
            </button>
          )}
        </div>

        <dl className="record-stats leetcode-stats">
          <div>
            <dt>Solved</dt>
            <dd data-testid="solved-total">{problems.length}</dd>
          </div>
          <div>
            <dt>Streak</dt>
            <dd data-testid="current-streak">
              {streaks.current} {streaks.current === 1 ? 'day' : 'days'}
            </dd>
          </div>
          <div>
            <dt>Best streak</dt>
            <dd>
              {streaks.best} {streaks.best === 1 ? 'day' : 'days'}
            </dd>
          </div>
          {DIFFICULTIES.map((difficulty) => (
            <div key={difficulty} className={`leetcode-stat ${difficulty}`}>
              <dt>{DIFFICULTY_LABELS[difficulty]}</dt>
              <dd data-testid={`solved-${difficulty}`}>{counts[difficulty]}</dd>
            </div>
          ))}
        </dl>
        {problems.length > 0 && !solvedToday && (
          <p className="hint">
            {streaks.current > 0 ? 'Solve one today to keep your streak going.' : 'Solve one today to start a streak.'}
          </p>
        )}

        {adding && (
          <ProblemForm
            initial={emptyProblem(today)}
            idPrefix="new-problem"
            submitLabel="Log"
            today={today}
            validate={validateAgainst(null)}
            onSubmit={add}
            onCancel={() => setAdding(false)}
          />
        )}
        {statusMessage && (
          <p className="hint" role="status">
            {statusMessage}
          </p>
        )}
      </section>

      <section className="card" aria-labelledby="review-heading">
        <h2 id="review-heading" className="card-title">
          Due for review{due.length > 0 && ` · ${due.length}`}
        </h2>
        {due.length === 0 ? (
          <p className="empty">
            Nothing due. Each problem comes back {REVIEW_INTERVALS.slice(0, -1).join(', ')}, then {REVIEW_INTERVALS.at(-1)}{' '}
            days after you solve it; struggling starts it over.
          </p>
        ) : (
          <ul className="opportunity-list leetcode-review-list" aria-label="Problems due for review">
            {due.map((problem) => (
              <DueRow key={problem.id} problem={problem} today={today} onReview={(result) => review(problem, result)} />
            ))}
          </ul>
        )}
      </section>

      <div className="quant-filters">
        <FilterSelect<Difficulty | 'all'>
          label="Filter by difficulty"
          options={[
            { value: 'all', label: 'All difficulties' },
            ...DIFFICULTIES.map((difficulty) => ({ value: difficulty, label: DIFFICULTY_LABELS[difficulty] })),
          ]}
          value={filter.difficulty}
          onChange={(difficulty) => setFilter({ ...filter, difficulty })}
        />
        <FilterSelect<Topic | 'all'>
          label="Filter by topic"
          options={[{ value: 'all', label: 'All topics' }, ...TOPICS.map((topic) => ({ value: topic, label: topic }))]}
          value={filter.topic}
          onChange={(topic) => setFilter({ ...filter, topic })}
        />
      </div>

      <section className="card opportunity-list-card" aria-label="Solved problems">
        {shown.length === 0 ? (
          <p className="empty">
            {isFiltered ? 'No problems match these filters.' : 'No problems logged yet. Log one above.'}
          </p>
        ) : (
          <ul className="opportunity-list">
            {shown.map((problem) =>
              editingId === problem.id ? (
                <li key={problem.id} className="problem editing">
                  <ProblemForm
                    initial={problem}
                    idPrefix={problem.id}
                    submitLabel="Save"
                    today={today}
                    validate={validateAgainst(problem.id)}
                    onSubmit={(input) => save(problem.id, input)}
                    onCancel={() => setEditingId(null)}
                  />
                </li>
              ) : (
                <ProblemRow
                  key={problem.id}
                  problem={problem}
                  today={today}
                  onEdit={() => setEditingId(problem.id)}
                  onRemove={() => remove(problem)}
                />
              ),
            )}
          </ul>
        )}
      </section>
    </div>
  )
}
