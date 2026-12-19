import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { backupFileName, createBackup, parseBackup, restoreBackup, type Backup } from './backup'

const SESSIONS_KEY = 'studyTracker.sessions'
const SESSIONS = JSON.stringify([{ id: 's1', classId: 'c1', startedAt: 1000, endedAt: 90000 }])

function parsedOrThrow(text: string): Backup {
  const parsed = parseBackup(text)
  if (!parsed.ok) throw new Error(parsed.error)
  return parsed.backup
}

describe('backups', () => {
  beforeEach(() => {
    localStorage.clear()
    sessionStorage.clear()
  })
  afterEach(() => vi.restoreAllMocks())

  it('brings back every saved value after the browser’s data is cleared', () => {
    localStorage.setItem(SESSIONS_KEY, SESSIONS)
    localStorage.setItem('studyTracker.theme', 'dark')
    localStorage.setItem('studyTracker.aFeatureAddedLater', '{"kept":true}')
    const fileText = JSON.stringify(createBackup())

    localStorage.clear()
    expect(restoreBackup(parsedOrThrow(fileText))).toBe(true)

    expect(localStorage.getItem(SESSIONS_KEY)).toBe(SESSIONS)
    expect(localStorage.getItem('studyTracker.theme')).toBe('dark')
    expect(localStorage.getItem('studyTracker.aFeatureAddedLater')).toBe('{"kept":true}')
  })

  it('leaves out other sites’ data and a running timer', () => {
    localStorage.setItem(SESSIONS_KEY, SESSIONS)
    localStorage.setItem('someOtherApp.secret', 'x')
    localStorage.setItem('studyTracker.runningTimer', '{"classId":"c1","startedAt":1}')
    expect(Object.keys(createBackup().data)).toEqual([SESSIONS_KEY])
  })

  it('removes what the backup doesn’t have, so a restore matches it exactly', () => {
    localStorage.setItem(SESSIONS_KEY, SESSIONS)
    const backup = createBackup()
    localStorage.setItem('studyTracker.exams', '[]')
    localStorage.setItem('studyTracker.runningTimer', '{"classId":"c1","startedAt":1}')
    localStorage.setItem('someOtherApp.secret', 'x')

    restoreBackup(backup)

    expect(localStorage.getItem('studyTracker.exams')).toBeNull()
    expect(localStorage.getItem('studyTracker.runningTimer')).toBeNull()
    expect(localStorage.getItem('someOtherApp.secret')).toBe('x')
  })

  it('puts the old data back if the browser refuses the restore', () => {
    localStorage.setItem(SESSIONS_KEY, SESSIONS)
    localStorage.setItem('studyTracker.exams', '[]')
    const backup: Backup = { ...createBackup(), data: { [SESSIONS_KEY]: '[]', 'studyTracker.big': '"too big"' } }
    const realSetItem = Storage.prototype.setItem
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(function (this: Storage, key: string, value: string) {
      if (key === 'studyTracker.big') throw new DOMException('full', 'QuotaExceededError')
      realSetItem.call(this, key, value)
    })

    expect(restoreBackup(backup)).toBe(false)

    expect(localStorage.getItem(SESSIONS_KEY)).toBe(SESSIONS)
    expect(localStorage.getItem('studyTracker.exams')).toBe('[]')
    expect(localStorage.getItem('studyTracker.big')).toBeNull()
  })

  it('names the file with the local date', () => {
    expect(backupFileName(new Date(2026, 10, 5, 23, 30))).toBe('solaris-backup-2026-11-05.json')
  })
})

describe('checking a backup file', () => {
  const valid = { app: 'solaris', version: 1, exportedAt: '2026-11-05T12:00:00.000Z', data: { [SESSIONS_KEY]: '[]' } }

  it('accepts a good file, including the theme saved as plain text', () => {
    const data = { ...valid.data, 'studyTracker.theme': 'dark' }
    expect(parseBackup(JSON.stringify({ ...valid, data })).ok).toBe(true)
  })

  it.each([
    ['text that isn’t JSON', 'hello'],
    ['a cut-off file', JSON.stringify(valid).slice(0, 40)],
    ['some other JSON file', '{"name":"package","version":1}'],
    ['JSON that isn’t an object', '[1,2,3]'],
    ['null', 'null'],
  ])('calls %s not a backup', (_name, text) => {
    expect(parseBackup(text)).toEqual({ ok: false, error: expect.stringContaining('isn’t a Solaris backup') })
  })

  it('rejects a backup from another version', () => {
    expect(parseBackup(JSON.stringify({ ...valid, version: 2 }))).toEqual({
      ok: false,
      error: expect.stringContaining('different version'),
    })
  })

  it.each([
    ['no data', { ...valid, data: undefined }],
    ['empty data, which would erase everything', { ...valid, data: {} }],
    ['a bad date', { ...valid, exportedAt: 'soon' }],
    ['a key from another app', { ...valid, data: { 'someOtherApp.secret': '1' } }],
    ['a value that isn’t text', { ...valid, data: { [SESSIONS_KEY]: 5 } }],
    ['a saved value that isn’t JSON', { ...valid, data: { [SESSIONS_KEY]: '[{"id":' } }],
  ])('calls a file with %s damaged', (_name, file) => {
    expect(parseBackup(JSON.stringify(file))).toEqual({ ok: false, error: expect.stringContaining('damaged') })
  })
})
