/** Small inline icons, drawn in the current text color. */

export function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" fill="currentColor" />
    </svg>
  )
}

export function PauseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="6" y="5" width="4" height="14" rx="1" fill="currentColor" />
      <rect x="14" y="5" width="4" height="14" rx="1" fill="currentColor" />
    </svg>
  )
}

export function PreviousIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="5" y="5" width="2.5" height="14" rx="1" fill="currentColor" />
      <path d="M19 6.2v11.6a1 1 0 0 1-1.53.85L9.6 13.7a2 2 0 0 1 0-3.4l7.87-4.95A1 1 0 0 1 19 6.2Z" fill="currentColor" />
    </svg>
  )
}

export function NextIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="16.5" y="5" width="2.5" height="14" rx="1" fill="currentColor" />
      <path d="M5 6.2v11.6a1 1 0 0 0 1.53.85l7.87-4.95a2 2 0 0 0 0-3.4L6.53 5.35A1 1 0 0 0 5 6.2Z" fill="currentColor" />
    </svg>
  )
}

export function MusicNoteIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M9 18.5a2.5 2.5 0 1 1-2.5-2.5H9V6.2a1 1 0 0 1 .76-.97l8-2A1 1 0 0 1 19 4.2V16a2.5 2.5 0 1 1-2.5-2.5H19"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function ChevronDownIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path d="m6 9 6 6 6-6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function RepeatIcon({ one = false }: { one?: boolean }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        d="M17 2.5 20 5.5l-3 3M4 11V9.5a4 4 0 0 1 4-4h12M7 21.5 4 18.5l3-3M20 13v1.5a4 4 0 0 1-4 4H4"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {one && (
        <text x="12" y="15" textAnchor="middle" fontSize="8" fontWeight="700" fill="currentColor">
          1
        </text>
      )}
    </svg>
  )
}

/** A puzzle's progress: an empty ring, a half-filled ring, or a check. */
export function PuzzleStatusIcon({ status }: { status: 'not-tried' | 'attempted' | 'understood' }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      {status === 'understood' ? (
        <>
          <circle cx="12" cy="12" r="9" fill="currentColor" />
          <path d="m8 12.5 2.5 2.5L16 9.5" fill="none" stroke="var(--surface)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
          {status === 'attempted' && <path d="M12 7a5 5 0 0 1 0 10Z" fill="currentColor" />}
        </>
      )}
    </svg>
  )
}

export function InfoIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.8" />
      <path d="M12 11v5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      <circle cx="12" cy="7.75" r="1.25" fill="currentColor" />
    </svg>
  )
}

/** A stack of disks: where saved data lives. */
export function DataIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.8">
      <ellipse cx="12" cy="5.5" rx="8" ry="3" />
      <path d="M4 5.5v13c0 1.66 3.58 3 8 3s8-1.34 8-3v-13" />
      <path d="M4 12c0 1.66 3.58 3 8 3s8-1.34 8-3" />
    </svg>
  )
}

