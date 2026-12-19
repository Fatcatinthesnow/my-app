/** The LeetCode log: each problem Vito solves, with counts by difficulty and a daily streak. */

import { dayStreaks, daysBetween, shiftDay, type Streaks } from './studyPlan'

export type Difficulty = 'easy' | 'medium' | 'hard'

export type ReviewResult = 'solved' | 'struggled'

export interface Review {
  /** The day of the re-solve, as "YYYY-MM-DD". */
  on: string
  result: ReviewResult
}

export interface SolvedProblem {
  id: string
  /** LeetCode's problem number, or null if it wasn't entered. */
  number: number | null
  title: string
  difficulty: Difficulty
  topic: Topic
  /** The day it was solved, as "YYYY-MM-DD" (today unless changed, so old solves can be added). */
  solvedOn: string
  url: string
  notes: string
  /** Every re-solve from the review queue, oldest first; the schedule is worked out from these. */
  reviews: Review[]
}

export type ProblemInput = Omit<SolvedProblem, 'id' | 'reviews'>

export const DIFFICULTY_LABELS: Record<Difficulty, string> = { easy: 'Easy', medium: 'Medium', hard: 'Hard' }

export const DIFFICULTIES = Object.keys(DIFFICULTY_LABELS) as Difficulty[]

/** A fixed list, so filtering by topic never splits "Arrays" from "arrays". Ordered roughly like NeetCode's roadmap. */
export const TOPICS = [
  'Arrays',
  'Strings',
  'Hash maps',
  'Two pointers',
  'Sliding window',
  'Stacks',
  'Binary search',
  'Linked lists',
  'Trees',
  'Tries',
  'Heaps',
  'Backtracking',
  'Graphs',
  'Dynamic programming',
  'Greedy',
  'Intervals',
  'Math',
  'Bit manipulation',
  'Other',
] as const

export type Topic = (typeof TOPICS)[number]

export const MAX_TITLE_LENGTH = 100
export const MAX_NOTES_LENGTH = 300
/** LeetCode's numbers are past 3,000 and still growing. */
export const MAX_PROBLEM_NUMBER = 9999

export function emptyProblem(today: string): ProblemInput {
  return { number: null, title: '', difficulty: 'easy', topic: 'Arrays', solvedOn: today, url: '', notes: '' }
}

export function problemName(problem: Pick<SolvedProblem, 'number' | 'title'>): string {
  return problem.number === null ? problem.title : `${problem.number}. ${problem.title}`
}

/** Whether two entries are the same LeetCode problem: same number, or same title when either has no number. */
function isSameProblem(a: ProblemInput, b: ProblemInput): boolean {
  if (a.number !== null && b.number !== null) return a.number === b.number
  return a.title.toLowerCase() === b.title.toLowerCase()
}

/**
 * Why the input can't be saved, or null if it can. `others` are the problems already logged
 * (minus the one being edited), so the same problem isn't counted twice.
 */
export function validateProblem(input: ProblemInput, others: SolvedProblem[], today: string): string | null {
  if (!input.title) return 'Enter the problem’s title.'
  if (input.number !== null && (!Number.isInteger(input.number) || input.number < 1 || input.number > MAX_PROBLEM_NUMBER)) {
    return `Enter the number as a whole number from 1 to ${MAX_PROBLEM_NUMBER}, or leave it blank.`
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.solvedOn)) return 'Enter the day you solved it.'
  if (input.solvedOn > today) return 'The solved date can’t be in the future.'
  if (input.url) {
    let parsed: URL
    try {
      parsed = new URL(input.url)
    } catch {
      return 'Enter the link as a full web address, starting with https://.'
    }
    if (parsed.protocol !== 'https:') return 'Use an https:// link.'
  }
  const duplicate = others.find((problem) => isSameProblem(problem, input))
  if (duplicate) return `${problemName(duplicate)} is already logged. Edit that entry instead.`
  return null
}

export interface ProblemFilter {
  difficulty: Difficulty | 'all'
  topic: Topic | 'all'
}

export const ALL_PROBLEMS: ProblemFilter = { difficulty: 'all', topic: 'all' }

/** The problems that match the filter, newest solve first. */
export function filterProblems(problems: SolvedProblem[], filter: ProblemFilter): SolvedProblem[] {
  return problems
    .filter(
      (problem) =>
        (filter.difficulty === 'all' || problem.difficulty === filter.difficulty) &&
        (filter.topic === 'all' || problem.topic === filter.topic),
    )
    .sort((a, b) => b.solvedOn.localeCompare(a.solvedOn))
}

export function countByDifficulty(problems: SolvedProblem[]): Record<Difficulty, number> {
  const counts: Record<Difficulty, number> = { easy: 0, medium: 0, hard: 0 }
  for (const problem of problems) counts[problem.difficulty] += 1
  return counts
}

/** Days until each review: 3 after solving, then 7, then 30; after the third, reviews are done. */
export const REVIEW_INTERVALS = [3, 7, 30]

export interface ReviewStatus {
  /** How many reviews in a row went well since the last struggle (0 to REVIEW_INTERVALS.length). */
  stage: number
  /** The day the next review is due, or null once reviews are done. */
  nextReviewOn: string | null
}

/** Where a problem stands in the review schedule. Struggling starts the schedule over from that day. */
export function reviewStatus(problem: Pick<SolvedProblem, 'solvedOn' | 'reviews'>): ReviewStatus {
  let stage = 0
  let lastDay = problem.solvedOn
  for (const review of problem.reviews) {
    stage = review.result === 'solved' ? stage + 1 : 0
    lastDay = review.on
  }
  const nextReviewOn = stage < REVIEW_INTERVALS.length ? shiftDay(lastDay, REVIEW_INTERVALS[stage]) : null
  return { stage, nextReviewOn }
}

/** The problems due for review by today, most overdue first. */
export function dueForReview(problems: SolvedProblem[], today: string): SolvedProblem[] {
  return problems
    .map((problem) => ({ problem, due: reviewStatus(problem).nextReviewOn }))
    .filter((entry): entry is { problem: SolvedProblem; due: string } => entry.due !== null && entry.due <= today)
    .sort((a, b) => a.due.localeCompare(b.due))
    .map((entry) => entry.problem)
}

/** "Review today", "Review in 5 days", "Review 2 days overdue", or "Reviews done". */
export function reviewLabel(problem: SolvedProblem, today: string): string {
  const { nextReviewOn } = reviewStatus(problem)
  if (nextReviewOn === null) return 'Reviews done'
  const days = daysBetween(today, nextReviewOn)
  if (days === 0) return 'Review today'
  if (days > 0) return `Review in ${days} ${days === 1 ? 'day' : 'days'}`
  return `Review ${-days} ${days === -1 ? 'day' : 'days'} overdue`
}

/** Days in a row with a solve, up to today, or up to yesterday while today has none yet. */
export function solveStreaks(problems: SolvedProblem[], today: string): Streaks {
  return dayStreaks(new Set(problems.map((problem) => problem.solvedOn)), today)
}

export function formatSolvedOn(day: string): string {
  const [year, month, date] = day.split('-').map(Number)
  return new Date(year, month - 1, date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

function isReview(value: unknown): value is Review {
  const review = value as Partial<Review> | null
  return (
    typeof review?.on === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(review.on) &&
    (review.result === 'solved' || review.result === 'struggled')
  )
}

function isSolvedProblem(value: unknown): value is Omit<SolvedProblem, 'reviews'> {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<SolvedProblem>
  return (
    typeof entry.id === 'string' &&
    (entry.number === null || typeof entry.number === 'number') &&
    typeof entry.title === 'string' &&
    Object.hasOwn(DIFFICULTY_LABELS, entry.difficulty ?? '') &&
    TOPICS.includes(entry.topic as Topic) &&
    typeof entry.solvedOn === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(entry.solvedOn) &&
    typeof entry.url === 'string' &&
    typeof entry.notes === 'string'
  )
}

/** The saved log, skipping any entry that isn't a whole problem. Entries from before the review queue start with no reviews. */
export function readProblems(stored: unknown): SolvedProblem[] {
  if (!Array.isArray(stored)) return []
  return stored.filter(isSolvedProblem).map((problem) => {
    const reviews = (problem as Partial<SolvedProblem>).reviews
    return { ...problem, reviews: Array.isArray(reviews) ? reviews.filter(isReview) : [] }
  })
}
