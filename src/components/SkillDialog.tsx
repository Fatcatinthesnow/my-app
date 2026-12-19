import { useRef } from 'react'
import { MASTERY_MAX, POINTS_PER_RIGHT_ANSWER, type Level, type Skill } from '../lessons/books'
import { QUIZ_LENGTH } from '../lessons/tests'
import { Modal } from './Modal'

interface SkillDialogProps {
  skill: Skill
  level: Level
  levelNumber: number
  points: number
  onReadLesson: () => void
  onStartQuiz: () => void
  onClose: () => void
}

/** A skill's card: what it covers, its mastery, its lesson, and its quiz. Closes on ×, Escape, or a click outside. */
export function SkillDialog({
  skill,
  level,
  levelNumber,
  points,
  onReadLesson,
  onStartQuiz,
  onClose,
}: SkillDialogProps) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)

  const mastered = points >= MASTERY_MAX

  return (
    <Modal labelledBy="skill-dialog-title" className="skill-dialog" initialFocusRef={closeButtonRef} onClose={onClose}>
      <div className="modal-header">
        <div>
          <p className="level-eyebrow">
            Level {levelNumber} · {level.title}
          </p>
          <h2 id="skill-dialog-title" className="skill-dialog-title">
            {skill.name}
          </h2>
        </div>
        <button ref={closeButtonRef} type="button" className="icon-button" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>

      {skill.essential && (
        <p className="essential-note">
          <span className="essential-star" aria-hidden="true">
            ★
          </span>
          Essential for quant trading interviews
        </p>
      )}

      <p className="modal-summary">{skill.description}</p>

      <div className="skill-mastery">
        <div className="skill-mastery-text">
          <span>{mastered ? 'Mastered' : 'Mastery'}</span>
          <span>
            <strong>{points}</strong> / {MASTERY_MAX} points
          </span>
        </div>
        <div
          className="progress-bar"
          role="progressbar"
          aria-label="Mastery points"
          aria-valuemin={0}
          aria-valuemax={MASTERY_MAX}
          aria-valuenow={points}
        >
          <span className="progress-mastery" style={{ width: `${(points / MASTERY_MAX) * 100}%` }} />
        </div>
      </div>

      <div className="skill-lesson-start">
        <button type="button" className="button button-secondary" onClick={onReadLesson}>
          Read lesson
        </button>
        <span className="hint">Key idea, a worked example, and a common trap</span>
      </div>

      <div className="skill-quiz-start">
        <button type="button" className="button button-primary" onClick={onStartQuiz}>
          {mastered ? 'Practice quiz' : 'Start quiz'}
        </button>
        <span className="hint">
          {QUIZ_LENGTH} questions · +{POINTS_PER_RIGHT_ANSWER} points per right answer
        </span>
      </div>

      <h3 className="card-title skill-study-title">Study for this level</h3>
      <ul className="resource-list">
        {level.resources.map((resource) => {
          const external = resource.url.startsWith('https://')
          return (
            <li key={resource.url}>
              <a
                className="resource-link"
                href={resource.url}
                target={external ? '_blank' : undefined}
                rel={external ? 'noreferrer' : undefined}
              >
                {resource.label}
                {external && <span aria-hidden="true"> ↗</span>}
              </a>
            </li>
          )
        })}
      </ul>
    </Modal>
  )
}
