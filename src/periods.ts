export type PeriodKind = 'day' | 'week' | 'month'

/** A span of time from `start` (inclusive) to `end` (exclusive), in milliseconds. */
export interface DateRange {
  start: number
  end: number
}

/**
 * The day, week (Monday to Sunday), or month containing `now`, shifted by `offset`
 * periods: 0 is the current one, -1 the one before, and so on.
 */
export function periodRange(kind: PeriodKind, offset: number, now = Date.now()): DateRange {
  const today = new Date(now)
  const year = today.getFullYear()
  const month = today.getMonth()
  const date = today.getDate()

  if (kind === 'month') {
    return {
      start: new Date(year, month + offset, 1).getTime(),
      end: new Date(year, month + offset + 1, 1).getTime(),
    }
  }
  if (kind === 'week') {
    const daysSinceMonday = (today.getDay() + 6) % 7
    const monday = date - daysSinceMonday + offset * 7
    return {
      start: new Date(year, month, monday).getTime(),
      end: new Date(year, month, monday + 7).getTime(),
    }
  }
  return {
    start: new Date(year, month, date + offset).getTime(),
    end: new Date(year, month, date + offset + 1).getTime(),
  }
}

const RELATIVE_NAMES: Record<PeriodKind, [string, string]> = {
  day: ['Today', 'Yesterday'],
  week: ['This week', 'Last week'],
  month: ['This month', 'Last month'],
}

const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
const longDay = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' })
const monthYear = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' })

/** A title like "This week" plus the exact dates it covers, like "Oct 5 – Oct 11". */
export function periodLabel(kind: PeriodKind, offset: number, now = Date.now()) {
  const { start, end } = periodRange(kind, offset, now)
  const dates =
    kind === 'day'
      ? longDay.format(start)
      : kind === 'week'
        ? `${shortDate.format(start)} – ${shortDate.format(end - 1)}`
        : monthYear.format(start)
  const relative =
    offset === 0
      ? RELATIVE_NAMES[kind][0]
      : offset === -1
        ? RELATIVE_NAMES[kind][1]
        : kind === 'day' && offset === 1
          ? 'Tomorrow'
          : null
  return { title: relative ?? dates, dates }
}
