import { useMemo, useState } from 'react'
import { difficultyClass, isUnlocked, LEVELS, type LevelProgress } from '../arcade/levels'
import { formatPlayTime } from '../arcade/playTime'
import { PLAYTEST_MODE } from '../arcade/playtest'
import { DashGame } from '../components/DashGame'
import { SCREEN_LINKS } from '../useScreen'

const PLAYTEST_TIME_MS = 99 * 60 * 60 * 1000

interface ArcadeScreenProps {
  timeLeftMs: number
  progress: Record<string, LevelProgress>
  onSpend: (ms: number) => void
  onAttemptEnd: (levelId: string, percent: number, completed: boolean) => void
}

function levelStatus(index: number, progress: Record<string, LevelProgress>): string {
  const level = LEVELS[index]
  if (!isUnlocked(index, progress)) return `Locked: finish ${LEVELS[index - 1].name} first`
  const saved = progress[level.id]
  if (!saved || saved.attempts === 0) return 'Not played yet'
  const attempts = `${saved.attempts} ${saved.attempts === 1 ? 'attempt' : 'attempts'}`
  return saved.completed ? `Finished · ${attempts}` : `Best ${saved.bestPercent}% · ${attempts}`
}

/** Solar Dash: levels from Hard to Easy Demon, played with minutes earned by studying. */
export function ArcadeScreen({ timeLeftMs: earnedMs, progress, onSpend, onAttemptEnd }: ArcadeScreenProps) {
  const timeLeftMs = PLAYTEST_MODE ? PLAYTEST_TIME_MS : earnedMs
  const [playingId, setPlayingId] = useState<string | null>(null)
  const playing = LEVELS.find((level) => level.id === playingId)
  const builtLevel = useMemo(() => playing?.build() ?? null, [playing])

  if (playing && builtLevel) {
    return (
      <DashGame
        levelName={playing.name}
        difficulty={playing.difficulty}
        level={builtLevel}
        timeLeftMs={timeLeftMs}
        onSpend={(ms) => {
          if (!PLAYTEST_MODE) onSpend(ms)
        }}
        onAttemptEnd={(percent, completed) => {
          if (!PLAYTEST_MODE) onAttemptEnd(playing.id, percent, completed)
        }}
        onExit={() => setPlayingId(null)}
      />
    )
  }

  const hasTime = timeLeftMs > 0

  return (
    <section className="card dash-levels" aria-labelledby="dash-levels-title">
      <div className="dash-levels-header">
        <div>
          <h2 className="card-title" id="dash-levels-title">
            Solar Dash
          </h2>
          <p className="dash-levels-intro">
            Every minute you study earns a minute of play. The clock only runs while a level is moving.
          </p>
        </div>
        <div className="dash-bank">
          <span className="dash-bank-time" data-testid="dash-bank-time">
            {formatPlayTime(timeLeftMs)}
          </span>
          <span className="dash-bank-label">play time left</span>
        </div>
      </div>

      {!hasTime && (
        <p className="dash-empty">
          No play time yet. <a href={SCREEN_LINKS.timer}>Finish a study session</a> to earn some.
        </p>
      )}

      <ol className="dash-level-list">
        {LEVELS.map((level, index) => {
          const unlocked = isUnlocked(index, progress)
          return (
            <li key={level.id} className={unlocked ? 'dash-level' : 'dash-level locked'}>
              <span className="dash-level-number">{index + 1}</span>
              <span className="dash-level-info">
                <span className="dash-level-name">
                  {level.name}
                  <span className={`dash-difficulty ${difficultyClass(level.difficulty)}`}>{level.difficulty}</span>
                </span>
                <span className="dash-level-status">{levelStatus(index, progress)}</span>
              </span>
              {unlocked && (
                <button
                  type="button"
                  className="button button-primary"
                  disabled={!hasTime}
                  onClick={() => setPlayingId(level.id)}
                  aria-label={`Play ${level.name}`}
                >
                  Play
                </button>
              )}
            </li>
          )
        })}
      </ol>
    </section>
  )
}
