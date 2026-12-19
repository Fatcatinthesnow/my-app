import { useCallback, useEffect, useRef, useState } from 'react'
import { InfoIcon } from '../components/icons'
import { MentalMathPlay } from '../components/MentalMathPlay'
import { MentalMathResults } from '../components/MentalMathResults'
import { MentalMathStats } from '../components/MentalMathStats'
import { ModeInfoDialog } from '../components/ModeInfoDialog'
import { bestScore, DURATIONS, GAME_MODES, type MentalMathGame, type PlayedQuestion } from '../mentalMath/games'
import type { GameMode } from '../mentalMath/questions'
import { loadMentalMathGames, loadMentalMathSettings, saveMentalMathGames, saveMentalMathSettings } from '../storage'

type View =
  | { kind: 'setup' }
  /** `round` remounts the game for Play again. */
  | { kind: 'playing'; round: number }
  /** `previousBest` is the mode's 2-minute best before this game. */
  | { kind: 'results'; game: MentalMathGame; previousBest: number | null }
  | { kind: 'stats' }

/** Zetamac-style timed arithmetic, plus trader modes (fractions, percentages, decimals, big ×). */
export function MentalMathScreen() {
  const [games, setGames] = useState(loadMentalMathGames)
  const [settings, setSettings] = useState(loadMentalMathSettings)
  const [view, setView] = useState<View>({ kind: 'setup' })
  const [infoMode, setInfoMode] = useState<GameMode | null>(null)
  const infoButtons = useRef(new Map<GameMode, HTMLButtonElement>())

  // Focus goes back to the (i) button that opened the dialog, so keyboard users keep their place.
  const closeInfo = useCallback(() => {
    if (infoMode) infoButtons.current.get(infoMode)?.focus()
    setInfoMode(null)
  }, [infoMode])

  useEffect(() => saveMentalMathGames(games), [games])
  useEffect(() => saveMentalMathSettings(settings), [settings])

  const finishGame = useCallback(
    (questions: PlayedQuestion[]) => {
      const game: MentalMathGame = {
        id: crypto.randomUUID(),
        ...settings,
        score: questions.filter((question) => question.answered).length,
        playedAt: Date.now(),
        questions,
      }
      setView({ kind: 'results', game, previousBest: bestScore(games, settings.mode) })
      setGames((current) => [...current, game])
    },
    [games, settings],
  )

  function startGame() {
    setView({ kind: 'playing', round: Date.now() })
  }

  if (view.kind === 'playing') {
    return (
      <MentalMathPlay
        key={view.round}
        mode={settings.mode}
        durationSeconds={settings.durationSeconds}
        onFinish={finishGame}
        onQuit={() => setView({ kind: 'setup' })}
      />
    )
  }

  if (view.kind === 'results') {
    return (
      <MentalMathResults
        game={view.game}
        previousBest={view.previousBest}
        onPlayAgain={startGame}
        onChangeSettings={() => setView({ kind: 'setup' })}
        onShowStats={() => setView({ kind: 'stats' })}
      />
    )
  }

  if (view.kind === 'stats') {
    return <MentalMathStats games={games} initialCategory={settings} onBack={() => setView({ kind: 'setup' })} />
  }

  return (
    <div className="math-setup">
      <div className="math-setup-top">
        <h2 className="math-setup-title">Mental math</h2>
        <button type="button" className="button button-secondary" onClick={() => setView({ kind: 'stats' })}>
          Statistics
        </button>
      </div>

      <section className="card" aria-labelledby="math-mode-heading">
        <h3 id="math-mode-heading" className="card-title">
          Mode
        </h3>
        <div className="math-modes" role="group" aria-label="Mode">
          {GAME_MODES.map(({ mode, label, example }) => {
            const best = bestScore(games, mode)
            const selected = settings.mode === mode
            return (
              <div key={mode} className={selected ? 'math-mode selected' : 'math-mode'}>
                <button
                  type="button"
                  aria-pressed={selected}
                  className="math-mode-select"
                  onClick={() => setSettings({ ...settings, mode })}
                >
                  <span className="math-mode-name">{label}</span>
                  <span className="math-mode-example">{example}</span>
                  <span className="math-mode-best">{best === null ? 'No 2-min best yet' : `2-min best ${best}`}</span>
                </button>
                <button
                  ref={(button) => {
                    if (button) infoButtons.current.set(mode, button)
                  }}
                  type="button"
                  className="math-mode-info"
                  aria-label={`About ${label}`}
                  title={`About ${label}`}
                  onClick={() => setInfoMode(mode)}
                >
                  <InfoIcon />
                </button>
              </div>
            )
          })}
        </div>

        <h3 className="card-title math-length-heading">Length</h3>
        <div className="math-start-row">
          <div className="segmented" role="group" aria-label="Length">
            {DURATIONS.map(({ seconds, label }) => (
              <button
                key={seconds}
                type="button"
                aria-pressed={settings.durationSeconds === seconds}
                className={settings.durationSeconds === seconds ? 'segment active' : 'segment'}
                onClick={() => setSettings({ ...settings, durationSeconds: seconds })}
              >
                {label}
              </button>
            ))}
          </div>
          <button type="button" className="button button-primary" onClick={startGame}>
            Start
          </button>
        </div>
        <p className="hint">
          Type each answer; the next question appears as soon as it’s right. No Enter needed. Bests are kept for
          2-minute games; other lengths are practice.
        </p>
      </section>

      {infoMode && <ModeInfoDialog mode={infoMode} onClose={closeInfo} />}
    </div>
  )
}
