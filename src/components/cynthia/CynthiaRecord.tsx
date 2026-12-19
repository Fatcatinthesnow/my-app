import { useMemo, useState } from 'react'
import { dailyResults, monthGrid, recordStats } from '../../cynthia/record'
import type { CynthiaData } from '../../storage'

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']

function monthName(year: number, month: number): string {
  return new Date(year, month, 1).toLocaleDateString(undefined, { month: 'long', year: 'numeric' })
}

function dayLabel(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date).toLocaleDateString(undefined, { month: 'long', day: 'numeric' })
}

/** A month calendar of the days Vito beat Cynthia (their first battle each day), with streaks. */
export function CynthiaRecord({ data, today }: { data: CynthiaData; today: string }) {
  const [todayYear, todayMonth] = today.split('-').map(Number)
  const [shown, setShown] = useState({ year: todayYear, month: todayMonth - 1 })
  const results = useMemo(() => dailyResults(data), [data])
  const stats = recordStats(results, today)
  const weeks = monthGrid(shown.year, shown.month)
  const onCurrentMonth = shown.year === todayYear && shown.month === todayMonth - 1

  function changeMonth(by: number) {
    const next = new Date(shown.year, shown.month + by, 1)
    setShown({ year: next.getFullYear(), month: next.getMonth() })
  }

  return (
    <section className="card cynthia-record-card" aria-labelledby="cynthia-record-title">
      <div className="record-header">
        <h2 className="card-title" id="cynthia-record-title">
          Daily record
        </h2>
        <div className="period-nav">
          <button type="button" className="icon-button" aria-label="Previous month" onClick={() => changeMonth(-1)}>
            ←
          </button>
          <span className="record-month-name">{monthName(shown.year, shown.month)}</span>
          <button
            type="button"
            className="icon-button"
            aria-label="Next month"
            disabled={onCurrentMonth}
            onClick={() => changeMonth(1)}
          >
            →
          </button>
        </div>
      </div>

      <dl className="record-stats">
        <div>
          <dt>Current streak</dt>
          <dd data-testid="current-streak">{stats.currentStreak}</dd>
        </div>
        <div>
          <dt>Best streak</dt>
          <dd>{stats.bestStreak}</dd>
        </div>
        <div>
          <dt>Win rate</dt>
          <dd>{stats.daysPlayed ? `${Math.round((stats.wins / stats.daysPlayed) * 100)}%` : '–'}</dd>
        </div>
      </dl>

      <table className="record-calendar">
        <thead>
          <tr>
            {WEEKDAYS.map((weekday) => (
              <th key={weekday} scope="col">
                {weekday}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeks.map((week, index) => (
            <tr key={index}>
              {week.map((day, column) => {
                if (!day) return <td key={column} />
                const result = results.get(day)
                const classes = ['record-day', result ?? '', day === today ? 'today' : ''].filter(Boolean).join(' ')
                const label = `${dayLabel(day)}: ${result ?? 'no battle'}`
                return (
                  <td key={day}>
                    <span className={classes} aria-label={label} title={label}>
                      {Number(day.slice(8))}
                    </span>
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="record-legend">
        <span className="record-swatch win" /> Win <span className="record-swatch loss" /> Loss
      </p>
    </section>
  )
}
