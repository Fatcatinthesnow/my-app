import { cleanup, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { DataBackup } from './components/DataBackup'

const SESSIONS_KEY = 'studyTracker.sessions'
const BACKUP_SESSIONS = '[{"id":"s1","classId":"c1","startedAt":1000,"endedAt":90000}]'
const GOOD_BACKUP = JSON.stringify({
  app: 'solaris',
  version: 1,
  exportedAt: '2026-11-05T12:00:00.000Z',
  data: { [SESSIONS_KEY]: BACKUP_SESSIONS },
})

function openMenu() {
  fireEvent.click(screen.getByRole('button', { name: 'Your data' }))
}

function chooseFile(text: string) {
  const file = new File([text], 'backup.json', { type: 'application/json' })
  fireEvent.change(screen.getByLabelText('Backup file to import'), { target: { files: [file] } })
}

describe('Your data', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
    localStorage.setItem(SESSIONS_KEY, '[]')
  })
  afterEach(() => vi.restoreAllMocks())

  it('is reachable from the app’s header', () => {
    localStorage.setItem('studyTracker.tourSeen', 'true')
    render(<App />)
    openMenu()
    expect(screen.getByRole('dialog', { name: 'Your data' })).toBeInTheDocument()
  })

  it('exports a dated file and says so', async () => {
    const createObjectURL = vi.fn((_file: Blob) => 'blob:backup')
    // The test browser has no file downloads, so these two are stand-ins.
    URL.createObjectURL = createObjectURL
    URL.revokeObjectURL = vi.fn()
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {})
    localStorage.setItem(SESSIONS_KEY, BACKUP_SESSIONS)
    render(<DataBackup onRestored={vi.fn()} />)

    openMenu()
    fireEvent.click(screen.getByRole('button', { name: 'Export backup' }))

    expect(click).toHaveBeenCalledOnce()
    expect(screen.getByRole('status')).toHaveTextContent(/Saved solaris-backup-\d{4}-\d{2}-\d{2}\.json/)
    const saved = JSON.parse(await createObjectURL.mock.calls[0][0].text())
    expect(saved.data[SESSIONS_KEY]).toBe(BACKUP_SESSIONS)
  })

  it('shows an error and changes nothing for a wrong file', async () => {
    const onRestored = vi.fn()
    render(<DataBackup onRestored={onRestored} />)

    openMenu()
    chooseFile('{"name":"not a backup"}')

    expect(await screen.findByRole('alert')).toHaveTextContent('isn’t a Solaris backup')
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(localStorage.getItem(SESSIONS_KEY)).toBe('[]')
    expect(onRestored).not.toHaveBeenCalled()
  })

  it('changes nothing until the warning is confirmed, and Cancel has focus first', async () => {
    const onRestored = vi.fn()
    render(<DataBackup onRestored={onRestored} />)

    openMenu()
    chooseFile(GOOD_BACKUP)

    await screen.findByRole('alertdialog', { name: 'Replace everything in this browser?' })
    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
    expect(localStorage.getItem(SESSIONS_KEY)).toBe('[]')

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))
    expect(localStorage.getItem(SESSIONS_KEY)).toBe('[]')
    expect(onRestored).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Your data' })).toBeInTheDocument()
  })

  it('restores after confirming, then confirms once after the reload', async () => {
    const onRestored = vi.fn()
    render(<DataBackup onRestored={onRestored} />)

    openMenu()
    chooseFile(GOOD_BACKUP)
    fireEvent.click(await screen.findByRole('button', { name: 'Replace my data' }))

    expect(localStorage.getItem(SESSIONS_KEY)).toBe(BACKUP_SESSIONS)
    expect(onRestored).toHaveBeenCalledOnce()

    cleanup()
    render(<DataBackup onRestored={onRestored} />)
    expect(screen.getByRole('dialog', { name: 'Backup restored' })).toBeInTheDocument()

    cleanup()
    render(<DataBackup onRestored={onRestored} />)
    expect(screen.queryByRole('dialog', { name: 'Backup restored' })).not.toBeInTheDocument()
  })

  it('explains when the browser refuses the restore, and keeps the old data', async () => {
    const onRestored = vi.fn()
    render(<DataBackup onRestored={onRestored} />)
    openMenu()
    chooseFile(GOOD_BACKUP)
    const confirm = await screen.findByRole('button', { name: 'Replace my data' })

    const realSetItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (value === BACKUP_SESSIONS) throw new DOMException('full', 'QuotaExceededError')
      realSetItem.call(this, key, value)
    })
    fireEvent.click(confirm)

    expect(screen.getByRole('alert')).toHaveTextContent('left as it was')
    expect(localStorage.getItem(SESSIONS_KEY)).toBe('[]')
    expect(onRestored).not.toHaveBeenCalled()
  })
})
