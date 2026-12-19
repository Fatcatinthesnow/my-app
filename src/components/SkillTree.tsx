import { Fragment } from 'react'
import {
  isMastered,
  levelState,
  MASTERY_MAX,
  masteryOf,
  skillLink,
  type Book,
  type Mastery,
  type TestAttempt,
} from '../lessons/books'

const RING_RADIUS = 30
const RING_LENGTH = 2 * Math.PI * RING_RADIUS

const LEVEL_STATE_LABELS = { complete: 'Complete', open: 'Open' } as const

/** A circle around a skill node that fills with gold as mastery points are earned. */
function MasteryRing({ points }: { points: number }) {
  return (
    <svg className="mastery-ring" viewBox="0 0 68 68" aria-hidden="true">
      <circle className="mastery-ring-track" cx="34" cy="34" r={RING_RADIUS} />
      {/* Left out at 0, where its rounded end would still draw a dot. */}
      {points > 0 && (
        <circle
          className="mastery-ring-fill"
          cx="34"
          cy="34"
          r={RING_RADIUS}
          strokeDasharray={`${(points / MASTERY_MAX) * RING_LENGTH} ${RING_LENGTH}`}
          transform="rotate(-90 34 34)"
        />
      )}
    </svg>
  )
}

interface SkillTreeProps {
  book: Book
  mastery: Mastery
  attempts: TestAttempt[]
  /** Asks to take a level's proficiency exam. */
  onProficiency: (levelNumber: number) => void
}

/** A book's skills as a tree: level 1 at the top, with a lit line below each complete level. */
export function SkillTree({ book, mastery, attempts, onProficiency }: SkillTreeProps) {
  return (
    <div className="skill-tree">
      {book.levels.map((level, index) => {
        const levelNumber = index + 1
        const state = levelState(book, levelNumber, mastery, attempts)
        return (
          <Fragment key={level.title}>
            {index > 0 && (
              <div
                className={`tree-links ${levelState(book, index, mastery, attempts) === 'complete' ? 'lit' : ''}`}
                aria-hidden="true"
              >
                {level.skills.map((skill) => (
                  <span key={skill.id} />
                ))}
              </div>
            )}
            <section className={`tree-level ${state}`} aria-labelledby={`level-${levelNumber}-title`}>
              <div className="tree-level-info">
                <span className="tree-level-number">Level {levelNumber}</span>
                <h3 id={`level-${levelNumber}-title`} className="tree-level-title">
                  {level.title}
                </h3>
                <span className={`level-badge ${state}`}>{LEVEL_STATE_LABELS[state]}</span>
                {state === 'open' && (
                  <button type="button" className="proficiency-button" onClick={() => onProficiency(levelNumber)}>
                    Proficiency
                  </button>
                )}
              </div>
              <ol className="tree-row">
                {level.skills.map((skill) => {
                  const points = masteryOf(mastery, skill.id)
                  const mastered = isMastered(mastery, skill.id)
                  const nodeState = mastered ? 'mastered' : 'open'
                  return (
                    <li key={skill.id}>
                      <a
                        className={`skill-node ${nodeState}`}
                        href={skillLink(book.id, skill.id)}
                        aria-label={`${skill.name}${skill.essential ? ', essential' : ''}: ${points} of ${MASTERY_MAX} mastery points`}
                      >
                        <span className="skill-node-circle">
                          <MasteryRing points={points} />
                          <span className="skill-node-glyph">
                            {skill.glyph}
                          </span>
                          {skill.essential && (
                            <span className="essential-star skill-node-star" aria-hidden="true">
                              ★
                            </span>
                          )}
                        </span>
                        <span className="skill-node-name">{skill.name}</span>
                        <span className="skill-node-points">{mastered ? 'Mastered' : `${points}/${MASTERY_MAX}`}</span>
                      </a>
                    </li>
                  )
                })}
              </ol>
            </section>
          </Fragment>
        )
      })}
    </div>
  )
}
