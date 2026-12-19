import { useRef } from 'react'
import { modeLabel } from '../mentalMath/games'
import { MODE_INFO } from '../mentalMath/modeInfo'
import type { GameMode } from '../mentalMath/questions'
import { Modal } from './Modal'

/** What a mental math mode covers, with tips; closes on ×, Escape, or a click outside. */
export function ModeInfoDialog({ mode, onClose }: { mode: GameMode; onClose: () => void }) {
  const closeButtonRef = useRef<HTMLButtonElement>(null)
  const info = MODE_INFO[mode]

  return (
    <Modal labelledBy="mode-info-title" initialFocusRef={closeButtonRef} onClose={onClose}>
      <div className="modal-header">
        <h2 id="mode-info-title" className="modal-title">
          {modeLabel(mode)}
        </h2>
        <button ref={closeButtonRef} type="button" className="icon-button" aria-label="Close" onClick={onClose}>
          ×
        </button>
      </div>
      <p className="modal-summary">{info.summary}</p>
      <h3 className="card-title">Questions</h3>
      <ul className="modal-list">
        {info.questions.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
      <h3 className="card-title">Tips</h3>
      <ul className="modal-list">
        {info.tips.map((line) => (
          <li key={line}>{line}</li>
        ))}
      </ul>
    </Modal>
  )
}
