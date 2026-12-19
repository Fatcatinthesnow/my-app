import { useState } from 'react'
import type { Lesson } from '../lessons/lesson'
import { QUIZ_LENGTH } from '../lessons/tests'
import { LessonFormula, LessonText } from './LessonMath'

interface LessonViewProps {
  lesson: Lesson
  skillName: string
  levelNumber: number
  levelTitle: string
  mastered: boolean
  onStartQuiz: () => void
  onBack: () => void
}

/** A skill's lesson: the key idea, a worked example revealed one step at a time, a common trap, then the quiz. */
export function LessonView({
  lesson,
  skillName,
  levelNumber,
  levelTitle,
  mastered,
  onStartQuiz,
  onBack,
}: LessonViewProps) {
  const [stepsShown, setStepsShown] = useState(0)
  const { example } = lesson
  const solved = stepsShown === example.steps.length

  return (
    <article className="card lesson" aria-labelledby="lesson-title">
      <button type="button" className="lesson-back" onClick={onBack}>
        ← Back to the skill
      </button>
      <header>
        <p className="level-eyebrow">
          Level {levelNumber} · {levelTitle}
        </p>
        <h2 id="lesson-title" className="skill-dialog-title">
          {skillName}
        </h2>
      </header>

      <section className="lesson-section" aria-labelledby="lesson-key-idea">
        <h3 id="lesson-key-idea" className="card-title">
          Key idea
        </h3>
        {lesson.keyIdea.map((paragraph) => (
          <p key={paragraph} className="lesson-text">
            <LessonText text={paragraph} />
          </p>
        ))}
        <div className="lesson-formulas" role="group" aria-label="Formulas">
          {lesson.formulas.map((formula) => (
            <LessonFormula key={formula} tex={formula} />
          ))}
        </div>
      </section>

      <section className="lesson-section" aria-labelledby="lesson-example">
        <h3 id="lesson-example" className="card-title">
          Worked example
        </h3>
        <p className="lesson-problem">
          <LessonText text={example.problem} />
        </p>
        <p className="hint">Try it yourself first, then reveal the solution one step at a time.</p>
        {/* Announces each step as it appears. */}
        <ol className="lesson-steps" aria-live="polite">
          {example.steps.slice(0, stepsShown).map((step) => (
            <li key={step}>
              <LessonText text={step} />
            </li>
          ))}
        </ol>
        {solved ? (
          <p className="lesson-answer">
            <strong>Answer:</strong> <LessonText text={example.answer} />
          </p>
        ) : (
          <button
            type="button"
            className="button button-secondary lesson-reveal"
            // Counting from the previous value keeps a quick double-click from losing a step.
            onClick={() => setStepsShown((shown) => Math.min(shown + 1, example.steps.length))}
          >
            Show step {stepsShown + 1} of {example.steps.length}
          </button>
        )}
      </section>

      <section className="lesson-section" aria-labelledby="lesson-trap">
        <h3 id="lesson-trap" className="card-title">
          Common trap
        </h3>
        <p className="lesson-text lesson-trap-text">
          <LessonText text={lesson.trap} />
        </p>
      </section>

      <footer className="skill-quiz-start lesson-footer">
        <button type="button" className="button button-primary" onClick={onStartQuiz}>
          {mastered ? 'Practice quiz' : 'Start quiz'}
        </button>
        <span className="hint">{QUIZ_LENGTH} questions on {skillName}</span>
      </footer>
    </article>
  )
}
