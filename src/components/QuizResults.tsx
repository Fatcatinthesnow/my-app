import type { ReactNode } from 'react'
import {
  correctAnswerText,
  isCorrect,
  responseText,
  score,
  scoreByTopic,
  type TestQuestion,
  type TestResponse,
} from '../lessons/tests'
import { MathText } from './MathText'

interface QuizResultsProps {
  questions: TestQuestion[]
  responses: TestResponse[]
  /** Colors the score: green for a pass or a good quiz, red otherwise. */
  good: boolean
  verdict: string
  message: ReactNode
  actions: ReactNode
  /** Show how each skill went (for a level test, which mixes skills). */
  showTopics: boolean
}

/** A marked quiz or test: the score, a verdict, and every question with its explanation. */
export function QuizResults({ questions, responses, good, verdict, message, actions, showTopics }: QuizResultsProps) {
  return (
    <div className="test-results">
      <section className={good ? 'card results-summary passed' : 'card results-summary'} aria-label="Score">
        <p className="results-score">
          <strong data-testid="test-score">{score(questions, responses)}</strong> / {questions.length}
        </p>
        <div className="results-text">
          <h2 className="results-verdict">{verdict}</h2>
          <p className="empty">{message}</p>
        </div>
        <div className="results-actions">{actions}</div>
      </section>

      {showTopics && (
        <section className="card" aria-labelledby="topic-scores-heading">
          <h2 id="topic-scores-heading" className="card-title">
            By skill
          </h2>
          <ul className="topic-scores">
            {scoreByTopic(questions, responses).map(({ topic, correct, total }) => (
              <li key={topic} className={correct === total ? 'topic-score full' : 'topic-score'}>
                <span>{topic}</span>
                <strong>
                  {correct}/{total}
                </strong>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="card" aria-labelledby="review-heading">
        <h2 id="review-heading" className="card-title">
          Every question
        </h2>
        <ol className="review-list">
          {questions.map((question, index) => {
            const right = isCorrect(question, responses[index])
            return (
              <li key={index} className={right ? 'review-item right' : 'review-item wrong'}>
                <p className="review-heading">
                  <span className="review-mark">{right ? '✓ Right' : '✗ Wrong'}</span>
                  <span className="review-topic">
                    {index + 1}. {question.topic}
                  </span>
                </p>
                <p className="review-prompt">
                  <MathText text={question.prompt} />
                </p>
                <p className="review-answer">
                  Your answer: <MathText text={responseText(question, responses[index])} />
                  {!right && (
                    <>
                      {' · '}Correct: <MathText text={correctAnswerText(question)} />
                    </>
                  )}
                </p>
                <p className="review-explanation">
                  <MathText text={question.explanation} />
                </p>
              </li>
            )
          })}
        </ol>
      </section>
    </div>
  )
}
