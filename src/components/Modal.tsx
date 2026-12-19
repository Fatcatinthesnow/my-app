import { useEffect, type ReactNode, type RefObject } from 'react'

interface ModalProps {
  /** The id of the heading that names the dialog. */
  labelledBy: string
  className?: string
  /** "alertdialog" for warnings that need an answer before going on. */
  role?: 'dialog' | 'alertdialog'
  /** Focused when the dialog opens. */
  initialFocusRef: RefObject<HTMLElement | null>
  onClose: () => void
  children: ReactNode
}

/** A dialog over a dimmed page; closes on Escape or a click outside it. */
export function Modal({ labelledBy, className = '', role = 'dialog', initialFocusRef, onClose, children }: ModalProps) {
  useEffect(() => {
    initialFocusRef.current?.focus()
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [initialFocusRef, onClose])

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className={`modal card ${className}`}
        role={role}
        aria-modal="true"
        aria-labelledby={labelledBy}
        onClick={(event) => event.stopPropagation()}
      >
        {children}
      </div>
    </div>
  )
}
