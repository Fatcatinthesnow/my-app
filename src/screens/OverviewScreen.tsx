import { useState } from 'react'
import { PeriodNav } from '../components/PeriodNav'
import { StudyTimeByClass } from '../components/StudyTimeByClass'
import type { Course } from '../courses'
import { formatExamDate, type Exam } from '../exams'
import { changeLabel, examsInPeriod, periodSummary, type PeriodSummary } from '../overview'
import { periodLabel, periodRange, type PeriodKind } from '../periods'
import { loadMentalMathGames, loadPuzzleUnderstoodAt, loadSolvedProblems } from '../storage'
import { formatHours, sessionsInRange, type StudySession } from '../studySessions'
import { SCREEN_LINKS } from '../useScreen'

interface OverviewScreenProps {
  sessions: StudySession[]
  coursesById: Map<string, Course>
  exams: Exam[]
}

const PERIOD_OPTIONS: { kind: PeriodKind; label: string }[] = [
  { kind: 'day', label: 'Day' },
  { kind: 'week', label: 'Week' },
  { kind: 'month', label: 'Month' },
]

const TILES: { key: keyof PeriodSummary; label: string; link: string }[] = [
  { key: 'studyMs', label: 'Hours studied', link: SCREEN_LINKS.timer },
  { key: 'leetcodeSolved', label: 'LeetCode solved', link: SCREEN_LINKS.leetcode },
  { key: 'leetcodeReviews', label: 'LeetCode reviews', link: SCREEN_LINKS.leetcode },
  { key: 'mentalMathGames', label: 'Mental math games', link: SCREEN_LINKS['mental-math'] },
  { key: 'brainteasers', label: 'Brainteasers understood', link: SCREEN_LINKS.brainteasers },
]

/** What the tiles compare against: the current period's previous one, or for older periods, the one before. */
const PREVIOUS_NAMES: Record<PeriodKind, [string, string]> = {
  day: ['yesterday', 'the day before'],
  week: ['last week', 'the week before'],
  month: ['last month', 'the month before'],
}

const THIS_NAMES: Record<PeriodKind, [string, string]> = {
  day: ['today', 'that day'],
  week: ['this week', 'that week'],
  month: ['this month', 'that month'],
}

/** Study → Overview: a day's, week's, or month's study time and prep, each compared with the one before. */
export function OverviewScreen({ sessions, coursesById, exams }: OverviewScreenProps) {
  const [periodKind, setPeriodKind] = useState<PeriodKind>('week')
  const [offset, setOffset] = useState(0)
  // "Today" and "this week" are fixed when the screen opens, so they don't shift while you look.
  const [now] = useState(() => Date.now())
  // Saved by other screens; read once each time this screen opens.
  const [problems] = useState(loadSolvedProblems)
  const [games] = useState(loadMentalMathGames)
  const [understoodAt] = useState(loadPuzzleUnderstoodAt)

  const data = { sessions, problems, games, understoodAt, exams }
  const range = periodRange(periodKind, offset, now)
  const current = periodSummary(data, range)
  const previous = periodSummary(data, periodRange(periodKind, offset - 1, now))
  const periodExams = examsInPeriod(exams, range).filter((exam) => coursesById.has(exam.classId))
  const isCurrent = offset === 0
  const previousName = PREVIOUS_NAMES[periodKind][isCurrent ? 0 : 1]
  const thisName = THIS_NAMES[periodKind][isCurrent ? 0 : 1]
  const label = periodLabel(periodKind, offset, now)
  // Older periods are named by their dates, so the donut says "in Sep 21 – Sep 27" rather than "that week".
  const periodName = label.title === label.dates ? `in ${label.dates}` : label.title.toLowerCase()

  function choosePeriodKind(kind: PeriodKind) {
    setPeriodKind(kind)
    setOffset(0)
  }

  return (
    <div className="overview">
      <div className="stats-toolbar">
        <div className="segmented" role="group" aria-label="Period">
          {PERIOD_OPTIONS.map(({ kind, label: optionLabel }) => (
            <button
              key={kind}
              type="button"
              aria-pressed={periodKind === kind}
              className={periodKind === kind ? 'segment active' : 'segment'}
              onClick={() => choosePeriodKind(kind)}
            >
              {optionLabel}
            </button>
          ))}
        </div>
        <PeriodNav kind={periodKind} offset={offset} now={now} onOffsetChange={setOffset} />
      </div>

      <section className="card" aria-label="Study and prep numbers">
        <dl className="week-tiles">
          {TILES.map(({ key, label: tileLabel, link }) => {
            const isTime = key === 'studyMs'
            const change = changeLabel(current[key], previous[key], isTime)
            const direction = change.startsWith('+') ? 'up' : change.startsWith('−') ? 'down' : 'same'
            return (
              <div key={key} className="week-tile">
                <dt>
                  <a href={link}>{tileLabel}</a>
                </dt>
                <dd className="week-tile-value" data-testid={`overview-${key}`}>
                  {isTime ? formatHours(current[key]) : current[key]}
                </dd>
                <dd className={`week-tile-change ${direction}`} data-testid={`overview-${key}-change`}>
                  {change === 'Same' ? `Same as ${previousName}` : `${change} vs ${previousName}`}
                </dd>
              </div>
            )
          })}
        </dl>
      </section>

      <StudyTimeByClass periodSessions={sessionsInRange(sessions, range)} coursesById={coursesById} periodName={periodName} />

      <section className="card" aria-labelledby="overview-exams-heading">
        <h2 id="overview-exams-heading" className="card-title">
          Exams {thisName}
        </h2>
        {periodExams.length === 0 ? (
          <p className="empty">No exams {thisName}.</p>
        ) : (
          <ul className="exam-countdown">
            {periodExams.map((exam) => {
              const course = coursesById.get(exam.classId)!
              return (
                <li key={exam.id} className="exam-row">
                  <span className="color-dot" style={{ background: course.color }} aria-hidden="true" />
                  <span className="exam-row-main">
                    <span className="exam-row-title">
                      {course.code} {exam.name}
                    </span>
                  </span>
                  <span className="exam-row-detail">{formatExamDate(exam.date)}</span>
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
