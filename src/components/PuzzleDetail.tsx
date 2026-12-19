import { useEffect, useState, type ReactNode } from 'react'
import { fetchPuzzleContent, puzzlePageUrl, type PuzzleContent } from '../quant/brainstellar'
import { categoryLabel, difficultyLabel, STATUSES, type PuzzleStatus, type PuzzleSummary } from '../quant/puzzles'
import { SCREEN_LINKS } from '../useScreen'
import { PuzzleStatusIcon } from './icons'

type LoadState = { kind: 'loading' } | { kind: 'loaded'; content: PuzzleContent } | { kind: 'error'; message: string }

const REVEALABLE: { section: Exclude<keyof PuzzleContent, 'question'>; label: string }[] = [
  { section: 'hint', label: 'Hint' },
  { section: 'answer', label: 'Answer' },
  { section: 'solution', label: 'Solution' },
]

interface PuzzleDetailProps {
  puzzle: PuzzleSummary
  status: PuzzleStatus
  onStatusChange: (status: PuzzleStatus) => void
  randomButton: ReactNode
}

/** One puzzle, loaded from Brainstellar, with its hint, answer, and solution hidden until opened. */
export function PuzzleDetail({ puzzle, status, onStatusChange, randomButton }: PuzzleDetailProps) {
  const [loadState, setLoadState] = useState<LoadState>({ kind: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    const controller = new AbortController()
    fetchPuzzleContent(puzzle.id, controller.signal)
      .then((content) => setLoadState({ kind: 'loaded', content }))
      .catch((error: unknown) => {
        if (controller.signal.aborted) return
        const reason = error instanceof Error ? error.message : ''
        setLoadState({ kind: 'error', message: `Couldn’t load this puzzle from Brainstellar. ${reason}` })
      })
    return () => controller.abort()
  }, [puzzle.id, attempt])

  function retry() {
    setLoadState({ kind: 'loading' })
    setAttempt(attempt + 1)
  }

  return (
    <div className="puzzle-detail">
      <div className="puzzle-detail-nav">
        <a className="inline-link" href={SCREEN_LINKS.brainteasers}>
          ← All puzzles
        </a>
        {randomButton}
      </div>

      <article className="card puzzle-card" aria-labelledby="puzzle-title">
        <header className="puzzle-header">
          <h2 id="puzzle-title" className="puzzle-title">
            {puzzle.title}
          </h2>
          <p className="puzzle-meta">
            <span className={`difficulty-badge ${puzzle.difficulty}`}>{difficultyLabel(puzzle.difficulty)}</span>
            <span>{categoryLabel(puzzle.category)}</span>
            <a className="inline-link" href={puzzlePageUrl(puzzle.id)} target="_blank" rel="noopener noreferrer">
              View on Brainstellar ↗
            </a>
          </p>
        </header>

        <div className="segmented puzzle-status" role="group" aria-label="Your progress">
          {STATUSES.map(({ value, label }) => (
            <button
              key={value}
              type="button"
              aria-pressed={status === value}
              className={status === value ? `segment active status-${value}` : 'segment'}
              onClick={() => onStatusChange(value)}
            >
              <span className={`status-icon status-${value}`}>
                <PuzzleStatusIcon status={value} />
              </span>
              {label}
            </button>
          ))}
        </div>

        {loadState.kind === 'loading' && (
          <p className="empty" role="status">
            Loading puzzle from Brainstellar…
          </p>
        )}

        {loadState.kind === 'error' && (
          <div className="puzzle-error" role="alert">
            <p className="field-error">{loadState.message}</p>
            <p className="hint">Check your internet connection, or read it on Brainstellar instead.</p>
            <button type="button" className="button button-secondary" onClick={retry}>
              Try again
            </button>
          </div>
        )}

        {loadState.kind === 'loaded' && (
          <>
            <section aria-label="Question" className="puzzle-content" dangerouslySetInnerHTML={{ __html: loadState.content.question }} />
            {REVEALABLE.filter(({ section }) => loadState.content[section]).map(({ section, label }) => (
              <details key={section} className="reveal">
                <summary>{label}</summary>
                <div className="puzzle-content" dangerouslySetInnerHTML={{ __html: loadState.content[section] }} />
              </details>
            ))}
          </>
        )}
      </article>

      <p className="credit">
        Puzzle and solution by{' '}
        <a className="inline-link" href="https://brainstellar.com" target="_blank" rel="noopener noreferrer">
          Brainstellar
        </a>
        , loaded from their site.
      </p>
    </div>
  )
}
