import { useRef } from 'react'
import type { Level } from '../lessons/books'
import { PASS_SCORE, TEST_LENGTH } from '../lessons/tests'
import { Modal } from './Modal'

interface ProficiencyWarningProps {
  level: Level
  levelNumber: number
  onBegin: () => void
  onCancel: () => void
}

/** The rules of a proficiency exam, shown before it starts so it's never begun by accident. */
export function ProficiencyWarning({ level, levelNumber, onBegin, onCancel }: ProficiencyWarningProps) {
  // Cancel has focus first, so pressing Enter by habit doesn't start the exam.
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  return (
    <Modal
      labelledBy="proficiency-title"
      className="proficiency-warning"
      role="alertdialog"
      initialFocusRef={cancelButtonRef}
      onClose={onCancel}
    >
      <p className="proficiency-badge">⚠ Proficiency exam</p>
      <h2 id="proficiency-title" className="skill-dialog-title">
        Level {levelNumber}: {level.title}
      </h2>
      <p className="modal-summary">
        This exam checks whether you already know this level well enough to skip it. Read the rules before you begin:
      </p>
      <ul className="modal-list">
        <li>
          {TEST_LENGTH} questions, {TEST_LENGTH / level.skills.length} from each of the level’s {level.skills.length}{' '}
          skills.
        </li>
        <li>
          <strong>No going back:</strong> once you move to the next question, your answer is final.
        </li>
        <li>Nothing is marked until the end.</li>
        <li>
          You need <strong>{PASS_SCORE} right ({Math.round((PASS_SCORE / TEST_LENGTH) * 100)}%)</strong> to pass.{' '}
          Passing completes this level, but it doesn’t add mastery points.
        </li>
        <li>If you quit partway, the attempt doesn’t count. You can retake the exam with new questions anytime.</li>
      </ul>
      <div className="proficiency-actions">
        <button ref={cancelButtonRef} type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-primary" onClick={onBegin}>
          Begin exam
        </button>
      </div>
    </Modal>
  )
}
