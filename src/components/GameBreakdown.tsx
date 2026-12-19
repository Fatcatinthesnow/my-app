import { useState } from 'react'
import { averagesByKind, formatSeconds, type PlayedQuestion } from '../mentalMath/games'

type Order = 'played' | 'slowest'

/** The slowest question's bar is this long; the rest are drawn to scale. */
const BAR_MAX_PX = 64

/** Every question of a game with its time, plus the average time for each kind of question. */
export function GameBreakdown({ questions }: { questions: PlayedQuestion[] }) {
  const [order, setOrder] = useState<Order>('played')
  const averages = averagesByKind(questions)
  const slowestMs = Math.max(1, ...questions.map((question) => question.ms))
  const numbered = questions.map((question, index) => ({ ...question, number: index + 1 }))
  const rows = order === 'slowest' ? [...numbered].sort((a, b) => b.ms - a.ms) : numbered

  return (
    <div className="breakdown">
      {averages.length > 0 && (
        <table className="breakdown-table kind-table">
          <caption className="breakdown-caption">Average time by type</caption>
          <thead>
            <tr>
              <th scope="col">Type</th>
              <th scope="col" className="numeric">
                Answered
              </th>
              <th scope="col" className="numeric">
                Average
              </th>
            </tr>
          </thead>
          <tbody>
            {averages.map(({ kind, label, count, averageMs }) => (
              <tr key={kind}>
                <td>{label}</td>
                <td className="numeric">{count}</td>
                <td className="numeric">{formatSeconds(averageMs)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}

      <div className="breakdown-header">
        <h3 className="breakdown-caption">Every question</h3>
        <div className="segmented" role="group" aria-label="Order">
          {(
            [
              ['played', 'In order'],
              ['slowest', 'Slowest first'],
            ] as const
          ).map(([value, label]) => (
            <button
              key={value}
              type="button"
              aria-pressed={order === value}
              className={order === value ? 'segment active' : 'segment'}
              onClick={() => setOrder(value)}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {questions.length === 0 ? (
        <p className="empty">No questions in this game.</p>
      ) : (
        <table className="breakdown-table">
          <thead>
            <tr>
              <th scope="col" className="numeric">
                #
              </th>
              <th scope="col">Question</th>
              <th scope="col">Answer</th>
              <th scope="col" className="numeric">
                Time
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((question) => (
              <tr key={question.number} className={question.answered ? undefined : 'unanswered'}>
                <td className="numeric muted">{question.number}</td>
                <td className="breakdown-prompt">{question.prompt}</td>
                <td>{question.answered ? question.answerText : `${question.answerText} (time ran out)`}</td>
                <td className="numeric">
                  <span className="time-cell">
                    <span
                      className="time-bar"
                      style={{ width: `${Math.max(2, (question.ms / slowestMs) * BAR_MAX_PX)}px` }}
                      aria-hidden="true"
                    />
                    {formatSeconds(question.ms)}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  )
}
