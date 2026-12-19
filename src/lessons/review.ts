import { isCorrect, type TestQuestion, type TestResponse } from './tests'

const DAY_MS = 24 * 60 * 60 * 1000
/** How long a missed question waits before coming back. */
const MISSED_WAIT_MS = 3 * DAY_MS
/** How long a question answered right waits before its second and last check. */
const RIGHT_WAIT_MS = 7 * DAY_MS
/** Right answers in a row, in review, that clear a question from the pile. */
const RIGHT_TO_CLEAR = 2

/** A missed question waiting to be asked again. The question is saved whole, so it comes back exactly as it was. */
export interface ReviewItem {
  question: TestQuestion
  dueAt: number
  /** Right answers in review so far. */
  timesRight: number
}

/** Adds every question answered wrong to the pile; one already there starts over instead of being repeated. */
export function addMisses(items: ReviewItem[], questions: TestQuestion[], responses: TestResponse[], now: number): ReviewItem[] {
  const misses = questions.filter((question, index) => !isCorrect(question, responses[index]))
  const missedPrompts = new Set(misses.map((question) => question.prompt))
  return [
    ...items.filter((item) => !missedPrompts.has(item.question.prompt)),
    ...misses.map((question) => ({ question, dueAt: now + MISSED_WAIT_MS, timesRight: 0 })),
  ]
}

export function dueForReview(items: ReviewItem[], now: number): ReviewItem[] {
  return items.filter((item) => item.dueAt <= now)
}

/** Updates the pile from a finished review: a wrong answer starts over, a right one waits longer or clears. */
export function applyReview(items: ReviewItem[], questions: TestQuestion[], responses: TestResponse[], now: number): ReviewItem[] {
  return items.flatMap((item) => {
    const index = questions.findIndex((question) => question.prompt === item.question.prompt)
    if (index === -1) return [item]
    if (!isCorrect(questions[index], responses[index])) return [{ ...item, dueAt: now + MISSED_WAIT_MS, timesRight: 0 }]
    const timesRight = item.timesRight + 1
    return timesRight >= RIGHT_TO_CLEAR ? [] : [{ ...item, dueAt: now + RIGHT_WAIT_MS, timesRight }]
  })
}

export function nextDueAt(items: ReviewItem[]): number | null {
  return items.length === 0 ? null : Math.min(...items.map((item) => item.dueAt))
}
