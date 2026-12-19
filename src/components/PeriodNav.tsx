import { periodLabel, type PeriodKind } from '../periods'

interface PeriodNavProps {
  kind: PeriodKind
  /** 0 is the current period, -1 the one before, and so on. */
  offset: number
  /** When "now" is, fixed when the screen opens. */
  now: number
  onOffsetChange: (offset: number) => void
  /** Lets → go past the current period, for planning ahead. */
  allowFuture?: boolean
}

/** ← → arrows around a period's name ("This week", "Oct 5 – Oct 11"); unless allowed, you can't go past the current one. */
export function PeriodNav({ kind, offset, now, onOffsetChange, allowFuture = false }: PeriodNavProps) {
  const label = periodLabel(kind, offset, now)
  return (
    <div className="period-nav">
      <button type="button" className="icon-button" aria-label={`Previous ${kind}`} onClick={() => onOffsetChange(offset - 1)}>
        ←
      </button>
      <div className="period-label">
        <span className="period-title">{label.title}</span>
        {label.title !== label.dates && <span className="period-dates">{label.dates}</span>}
      </div>
      <button
        type="button"
        className="icon-button"
        aria-label={`Next ${kind}`}
        disabled={!allowFuture && offset >= 0}
        onClick={() => onOffsetChange(offset + 1)}
      >
        →
      </button>
    </div>
  )
}
