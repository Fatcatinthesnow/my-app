import { useState } from 'react'
import {
  categoryLabel,
  DURATIONS,
  GAME_MODES,
  gamesInRange,
  RANGE_SPANS,
  type GameCategory,
  type MentalMathGame,
  type StatsRange,
} from '../mentalMath/games'
import type { GameMode } from '../mentalMath/questions'
import { GameBreakdown } from './GameBreakdown'
import { ScoreChart } from './ScoreChart'

const RANGES: StatsRange[] = ['D', 'W', 'M', '6M', 'All']

const RANGE_NAMES: Record<StatsRange, string> = {
  D: 'in the last day',
  W: 'in the last week',
  M: 'in the last month',
  '6M': 'in the last 6 months',
  All: 'yet',
}

const gameDate = new Intl.DateTimeFormat(undefined, { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })

interface MentalMathStatsProps {
  games: MentalMathGame[]
  initialCategory: GameCategory
  onBack: () => void
}

export function MentalMathStats({ games, initialCategory, onBack }: MentalMathStatsProps) {
  const [category, setCategory] = useState(initialCategory)
  const [range, setRange] = useState<StatsRange>('All')
  const [openGameId, setOpenGameId] = useState<string | null>(null)
  // Fixed when the screen opens, so "the last day" doesn't shift while you look.
  const [now] = useState(() => Date.now())

  const shown = gamesInRange(games, category, range, now)
  const span = RANGE_SPANS[range]
  const start = span === null ? (shown[0]?.playedAt ?? now) : now - span
  const best = shown.length > 0 ? Math.max(...shown.map((game) => game.score)) : null
  const average = shown.length > 0 ? shown.reduce((sum, game) => sum + game.score, 0) / shown.length : null

  return (
    <div className="math-stats">
      <div className="math-stats-top">
        <button type="button" className="inline-link button-reset" onClick={onBack}>
          ← Mental math
        </button>
        <h2 className="math-stats-title">Statistics</h2>
      </div>

      <div className="math-stats-filters">
        <label className="field">
          <span className="field-label">Mode</span>
          <select
            value={category.mode}
            onChange={(event) => setCategory({ ...category, mode: event.target.value as GameMode })}
          >
            {GAME_MODES.map(({ mode, label }) => (
              <option key={mode} value={mode}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <div className="segmented" role="group" aria-label="Game length">
          {DURATIONS.map(({ seconds, label }) => (
            <button
              key={seconds}
              type="button"
              aria-pressed={category.durationSeconds === seconds}
              className={category.durationSeconds === seconds ? 'segment active' : 'segment'}
              onClick={() => setCategory({ ...category, durationSeconds: seconds })}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="segmented" role="group" aria-label="Time range">
          {RANGES.map((option) => (
            <button
              key={option}
              type="button"
              aria-pressed={range === option}
              className={range === option ? 'segment active' : 'segment'}
              onClick={() => setRange(option)}
            >
              {option}
            </button>
          ))}
        </div>
      </div>

      <section className="card" aria-label={`${categoryLabel(category)} scores`}>
        {shown.length === 0 ? (
          <p className="empty">
            No {categoryLabel(category)} games {RANGE_NAMES[range]}.{' '}
            {range === 'All' ? 'Play one to see it here.' : 'Try a longer range.'}
          </p>
        ) : (
          <>
            <dl className="math-tiles">
              <div>
                <dt>Best</dt>
                <dd>{best}</dd>
              </div>
              <div>
                <dt>Average</dt>
                <dd>{average!.toFixed(1)}</dd>
              </div>
              <div>
                <dt>Games</dt>
                <dd>{shown.length}</dd>
              </div>
            </dl>
            <ScoreChart games={shown} start={start} end={now} range={range} />
          </>
        )}
      </section>

      {shown.length > 0 && (
        <section className="card" aria-labelledby="recent-games-heading">
          <h3 id="recent-games-heading" className="card-title">
            Games
          </h3>
          <ul className="math-game-list">
            {[...shown].reverse().map((game) => {
              const open = openGameId === game.id
              return (
                <li key={game.id} className="legend-item">
                  <button
                    type="button"
                    className="legend-row"
                    aria-expanded={open}
                    onClick={() => setOpenGameId(open ? null : game.id)}
                  >
                    <span className="legend-name">{gameDate.format(game.playedAt)}</span>
                    <span className="legend-numbers">
                      <span className="math-game-score">{game.score}</span>
                    </span>
                    <span className={open ? 'chevron open' : 'chevron'} aria-hidden="true">
                      ›
                    </span>
                  </button>
                  {open && <GameBreakdown questions={game.questions} />}
                </li>
              )
            })}
          </ul>
        </section>
      )}
    </div>
  )
}
