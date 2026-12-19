import { useEffect, useRef, useState } from 'react'
import { durationLabel, modeLabel, type PlayedQuestion } from '../mentalMath/games'
import { nextQuestion, type GameMode, type Question, type QuestionKind } from '../mentalMath/questions'
import { equals, parseAnswer } from '../mentalMath/rational'

/** Shown under the answer box where the expected format isn't obvious from the question. */
const FORMAT_HINTS: Partial<Record<QuestionKind, string>> = {
  'fraction-to-decimal': 'Type a decimal, like 0.375',
  'fraction-to-percent': 'Type the percent, like 37.5',
  'fraction-arithmetic': 'Type a fraction (19/12) or an exact decimal',
  'percent-change': 'Type the percent, like 15 or -20',
}

function formatClock(ms: number): string {
  const totalSeconds = Math.ceil(Math.max(0, ms) / 1000)
  return `${Math.floor(totalSeconds / 60)}:${String(totalSeconds % 60).padStart(2, '0')}`
}

interface MentalMathPlayProps {
  mode: GameMode
  durationSeconds: number
  onFinish: (questions: PlayedQuestion[]) => void
  onQuit: () => void
}

/** One timed game: the next question appears as soon as the typed answer is right. */
export function MentalMathPlay({ mode, durationSeconds, onFinish, onQuit }: MentalMathPlayProps) {
  const [endsAt] = useState(() => Date.now() + durationSeconds * 1000)
  const [now, setNow] = useState(() => Date.now())
  const [question, setQuestion] = useState<Question>(() => nextQuestion(mode, null))
  const [shownAt, setShownAt] = useState(() => Date.now())
  const [typed, setTyped] = useState('')
  const [played, setPlayed] = useState<PlayedQuestion[]>([])
  const finished = useRef(false)

  const remainingMs = endsAt - now

  useEffect(() => {
    const interval = window.setInterval(() => setNow(Date.now()), 100)
    return () => window.clearInterval(interval)
  }, [])

  useEffect(() => {
    if (remainingMs > 0 || finished.current) return
    finished.current = true
    const { kind, prompt, answerText } = question
    onFinish([...played, { kind, prompt, answerText, ms: endsAt - shownAt, answered: false }])
  }, [remainingMs, question, played, endsAt, shownAt, onFinish])

  function handleTyped(value: string) {
    setTyped(value)
    const answer = parseAnswer(value, question.format)
    if (!answer || !equals(answer, question.answer) || remainingMs <= 0) return

    const answeredAt = Date.now()
    const { kind, prompt, answerText } = question
    setPlayed([...played, { kind, prompt, answerText, ms: answeredAt - shownAt, answered: true }])
    setQuestion(nextQuestion(mode, question))
    setShownAt(answeredAt)
    setTyped('')
  }

  const hint = FORMAT_HINTS[question.kind]

  return (
    <section className="card math-play" aria-label={`${modeLabel(mode)}, ${durationLabel(durationSeconds)} game`}>
      <div className="math-play-bar">
        <span className="math-play-stat">
          Score <strong data-testid="math-score">{played.length}</strong>
        </span>
        <span className={remainingMs <= 10_000 ? 'math-play-stat math-clock ending' : 'math-play-stat math-clock'}>
          <strong data-testid="math-clock">{formatClock(remainingMs)}</strong>
        </span>
      </div>

      <p className="math-prompt" aria-live="polite" data-testid="math-prompt">
        {question.prompt}
      </p>

      <input
        className="math-answer"
        aria-label="Answer"
        aria-describedby={hint ? 'math-hint' : undefined}
        // Fractions need a slash and percent changes a minus, which number keypads lack.
        inputMode={question.format === 'decimal' && question.kind !== 'percent-change' ? 'decimal' : 'text'}
        autoComplete="off"
        autoFocus
        value={typed}
        onChange={(event) => handleTyped(event.target.value)}
      />
      <p id="math-hint" className="hint math-hint">
        {hint ?? ' '}
      </p>

      <button type="button" className="button button-secondary math-quit" onClick={onQuit}>
        Quit without saving
      </button>
    </section>
  )
}
