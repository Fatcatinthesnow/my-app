import { useCallback, useEffect, useRef, useState, type ChangeEvent } from 'react'
import {
  backupFileName,
  clearRestoredNotice,
  createBackup,
  loadRestoredNotice,
  parseBackup,
  restoreBackup,
  type Backup,
} from '../backup'
import { DataIcon } from './icons'
import { Modal } from './Modal'

/** Far above what a browser can save, so a huge wrong file is turned away without reading it. */
const MAX_BACKUP_BYTES = 50 * 1024 * 1024

const backupDateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' })

function formatBackupDate(isoDate: string): string {
  return backupDateFormat.format(new Date(isoDate))
}

function downloadBackup(fileName: string) {
  const file = new Blob([JSON.stringify(createBackup(), null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = fileName
  link.click()
  URL.revokeObjectURL(url)
}

interface DataMenuProps {
  onImport: (backup: Backup) => void
  onClose: () => void
  error: string | null
  onError: (error: string | null) => void
}

function DataMenu({ onImport, onClose, error, onError }: DataMenuProps) {
  const exportButtonRef = useRef<HTMLButtonElement>(null)
  const fileInputRef = useRef<HTMLInputElement>(null)
  const [savedFileName, setSavedFileName] = useState<string | null>(null)

  function handleExport() {
    onError(null)
    try {
      const fileName = backupFileName()
      downloadBackup(fileName)
      setSavedFileName(fileName)
    } catch {
      setSavedFileName(null)
      onError('Your browser wouldn’t create the backup. Nothing was changed.')
    }
  }

  async function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    // Cleared so that choosing the same file again still counts as a change.
    event.target.value = ''
    if (!file) return
    setSavedFileName(null)
    if (file.size > MAX_BACKUP_BYTES) {
      onError('That file isn’t a Solaris backup. Nothing was changed.')
      return
    }
    try {
      const parsed = parseBackup(await file.text())
      if (parsed.ok) {
        onError(null)
        onImport(parsed.backup)
      } else {
        onError(parsed.error)
      }
    } catch {
      onError('That file couldn’t be read. Nothing was changed.')
    }
  }

  return (
    <Modal labelledBy="data-backup-title" initialFocusRef={exportButtonRef} onClose={onClose}>
      <h2 id="data-backup-title" className="modal-title data-backup-title">
        Your data
      </h2>
      <p className="modal-summary">
        Everything in Solaris is saved only in this browser. Clearing site data erases it, and it doesn’t follow you to
        other devices. Export a backup now and then to keep it safe. A timer that’s still running isn’t included.
      </p>
      <div className="data-backup-actions">
        <button ref={exportButtonRef} type="button" className="button button-primary" onClick={handleExport}>
          Export backup
        </button>
        <button type="button" className="button button-secondary" onClick={() => fileInputRef.current?.click()}>
          Import backup
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept=".json,application/json"
          aria-label="Backup file to import"
          hidden
          onChange={handleFileChosen}
        />
      </div>
      {savedFileName && (
        <p className="data-backup-saved" role="status">
          Saved {savedFileName} to your downloads.
        </p>
      )}
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="proficiency-actions">
        <button type="button" className="button button-secondary" onClick={onClose}>
          Close
        </button>
      </div>
    </Modal>
  )
}

interface ConfirmImportProps {
  backup: Backup
  onConfirm: () => void
  onCancel: () => void
}

function ConfirmImport({ backup, onConfirm, onCancel }: ConfirmImportProps) {
  // Cancel has focus first, so pressing Enter by habit doesn't replace everything.
  const cancelButtonRef = useRef<HTMLButtonElement>(null)

  return (
    <Modal labelledBy="data-import-title" role="alertdialog" initialFocusRef={cancelButtonRef} onClose={onCancel}>
      <h2 id="data-import-title" className="modal-title data-backup-title">
        Replace everything in this browser?
      </h2>
      <p className="modal-summary">
        All of your Solaris data here will be replaced with the backup from{' '}
        <strong>{formatBackupDate(backup.exportedAt)}</strong>.
      </p>
      <ul className="modal-list">
        <li>Anything newer than the backup will be lost, and a running timer will stop without saving.</li>
        <li>Close any other Solaris tabs first, or they could save over the restored data.</li>
      </ul>
      <div className="proficiency-actions">
        <button ref={cancelButtonRef} type="button" className="button button-secondary" onClick={onCancel}>
          Cancel
        </button>
        <button type="button" className="button button-danger" onClick={onConfirm}>
          Replace my data
        </button>
      </div>
    </Modal>
  )
}

function RestoredNotice({ exportedAt, onClose }: { exportedAt: string; onClose: () => void }) {
  const okButtonRef = useRef<HTMLButtonElement>(null)

  return (
    <Modal labelledBy="data-restored-title" initialFocusRef={okButtonRef} onClose={onClose}>
      <h2 id="data-restored-title" className="modal-title data-backup-title">
        Backup restored
      </h2>
      <p className="modal-summary">Your data is back as it was on {formatBackupDate(exportedAt)}.</p>
      <div className="proficiency-actions">
        <button ref={okButtonRef} type="button" className="button button-primary" onClick={onClose}>
          OK
        </button>
      </div>
    </Modal>
  )
}

interface DataBackupProps {
  /** Called after a restore; the app reloads, because its screens still hold the old data. */
  onRestored: () => void
}

/** The header button that exports all saved data to a file and restores it from one. */
export function DataBackup({ onRestored }: DataBackupProps) {
  const [menuOpen, setMenuOpen] = useState(false)
  const [pendingBackup, setPendingBackup] = useState<Backup | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [restoredAt, setRestoredAt] = useState(loadRestoredNotice)

  // Cleared here rather than while loading, so the notice shows once and not again after a refresh.
  useEffect(clearRestoredNotice, [])

  const closeMenu = useCallback(() => {
    setMenuOpen(false)
    setError(null)
  }, [])
  const cancelImport = useCallback(() => setPendingBackup(null), [])
  const closeNotice = useCallback(() => setRestoredAt(null), [])

  function confirmImport() {
    if (!pendingBackup) return
    if (restoreBackup(pendingBackup)) {
      onRestored()
    } else {
      setPendingBackup(null)
      setError('Your browser wouldn’t save the backup, so your data was left as it was.')
    }
  }

  return (
    <>
      <button
        type="button"
        className="icon-button header-icon-button"
        aria-label="Your data"
        title="Your data: export or import a backup"
        onClick={() => setMenuOpen(true)}
      >
        <DataIcon />
      </button>
      {menuOpen && !pendingBackup && (
        <DataMenu onImport={setPendingBackup} onClose={closeMenu} error={error} onError={setError} />
      )}
      {pendingBackup && <ConfirmImport backup={pendingBackup} onConfirm={confirmImport} onCancel={cancelImport} />}
      {restoredAt && <RestoredNotice exportedAt={restoredAt} onClose={closeNotice} />}
    </>
  )
}
