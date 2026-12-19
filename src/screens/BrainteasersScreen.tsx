import { useEffect, useState } from 'react'
import { FilterSelect } from '../components/FilterSelect'
import { PuzzleStatusIcon } from '../components/icons'
import { PuzzleDetail } from '../components/PuzzleDetail'
import { PUZZLE_INDEX } from '../quant/puzzleIndex'
import {
  CATEGORIES,
  categoryLabel,
  countByStatus,
  DIFFICULTIES,
  difficultyLabel,
  filterPuzzles,
  nextStatus,
  pickRandomPuzzle,
  STATUSES,
  statusOf,
  withStatus,
  type PuzzleFilter,
  type PuzzleStatus,
} from '../quant/puzzles'
import { loadPuzzleProgress, recordUnderstoodAt, savePuzzleProgress } from '../storage'
import { puzzleLink, SCREEN_LINKS } from '../useScreen'

const ALL_PUZZLES: PuzzleFilter = { difficulty: 'all', category: 'all' }

/** Brainteasers from Brainstellar: a checklist with filters, or one puzzle when `puzzleId` is set. */
export function BrainteasersScreen({ puzzleId }: { puzzleId: number | null }) {
  const [progress, setProgress] = useState(loadPuzzleProgress)
  const [filter, setFilter] = useState<PuzzleFilter>(ALL_PUZZLES)

  useEffect(() => savePuzzleProgress(progress), [progress])

  function setStatus(id: number, status: PuzzleStatus) {
    setProgress((current) => withStatus(current, id, status))
    recordUnderstoodAt(id, status === 'understood')
  }

  const counts = countByStatus(PUZZLE_INDEX, progress)
  const allUnderstood = counts.understood === PUZZLE_INDEX.length

  function openRandomPuzzle() {
    const puzzle = pickRandomPuzzle(PUZZLE_INDEX, progress, puzzleId)
    if (puzzle) window.location.hash = puzzleLink(puzzle.id)
  }

  const randomButton = (
    <button
      type="button"
      className="button button-primary"
      disabled={allUnderstood}
      title={allUnderstood ? 'You’ve understood every puzzle' : 'Any puzzle you haven’t marked Understood'}
      onClick={openRandomPuzzle}
    >
      Random puzzle
    </button>
  )

  if (puzzleId !== null) {
    const puzzle = PUZZLE_INDEX.find((candidate) => candidate.id === puzzleId)
    if (!puzzle) {
      return (
        <section className="card">
          <p className="empty">There’s no puzzle #{puzzleId} in the list.</p>
          <a className="inline-link" href={SCREEN_LINKS.brainteasers}>
            ← All puzzles
          </a>
        </section>
      )
    }
    return (
      // A new key per puzzle resets the loaded text and folds the hint, answer, and solution.
      <PuzzleDetail
        key={puzzle.id}
        puzzle={puzzle}
        status={statusOf(progress, puzzle.id)}
        onStatusChange={(status) => setStatus(puzzle.id, status)}
        randomButton={randomButton}
      />
    )
  }

  const visiblePuzzles = filterPuzzles(PUZZLE_INDEX, filter)
  const isFiltered = filter.difficulty !== 'all' || filter.category !== 'all'

  return (
    <div className="quant">
      <section className="card quant-summary" aria-label="Brainteaser progress">
        <div className="quant-summary-text">
          <h2 className="card-title">Brainteasers</h2>
          <p className="quant-count">
            <strong>{counts.understood}</strong> of {PUZZLE_INDEX.length} understood
          </p>
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="Puzzles understood"
            aria-valuemin={0}
            aria-valuemax={PUZZLE_INDEX.length}
            aria-valuenow={counts.understood}
          >
            <span
              className="progress-understood"
              style={{ width: `${(counts.understood / PUZZLE_INDEX.length) * 100}%` }}
            />
            <span className="progress-attempted" style={{ width: `${(counts.attempted / PUZZLE_INDEX.length) * 100}%` }} />
          </div>
          <ul className="status-legend">
            {STATUSES.map(({ value, label }) => (
              <li key={value}>
                <span className={`status-icon status-${value}`}>
                  <PuzzleStatusIcon status={value} />
                </span>
                {counts[value]} {label.toLowerCase()}
              </li>
            ))}
          </ul>
        </div>
        <div className="quant-random">
          {randomButton}
          <p className="hint">
            {allUnderstood ? 'You’ve understood every puzzle!' : 'From all puzzles you haven’t understood yet.'}
          </p>
        </div>
      </section>

      <div className="quant-filters">
        <FilterSelect<PuzzleFilter['difficulty']>
          label="Filter by difficulty"
          options={[{ value: 'all', label: 'All difficulties' }, ...DIFFICULTIES]}
          value={filter.difficulty}
          onChange={(difficulty) => setFilter({ ...filter, difficulty })}
        />
        <FilterSelect<PuzzleFilter['category']>
          label="Filter by category"
          options={[{ value: 'all', label: 'All categories' }, ...CATEGORIES]}
          value={filter.category}
          onChange={(category) => setFilter({ ...filter, category })}
        />
      </div>

      <section className="card puzzle-list-card" aria-label="Puzzles">
        {visiblePuzzles.length === 0 ? (
          <div className="puzzle-list-empty">
            <p className="empty">No puzzles match these filters.</p>
            <button type="button" className="button button-secondary" onClick={() => setFilter(ALL_PUZZLES)}>
              Show all puzzles
            </button>
          </div>
        ) : (
          <>
            {isFiltered && (
              <p className="puzzle-list-count">
                {visiblePuzzles.length} {visiblePuzzles.length === 1 ? 'puzzle' : 'puzzles'}
              </p>
            )}
            <ul className="puzzle-list">
              {visiblePuzzles.map((puzzle) => {
                const status = statusOf(progress, puzzle.id)
                const statusLabel = STATUSES.find((option) => option.value === status)!.label
                const nextLabel = STATUSES.find((option) => option.value === nextStatus(status))!.label
                return (
                  <li key={puzzle.id} className="puzzle-row">
                    <button
                      type="button"
                      className={`status-toggle status-icon status-${status}`}
                      aria-label={`${puzzle.title}: ${statusLabel}. Mark as ${nextLabel}`}
                      title={`${statusLabel} · click to mark ${nextLabel}`}
                      onClick={() => setStatus(puzzle.id, nextStatus(status))}
                    >
                      <PuzzleStatusIcon status={status} />
                    </button>
                    <a className="puzzle-row-link" href={puzzleLink(puzzle.id)}>
                      <span className="puzzle-row-title">{puzzle.title}</span>
                      <span className="puzzle-row-meta">
                        <span className={`difficulty-badge ${puzzle.difficulty}`}>
                          {difficultyLabel(puzzle.difficulty)}
                        </span>
                        <span className="puzzle-row-category">{categoryLabel(puzzle.category)}</span>
                      </span>
                    </a>
                  </li>
                )
              })}
            </ul>
          </>
        )}
      </section>
    </div>
  )
}
