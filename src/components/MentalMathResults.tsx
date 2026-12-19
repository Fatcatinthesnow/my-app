import { BEST_SCORE_SECONDS, categoryLabel, type MentalMathGame } from '../mentalMath/games'
import { GameBreakdown } from './GameBreakdown'

interface MentalMathResultsProps {
  game: MentalMathGame
  /** The mode's 2-minute best before this game, or null if there wasn't one. */
  previousBest: number | null
  onPlayAgain: () => void
  onChangeSettings: () => void
  onShowStats: () => void
}

function bestMessage(game: MentalMathGame, previousBest: number | null): string {
  if (game.durationSeconds !== BEST_SCORE_SECONDS) {
    const yours = previousBest === null ? '' : ` (yours is ${previousBest})`
    return `Practice round: bests are kept for 2-minute games${yours}.`
  }
  if (previousBest === null) return 'Your first 2-minute game in this mode: it’s your best so far.'
  return game.score > previousBest ? `New best! Up from ${previousBest}.` : `Best: ${previousBest}`
}

export function MentalMathResults({ game, previousBest, onPlayAgain, onChangeSettings, onShowStats }: MentalMathResultsProps) {
  const isNewBest =
    game.durationSeconds === BEST_SCORE_SECONDS && (previousBest === null || game.score > previousBest)

  return (
    <div className="math-results">
      <section className="card math-score-card" aria-label="Your score">
        <p className="card-title">{categoryLabel(game)}</p>
        <p className="math-final-score" data-testid="final-score">
          {game.score}
        </p>
        <p className={isNewBest ? 'math-best new' : 'math-best'} role="status">
          {bestMessage(game, previousBest)}
        </p>
        <div className="math-actions">
          <button type="button" className="button button-primary" onClick={onPlayAgain} autoFocus>
            Play again
          </button>
          <button type="button" className="button button-secondary" onClick={onChangeSettings}>
            Change mode
          </button>
          <button type="button" className="button button-secondary" onClick={onShowStats}>
            Statistics
          </button>
        </div>
      </section>

      <section className="card" aria-label="Breakdown">
        <h2 className="card-title">Breakdown</h2>
        <GameBreakdown questions={game.questions} />
      </section>
    </div>
  )
}
