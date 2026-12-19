import { useEffect, useState, type CSSProperties } from 'react'
import type { Course } from '../courses'
import { countdownLabel, formatExamDate, upcomingExams, type Exam } from '../exams'
import { dueForReview, solveStreaks } from '../leetcode'
import { bestScore } from '../mentalMath/games'
import { periodRange } from '../periods'
import { formatTimeRange, timedBlocks, type BlockTiming, type ScheduleBlock } from '../schedule'
import { loadMentalMathGames, loadPuzzleUnderstoodAt, loadSolvedProblems } from '../storage'
import { dayKey, dayStreaks, planFor, planStatus, targetProgress, type StudyPlans } from '../studyPlan'
import { formatHours, sessionMs, sessionsInRange, type RunningTimer, type StudySession } from '../studySessions'
import { SCREEN_LINKS } from '../useScreen'

// Games, puzzles, and LeetCode are saved by their own screens, so the panels reread them on every tick.
const REFRESH_MS = 30 * 1000
const NEUTRAL_BLOCK_COLOR = '#8a8f98'

const TIMING_LABELS: Record<BlockTiming, string | null> = {
  done: 'Done',
  missed: 'Missed',
  now: 'Now',
  next: 'Next',
  later: null,
}

const dateFormat = new Intl.DateTimeFormat('en-US', { weekday: 'long', month: 'short', day: 'numeric' })

function useClock(): number {
  const [now, setNow] = useState(Date.now)
  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), REFRESH_MS)
    return () => clearInterval(intervalId)
  }, [])
  return now
}

function daysText(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'}`
}

interface TodayPanelProps {
  courses: Course[]
  sessions: StudySession[]
  runningTimer: RunningTimer | null
  plans: StudyPlans
  blocks: ScheduleBlock[]
  onToggleBlock: (id: string) => void
}

/** Left panel on wide screens: whether distractions are blocked, today's whole schedule, and today's plan. */
export function TodayPanel({ courses, sessions, runningTimer, plans, blocks, onToggleBlock }: TodayPanelProps) {
  const now = useClock()
  const day = dayKey(now)
  const clock = new Date(now)
  const minutes = clock.getHours() * 60 + clock.getMinutes()
  const activity = { sessions, runningTimer, games: loadMentalMathGames(), understoodAt: loadPuzzleUnderstoodAt(), now }
  const status = planStatus(plans, courses, activity, blocks)
  const progress = planFor(plans, day, courses).targets.map((target) => targetProgress(target, courses, activity))
  const schedule = timedBlocks(blocks, day, minutes)

  const locked = status.hasPlan && !status.done
  const statusDetail = !status.hasPlan
    ? 'No plan or schedule today'
    : status.done
      ? 'Everything for today is done'
      : `${status.remaining.length} ${status.remaining.length === 1 ? 'thing' : 'things'} left today`

  return (
    <aside className="side-panel side-panel-left" aria-label="Today at a glance">
      <section className="card side-card" aria-labelledby="side-today-heading">
        <h2 id="side-today-heading" className="card-title">
          Today
        </h2>
        <p className="side-date">{dateFormat.format(now)}</p>
        <a className={locked ? 'block-status locked' : 'block-status open'} href={SCREEN_LINKS.timer}>
          <span className="block-status-dot" aria-hidden="true" />
          <span className="side-row-main">
            <span className="side-row-title">{locked ? 'Distractions blocked' : 'Distractions open'}</span>
            <span className="side-detail">{statusDetail}</span>
          </span>
        </a>
      </section>

      <section className="card side-card" aria-labelledby="side-schedule-heading">
        <h2 id="side-schedule-heading" className="card-title">
          Schedule
        </h2>
        {schedule.length === 0 ? (
          <p className="empty">
            Nothing scheduled today. <a href={SCREEN_LINKS.schedule}>Plan your day</a>
          </p>
        ) : (
          <ul className="side-list">
            {schedule.map(({ block, timing }) => {
              const range = formatTimeRange(block.start, block.end)
              const color = courses.find((course) => course.id === block.classId)?.color ?? NEUTRAL_BLOCK_COLOR
              return (
                <li key={block.id} className={`side-block ${timing}`}>
                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={block.done}
                    className="timeline-block-check"
                    style={{ '--block-color': color } as CSSProperties}
                    aria-label={`Done: ${block.title}, ${range}`}
                    onClick={() => onToggleBlock(block.id)}
                  >
                    {block.done && '✓'}
                  </button>
                  <a className="side-row-main" href={SCREEN_LINKS.schedule}>
                    <span className="side-row-title">{block.title}</span>
                    <span className="side-detail">
                      {TIMING_LABELS[timing] && (
                        <>
                          <span className="side-timing">{TIMING_LABELS[timing]}</span> ·{' '}
                        </>
                      )}
                      {range}
                    </span>
                  </a>
                </li>
              )
            })}
          </ul>
        )}
      </section>

      <section className="card side-card" aria-labelledby="side-plan-heading">
        <h2 id="side-plan-heading" className="card-title">
          Today’s plan
        </h2>
        {progress.length === 0 ? (
          <p className="empty">
            No goals today. <a href={SCREEN_LINKS.timer}>Set a plan</a>
          </p>
        ) : (
          <ul className="side-list">
            {progress.map((target) => (
              <li key={target.label}>
                <a className={target.done ? 'side-goal done' : 'side-goal'} href={target.link}>
                  <span className="plan-target-row">
                    <span className="side-row-title">
                      {target.done && <span aria-hidden="true">✓ </span>}
                      {target.label}
                    </span>
                    <span className="side-detail">
                      {target.current}/{target.goal} {target.unit}
                    </span>
                  </span>
                  <span
                    className="progress-bar"
                    role="progressbar"
                    aria-label={target.label}
                    aria-valuemin={0}
                    aria-valuemax={target.goal}
                    aria-valuenow={target.current}
                  >
                    <span className="progress-understood" style={{ width: `${(target.current / target.goal) * 100}%` }} />
                  </span>
                </a>
              </li>
            ))}
          </ul>
        )}
      </section>
    </aside>
  )
}

interface StreaksPanelProps {
  sessions: StudySession[]
  runningTimer: RunningTimer | null
  exams: Exam[]
  coursesById: Map<string, Course>
}

/** Right panel on wide screens: study and LeetCode streaks, the Zetamac best, and the next exam. */
export function StreaksPanel({ sessions, runningTimer, exams, coursesById }: StreaksPanelProps) {
  const now = useClock()
  const today = dayKey(now)
  const todayRange = periodRange('day', 0, now)
  const runningToday = runningTimer !== null && runningTimer.startedAt >= todayRange.start

  const studyDays = new Set(sessions.map((session) => dayKey(session.startedAt)))
  if (runningToday) studyDays.add(today)
  const study = dayStreaks(studyDays, today)
  const studiedTodayMs =
    sessionsInRange(sessions, todayRange).reduce((total, session) => total + sessionMs(session), 0) +
    (runningToday ? now - runningTimer.startedAt : 0)

  const problems = loadSolvedProblems()
  const leetcode = solveStreaks(problems, today)
  const due = dueForReview(problems, today).length
  const zetamacBest = bestScore(loadMentalMathGames(), 'zetamac')
  const nextExam = upcomingExams(exams, today).find((exam) => coursesById.has(exam.classId))
  const nextExamCourse = nextExam ? coursesById.get(nextExam.classId) : undefined

  return (
    <aside className="side-panel side-panel-right" aria-label="Streaks and what’s next">
      <section className="card side-card" aria-labelledby="side-streaks-heading">
        <h2 id="side-streaks-heading" className="card-title">
          Streaks
        </h2>
        <ul className="side-list">
          <li>
            <a className="side-stat" href={SCREEN_LINKS.overview}>
              <span className="side-row-main">
                <span className="side-row-title">Study</span>
                <span className="side-detail">
                  {formatHours(studiedTodayMs)} today · best {daysText(study.best)}
                </span>
              </span>
              <span className="side-stat-value">{daysText(study.current)}</span>
            </a>
          </li>
          <li>
            <a className="side-stat" href={SCREEN_LINKS.leetcode}>
              <span className="side-row-main">
                <span className="side-row-title">LeetCode</span>
                <span className="side-detail">
                  {due > 0 ? `${due} due for review` : `best ${daysText(leetcode.best)}`}
                </span>
              </span>
              <span className="side-stat-value">{daysText(leetcode.current)}</span>
            </a>
          </li>
          <li>
            <a className="side-stat" href={SCREEN_LINKS['mental-math']}>
              <span className="side-row-main">
                <span className="side-row-title">Zetamac</span>
                <span className="side-detail">{zetamacBest === null ? 'No 2-minute game yet' : '2-minute best'}</span>
              </span>
              <span className="side-stat-value">{zetamacBest ?? '–'}</span>
            </a>
          </li>
        </ul>
      </section>

      <section className="card side-card" aria-labelledby="side-exam-heading">
        <h2 id="side-exam-heading" className="card-title">
          Next exam
        </h2>
        {nextExam && nextExamCourse ? (
          <a className="side-stat" href={SCREEN_LINKS.timer}>
            <span className="color-dot" style={{ background: nextExamCourse.color }} aria-hidden="true" />
            <span className="side-row-main">
              <span className="side-row-title">
                {nextExamCourse.code} {nextExam.name}
              </span>
              <span className="side-detail">{formatExamDate(nextExam.date)}</span>
            </span>
            <span className="side-stat-value small">{countdownLabel(nextExam.date, today)}</span>
          </a>
        ) : (
          <p className="empty">
            No exams coming up. <a href={SCREEN_LINKS.classes}>Add exam dates</a>
          </p>
        )}
      </section>
    </aside>
  )
}
