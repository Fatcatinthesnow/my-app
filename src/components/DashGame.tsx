import { useEffect, useRef, useState } from 'react'
import { drawFrame, type Particle } from '../arcade/drawDash'
import { difficultyClass, type Difficulty } from '../arcade/levels'
import { percentDone, startRun, step, TICK_SECONDS, type Level, type RunState } from '../arcade/physics'
import { formatPlayTime } from '../arcade/playTime'
import { SCREEN_LINKS } from '../useScreen'

type Phase = 'ready' | 'playing' | 'crashed' | 'paused' | 'complete' | 'out-of-time'

const JUMP_KEYS = new Set(['Space', 'ArrowUp', 'KeyW'])
const PAUSE_KEYS = new Set(['Escape', 'KeyP'])
const RESPAWN_SECONDS = 0.7
/** Play time is handed to the app this often, so the saved total stays close to the truth. */
const SPEND_FLUSH_MS = 500
/** A long frame (a hidden tab, a hiccup) counts as at most this much time. */
const MAX_FRAME_SECONDS = 0.1
const SPIN_PER_SECOND = Math.PI / 0.44

interface DashGameProps {
  levelName: string
  difficulty: Difficulty
  level: Level
  timeLeftMs: number
  onSpend: (ms: number) => void
  onAttemptEnd: (percent: number, completed: boolean) => void
  onExit: () => void
}

/** One level of Solar Dash: an auto-running cube that jumps on Space, click, or tap. */
export function DashGame({ levelName, difficulty, level, timeLeftMs, onSpend, onAttemptEnd, onExit }: DashGameProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [phase, setPhaseState] = useState<Phase>(timeLeftMs > 0 ? 'ready' : 'out-of-time')
  const [attempt, setAttempt] = useState(1)
  const phaseRef = useRef(phase)
  const pausedFrom = useRef<Phase>('playing')
  const held = useRef(false)

  // The animation loop reads the latest props through refs instead of restarting on every render.
  const latest = useRef({ timeLeftMs, onSpend, onAttemptEnd })
  useEffect(() => {
    latest.current = { timeLeftMs, onSpend, onAttemptEnd }
  })

  function setPhase(next: Phase) {
    phaseRef.current = next
    setPhaseState(next)
  }

  function press() {
    if (phaseRef.current === 'ready') setPhase('playing')
    if (phaseRef.current === 'playing' || phaseRef.current === 'crashed') held.current = true
  }

  function pause() {
    if (phaseRef.current !== 'playing' && phaseRef.current !== 'crashed') return
    pausedFrom.current = phaseRef.current
    held.current = false
    setPhase('paused')
  }

  function resume() {
    if (phaseRef.current === 'paused') setPhase(pausedFrom.current)
  }

  function restart() {
    setAttempt(1)
    setPhase(latest.current.timeLeftMs > 0 ? 'ready' : 'out-of-time')
  }

  // Keyboard, pointer, and leaving the tab.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (JUMP_KEYS.has(event.code)) {
        event.preventDefault()
        if (!event.repeat) press()
      } else if (PAUSE_KEYS.has(event.code)) {
        if (phaseRef.current === 'paused') resume()
        else pause()
      }
    }
    function handleKeyUp(event: KeyboardEvent) {
      if (!JUMP_KEYS.has(event.code)) return
      event.preventDefault()
      held.current = false
    }
    function release() {
      held.current = false
    }
    function handleVisibility() {
      if (document.hidden) pause()
    }
    window.addEventListener('keydown', handleKeyDown)
    window.addEventListener('keyup', handleKeyUp)
    window.addEventListener('pointerup', release)
    window.addEventListener('pointercancel', release)
    window.addEventListener('blur', pause)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('keydown', handleKeyDown)
      window.removeEventListener('keyup', handleKeyUp)
      window.removeEventListener('pointerup', release)
      window.removeEventListener('pointercancel', release)
      window.removeEventListener('blur', pause)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
    // press, pause, and resume only touch refs, so these listeners never go stale.
  }, [])

  // The game loop: physics in fixed ticks, play time, and drawing.
  useEffect(() => {
    const context = canvasRef.current?.getContext('2d')
    if (!context) return

    let run: RunState = startRun()
    let attemptNumber = 1
    let leftoverSeconds = 0
    let crashedFor = 0
    let rotation = 0
    let cameraY = 0
    let particles: Particle[] = []
    let unspentMs = 0
    let lastFlush = performance.now()
    let lastFrame = performance.now()
    let previousPhase = phaseRef.current
    let animationFrame = 0

    function flushSpend() {
      if (unspentMs <= 0) return
      latest.current.onSpend(Math.round(unspentMs))
      unspentMs = 0
      lastFlush = performance.now()
    }

    function burst() {
      particles = Array.from({ length: 18 }, (_, index) => {
        const angle = (index / 18) * Math.PI * 2
        const speed = 4 + (index % 3) * 2
        return {
          x: run.x + 0.5,
          y: run.y + 0.5,
          velocityX: Math.cos(angle) * speed,
          velocityY: Math.sin(angle) * speed,
          life: 1,
        }
      })
    }

    function update(seconds: number, now: number) {
      const phase = phaseRef.current
      if (phase === 'ready' && previousPhase !== 'ready') {
        run = startRun()
        attemptNumber = 1
        rotation = 0
        particles = []
      }
      previousPhase = phase

      if (phase === 'playing' || phase === 'crashed') {
        unspentMs += seconds * 1000
        if (latest.current.timeLeftMs - unspentMs <= 0) {
          unspentMs = latest.current.timeLeftMs
          flushSpend()
          held.current = false
          setPhase('out-of-time')
          return
        }
        if (now - lastFlush >= SPEND_FLUSH_MS) flushSpend()
      }

      if (phase === 'playing') {
        leftoverSeconds += seconds
        while (leftoverSeconds >= TICK_SECONDS && run.outcome === 'running') {
          leftoverSeconds -= TICK_SECONDS
          step(level, run, held.current)
        }
        if (run.onGround) {
          const nearestQuarter = Math.round(rotation / (Math.PI / 2)) * (Math.PI / 2)
          rotation += (nearestQuarter - rotation) * Math.min(1, seconds * 25)
        } else {
          rotation += SPIN_PER_SECOND * seconds
        }
        if (run.outcome === 'crashed') {
          latest.current.onAttemptEnd(percentDone(level, run), false)
          burst()
          crashedFor = 0
          setPhase('crashed')
        } else if (run.outcome === 'complete') {
          flushSpend()
          latest.current.onAttemptEnd(100, true)
          setPhase('complete')
        }
      } else if (phase === 'crashed') {
        crashedFor += seconds
        if (crashedFor >= RESPAWN_SECONDS) {
          run = startRun()
          rotation = 0
          leftoverSeconds = 0
          attemptNumber += 1
          setAttempt(attemptNumber)
          setPhase('playing')
        }
      }

      for (const particle of particles) {
        particle.x += particle.velocityX * seconds
        particle.y += particle.velocityY * seconds
        particle.life -= seconds * 1.6
      }
      particles = particles.filter((particle) => particle.life > 0)
      // In the ship, the camera rises one block and holds still, so the ground and ceiling both show.
      const targetCameraY = run.mode === 'ship' ? 1 : Math.max(0, run.y - 4)
      cameraY += (targetCameraY - cameraY) * Math.min(1, seconds * 6)
    }

    // An arrow function (not hoisted), so TypeScript knows `context` was checked above.
    const frame = (now: number) => {
      const seconds = Math.min(MAX_FRAME_SECONDS, (now - lastFrame) / 1000)
      lastFrame = now
      update(seconds, now)
      const showPlayer = phaseRef.current !== 'crashed'
      drawFrame(context, level, { run, rotation, cameraY, particles, attemptNumber, showPlayer })
      animationFrame = requestAnimationFrame(frame)
    }
    animationFrame = requestAnimationFrame(frame)

    return () => {
      cancelAnimationFrame(animationFrame)
      flushSpend()
    }
  }, [level])

  const outOfTime = phase === 'out-of-time'

  return (
    <section className="card dash-game" aria-label={`Solar Dash: ${levelName}`}>
      <div className="dash-game-bar">
        <span className="dash-game-title">
          {levelName} <span className={`dash-difficulty ${difficultyClass(difficulty)}`}>{difficulty}</span>
        </span>
        <span className={timeLeftMs < 60_000 ? 'dash-time ending' : 'dash-time'} data-testid="dash-time-left">
          {formatPlayTime(timeLeftMs)} left
        </span>
        <span className="dash-game-actions">
          {(phase === 'playing' || phase === 'crashed') && (
            <button type="button" className="button button-secondary" onClick={pause}>
              Pause
            </button>
          )}
          <button type="button" className="button button-secondary" onClick={onExit}>
            Levels
          </button>
        </span>
      </div>

      <div
        className="dash-stage"
        onPointerDown={(event) => {
          event.preventDefault()
          press()
        }}
      >
        <canvas ref={canvasRef} className="dash-canvas" aria-hidden="true" />

        {phase === 'ready' && (
          <div className="dash-overlay dash-overlay-hint">
            <p className="dash-overlay-title">Press Space, click, or tap to jump</p>
            <p className="dash-overlay-text">
              Hold to keep jumping. Press on a yellow ring to jump again. Through the pink portal you fly a ship: hold to
              rise, let go to fall. Your play clock starts on the first jump.
            </p>
          </div>
        )}
        {phase === 'paused' && (
          <div className="dash-overlay" onPointerDown={(event) => event.stopPropagation()}>
            <p className="dash-overlay-title">Paused</p>
            <p className="dash-overlay-text">Your play clock is stopped.</p>
            <div className="dash-overlay-actions">
              <button type="button" className="button button-primary" onClick={resume}>
                Resume
              </button>
              <button type="button" className="button button-secondary" onClick={onExit}>
                Back to levels
              </button>
            </div>
          </div>
        )}
        {phase === 'complete' && (
          <div className="dash-overlay" onPointerDown={(event) => event.stopPropagation()}>
            <p className="dash-overlay-title">Level complete!</p>
            <p className="dash-overlay-text">
              {levelName} beaten in {attempt} {attempt === 1 ? 'attempt' : 'attempts'}. The next level is unlocked.
            </p>
            <div className="dash-overlay-actions">
              <button type="button" className="button button-primary" onClick={onExit}>
                Back to levels
              </button>
              <button type="button" className="button button-secondary" onClick={restart}>
                Play again
              </button>
            </div>
          </div>
        )}
        {outOfTime && (
          <div className="dash-overlay" onPointerDown={(event) => event.stopPropagation()}>
            <p className="dash-overlay-title">Out of play time</p>
            <p className="dash-overlay-text">Every minute you study earns a minute here.</p>
            <div className="dash-overlay-actions">
              <a className="button button-primary" href={SCREEN_LINKS.timer}>
                Go study
              </a>
              <button type="button" className="button button-secondary" onClick={onExit}>
                Back to levels
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
