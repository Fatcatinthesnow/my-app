import { useState, type FormEvent } from 'react'
import { parseAnswer } from '../mentalMath/rational'
import { isComplete, type TestQuestion, type TestResponse } from '../lessons/tests'
import { MathText } from './MathText'

interface QuizRunnerProps {
  /** "Derivatives quiz" or "Mathematics level 1 test" */
  title: string
  questions: TestQuestion[]
  onFinish: (responses: TestResponse[]) => void
  onQuit: () => void
}

/** A quiz or test in progress: one question at a time, no going back, and no marking until the end. */
export function QuizRunner({ title, questions, onFinish, onQuit }: QuizRunnerProps) {
  const [responses, setResponses] = useState<TestResponse[]>([])
  const [response, setResponse] = useState<TestResponse | null>(null)
  const [confirmingQuit, setConfirmingQuit] = useState(false)

  const index = responses.length
  const question = questions[index]
  const isLast = index === questions.length - 1
  const ready = isComplete(question, response)
  const typed = typeof response === 'string' ? response : ''
  const unreadable = question.kind === 'number' && typed.trim() !== '' && parseAnswer(typed) === null

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (!ready || response === null) return
    const answered = [...responses, response]
    if (isLast) {
      onFinish(answered)
      return
    }
    setResponses(answered)
    setResponse(null)
  }

  return (
    <section className="card level-test" aria-label={title}>
      <div className="level-test-bar">
        <span className="level-test-name">{title}</span>
        <span className="level-test-count">
          Question {index + 1} of {questions.length}
        </span>
      </div>
      <div
        className="progress-bar"
        role="progressbar"
        aria-label="Questions answered"
        aria-valuemin={0}
        aria-valuemax={questions.length}
        aria-valuenow={index}
      >
        <span className="progress-answered" style={{ width: `${(index / questions.length) * 100}%` }} />
      </div>

      {/* A new key per question clears the answer box and moves focus to it. */}
      <form key={index} className="test-question" onSubmit={handleSubmit} noValidate>
        <p className="test-topic">{question.topic}</p>
        <p id="test-prompt" className="test-prompt">
          <MathText text={question.prompt} />
        </p>

        {question.kind === 'number' ? (
          <div className="test-answer-field">
            <input
              className="test-answer"
              aria-labelledby="test-prompt"
              aria-describedby="test-answer-hint"
              aria-invalid={unreadable}
              // Fractions need a slash and negatives a minus, which number keypads lack.
              inputMode="text"
              autoComplete="off"
              autoFocus
              placeholder="Your answer"
              value={typed}
              onChange={(event) => setResponse(event.target.value)}
            />
            <p id="test-answer-hint" className={unreadable ? 'field-error' : 'hint'}>
              {unreadable
                ? 'That isn’t a number yet. Use digits, a decimal point, or a fraction like -3/4.'
                : 'Type a whole number, a decimal, or a fraction like -3/4.'}
            </p>
          </div>
        ) : (
          <fieldset className="test-choices" aria-labelledby="test-prompt">
            {question.choices.map((choice, choiceIndex) => (
              <label key={choice} className={response === choiceIndex ? 'test-choice selected' : 'test-choice'}>
                <input
                  type="radio"
                  name="choice"
                  checked={response === choiceIndex}
                  onChange={() => setResponse(choiceIndex)}
                />
                <span>
                  <MathText text={choice} />
                </span>
              </label>
            ))}
          </fieldset>
        )}

        <div className="test-actions">
          <button type="submit" className="button button-primary" disabled={!ready}>
            {isLast ? 'Finish' : 'Next'}
          </button>
          <span className="hint">You can’t change an answer after moving on.</span>
        </div>
      </form>

      <div className="test-quit">
        {confirmingQuit ? (
          <>
            <span className="hint">Quit? This attempt won’t count.</span>
            <button type="button" className="button button-secondary" onClick={() => setConfirmingQuit(false)}>
              Keep going
            </button>
            <button type="button" className="button button-danger" onClick={onQuit}>
              Quit
            </button>
          </>
        ) : (
          <button type="button" className="inline-link button-reset" onClick={() => setConfirmingQuit(true)}>
            Quit
          </button>
        )}
      </div>
    </section>
  )
}
