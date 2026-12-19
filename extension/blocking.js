// Decides whether YouTube is blocked, from the plan status Solaris saves (see src/studyPlan.ts).

/** Every page on youtube.com and its subdomains (www, m, music). */
export const BLOCKED_URL_PATTERN = '^https?://([a-z0-9-]+\\.)*youtube\\.com(/.*)?$'

/** The Solaris sites the extension listens to. */
export const SOLARIS_ORIGINS = ['http://localhost:5173', 'https://solaris-quant.netlify.app']

/** The local date, e.g. "2026-10-14", matching Solaris's own day keys. */
export function dayKey(time) {
  const date = new Date(time)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function isDeadline(value) {
  return typeof value?.at === 'number' && typeof value.label === 'string'
}

/** A plan status from Solaris, or null if the value isn't one. Statuses from before schedule blocks have no deadlines. */
export function readStatus(value) {
  if (
    typeof value?.day !== 'string' ||
    typeof value.hasPlan !== 'boolean' ||
    typeof value.hasDailyPlan !== 'boolean' ||
    typeof value.done !== 'boolean' ||
    !Array.isArray(value.remaining) ||
    !value.remaining.every((item) => typeof item === 'string')
  ) {
    return null
  }
  return {
    day: value.day,
    hasPlan: value.hasPlan,
    hasDailyPlan: value.hasDailyPlan,
    done: value.done,
    remaining: value.remaining.slice(0, 20),
    deadlines: Array.isArray(value.deadlines) ? value.deadlines.filter(isDeadline).slice(0, 50) : [],
  }
}

/**
 * Whether to block, and what's left to do. Nothing is blocked before Solaris has reported a
 * plan. After midnight, a daily plan blocks again until Solaris is opened and counts the new day.
 * A schedule block that ends unticked blocks from its end time on, even if Solaris isn't open.
 */
export function blockState(status, now) {
  if (!status) return { blocked: false, remaining: [] }
  if (status.day !== dayKey(now)) {
    return status.hasDailyPlan
      ? { blocked: true, remaining: ['Open Solaris to start today’s plan'] }
      : { blocked: false, remaining: [] }
  }
  const missedSinceReport = status.deadlines.filter((deadline) => deadline.at <= now).map((deadline) => deadline.label)
  const remaining = [...(status.done ? [] : status.remaining), ...missedSinceReport]
  return status.hasPlan && remaining.length > 0 ? { blocked: true, remaining } : { blocked: false, remaining: [] }
}
