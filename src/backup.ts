import { RUNNING_TIMER_KEY, STORAGE_KEY_PREFIX } from './storage'
import { dayKey } from './studyPlan'
import { THEME_KEY } from './theme'

const BACKUP_APP = 'solaris'
const BACKUP_VERSION = 1
/** Remembers a restore across the page reload, so the reloaded page can confirm it. */
const RESTORED_NOTICE_KEY = 'solaris.backupRestoredAt'

/** A copy of every saved value, exactly as stored, so features added later are backed up too. */
export interface Backup {
  app: typeof BACKUP_APP
  version: typeof BACKUP_VERSION
  exportedAt: string
  data: Record<string, string>
}

export type ParsedBackup = { ok: true; backup: Backup } | { ok: false; error: string }

function savedKeys(): string[] {
  return Object.keys(localStorage).filter((key) => key.startsWith(STORAGE_KEY_PREFIX))
}

/**
 * Copies everything saved except a running timer: restored days later, it would
 * count all the time since it started as one enormous study session.
 */
export function createBackup(now = new Date()): Backup {
  const data: Record<string, string> = {}
  for (const key of savedKeys()) {
    const value = localStorage.getItem(key)
    if (key !== RUNNING_TIMER_KEY && value !== null) data[key] = value
  }
  return { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: now.toISOString(), data }
}

export function backupFileName(now = new Date()): string {
  return `solaris-backup-${dayKey(now.getTime())}.json`
}

function isValidJson(text: string): boolean {
  try {
    JSON.parse(text)
    return true
  } catch {
    return false
  }
}

/** The theme is the one value saved as plain text instead of JSON. */
function isValidSavedEntry(key: string, value: unknown): boolean {
  if (!key.startsWith(STORAGE_KEY_PREFIX) || typeof value !== 'string') return false
  return key === THEME_KEY || isValidJson(value)
}

/** Checks a backup file's text without touching anything saved. */
export function parseBackup(text: string): ParsedBackup {
  const notABackup: ParsedBackup = { ok: false, error: 'That file isn’t a Solaris backup. Nothing was changed.' }
  let parsed: Partial<Backup> | null
  try {
    parsed = JSON.parse(text)
  } catch {
    return notABackup
  }
  if (typeof parsed !== 'object' || parsed === null || parsed.app !== BACKUP_APP) return notABackup
  if (parsed.version !== BACKUP_VERSION) {
    return { ok: false, error: 'That backup came from a different version of Solaris. Nothing was changed.' }
  }
  const { exportedAt, data } = parsed
  const entries = typeof data === 'object' && data !== null ? Object.entries(data) : []
  const damaged =
    typeof exportedAt !== 'string' ||
    Number.isNaN(Date.parse(exportedAt)) ||
    entries.length === 0 ||
    !entries.every(([key, value]) => isValidSavedEntry(key, value))
  if (damaged) return { ok: false, error: 'That backup is damaged, so it can’t be restored. Nothing was changed.' }
  return { ok: true, backup: { app: BACKUP_APP, version: BACKUP_VERSION, exportedAt: exportedAt as string, data: data as Record<string, string> } }
}

function replaceSaved(data: Record<string, string>) {
  for (const key of savedKeys()) localStorage.removeItem(key)
  for (const [key, value] of Object.entries(data)) localStorage.setItem(key, value)
}

/**
 * Replaces everything saved with the backup. If the browser refuses (for example,
 * storage is full), puts the old data back and returns false.
 */
export function restoreBackup(backup: Backup): boolean {
  const previous: Record<string, string> = {}
  try {
    for (const key of savedKeys()) previous[key] = localStorage.getItem(key) ?? ''
    replaceSaved(backup.data)
    sessionStorage.setItem(RESTORED_NOTICE_KEY, backup.exportedAt)
    return true
  } catch {
    try {
      replaceSaved(previous)
    } catch {
      // Storage is unavailable altogether, so there is nothing more to try.
    }
    return false
  }
}

/** When the backup just restored was made, if the page reloaded because of a restore. */
export function loadRestoredNotice(): string | null {
  try {
    return sessionStorage.getItem(RESTORED_NOTICE_KEY)
  } catch {
    return null
  }
}

export function clearRestoredNotice() {
  try {
    sessionStorage.removeItem(RESTORED_NOTICE_KEY)
  } catch {
    // Without session storage the notice was never shown.
  }
}
