import { bestScore, type MentalMathGame } from '../mentalMath/games'
import {
  bookLink,
  findBook,
  isLevelComplete,
  isMastered,
  type BookId,
  type Mastery,
  type TestAttempt,
} from '../lessons/books'
import { SCREEN_LINKS } from '../useScreen'
import { PUZZLE_INDEX } from './puzzleIndex'
import type { PuzzleProgress } from './puzzles'

/**
 * One goal on the roadmap. Most are measured from what the app already saves (mental math
 * bests, brainteaser checklist, lesson levels); `check` goals are ticked by hand.
 */
export type Goal =
  | { kind: 'zetamac'; target: number }
  | { kind: 'puzzles'; target: number; hardOnly?: boolean }
  | { kind: 'level'; bookId: BookId; level: number }
  | { kind: 'check'; id: string; label: string; shortLabel: string }

export interface Stage {
  id: string
  title: string
  summary: string
  goals: Goal[]
}

/** Hand-ticked goals, by goal id. */
export type RoadmapChecks = Record<string, true>

export interface RoadmapProgressData {
  games: MentalMathGame[]
  puzzles: PuzzleProgress
  mastery: Mastery
  attempts: TestAttempt[]
  checks: RoadmapChecks
}

export interface GoalProgress {
  label: string
  /** A few words for the roadmap's map, e.g. "Math L1". */
  shortLabel: string
  /** A symbol drawn in the goal's dot on the map. */
  glyph: string
  current: number
  target: number
  done: boolean
  /** Where to work on the goal; hand-ticked goals have none. */
  link: { href: string; label: string } | null
}

/** The path to quant trading interviews, in order. Each stage is done when all its goals are. */
export const STAGES: Stage[] = [
  {
    id: 'foundations',
    title: 'Foundations',
    summary: 'Quick arithmetic, the classic puzzles, and the math everything else builds on.',
    goals: [
      { kind: 'zetamac', target: 30 },
      { kind: 'puzzles', target: 15 },
      { kind: 'level', bookId: 'math', level: 1 },
      { kind: 'level', bookId: 'probability', level: 1 },
    ],
  },
  {
    id: 'core',
    title: 'Core skills',
    summary: 'The probability, markets, and coding that trading interviews lean on most.',
    goals: [
      { kind: 'zetamac', target: 45 },
      { kind: 'puzzles', target: 40 },
      { kind: 'puzzles', target: 5, hardOnly: true },
      { kind: 'level', bookId: 'probability', level: 2 },
      { kind: 'level', bookId: 'markets', level: 1 },
      { kind: 'level', bookId: 'cs', level: 1 },
    ],
  },
  {
    id: 'interview-ready',
    title: 'Interview-ready',
    summary: 'Fast, accurate, and able to think out loud under pressure.',
    goals: [
      { kind: 'zetamac', target: 60 },
      { kind: 'puzzles', target: 70 },
      { kind: 'puzzles', target: 15, hardOnly: true },
      { kind: 'level', bookId: 'probability', level: 3 },
      { kind: 'level', bookId: 'markets', level: 2 },
      {
        kind: 'check',
        id: 'green-book',
        label: 'Work through the Green Book (A Practical Guide to Quantitative Finance Interviews)',
        shortLabel: 'Green Book',
      },
      {
        kind: 'check',
        id: 'mock-interview',
        label: 'Do a mock interview out loud with a friend',
        shortLabel: 'Mock interview',
      },
    ],
  },
  {
    id: 'applying',
    title: 'Applying',
    summary: 'Turn the prep into offers.',
    goals: [
      { kind: 'check', id: 'resume', label: 'Finish a one-page resume', shortLabel: 'Resume' },
      {
        kind: 'check',
        id: 'firm-list',
        label: 'List target firms and when their applications open',
        shortLabel: 'Firm list',
      },
      { kind: 'check', id: 'applications', label: 'Submit applications', shortLabel: 'Applications' },
      { kind: 'check', id: 'online-assessment', label: 'Pass an online assessment', shortLabel: 'Online assessment' },
      { kind: 'check', id: 'final-round', label: 'Reach a final round', shortLabel: 'Final round' },
    ],
  },
]

const BOOK_SHORT_NAMES: Record<BookId, { name: string; glyph: string }> = {
  math: { name: 'Math', glyph: 'Σ' },
  probability: { name: 'Prob & Stats', glyph: 'μ' },
  cs: { name: 'CS', glyph: 'λ' },
  markets: { name: 'Markets', glyph: '$' },
}

function understoodCount(puzzles: PuzzleProgress, hardOnly: boolean): number {
  return PUZZLE_INDEX.filter((puzzle) => {
    const hard = puzzle.difficulty === 'hard' || puzzle.difficulty === 'deadly'
    return puzzles[puzzle.id] === 'understood' && (!hardOnly || hard)
  }).length
}

export function goalProgress(goal: Goal, data: RoadmapProgressData): GoalProgress {
  switch (goal.kind) {
    case 'zetamac': {
      const best = bestScore(data.games, 'zetamac') ?? 0
      return {
        label: `Zetamac best of ${goal.target}+ in a 2-minute game`,
        shortLabel: `Zetamac ${goal.target}+`,
        glyph: '±',
        current: Math.min(best, goal.target),
        target: goal.target,
        done: best >= goal.target,
        link: { href: SCREEN_LINKS['mental-math'], label: 'Mental math' },
      }
    }
    case 'puzzles': {
      const count = understoodCount(data.puzzles, goal.hardOnly ?? false)
      return {
        label: `${goal.target} ${goal.hardOnly ? 'hard or deadly brainteasers' : 'brainteasers'} understood`,
        shortLabel: `${goal.target} ${goal.hardOnly ? 'hard teasers' : 'brainteasers'}`,
        glyph: '?',
        current: Math.min(count, goal.target),
        target: goal.target,
        done: count >= goal.target,
        link: { href: SCREEN_LINKS.brainteasers, label: 'Brainteasers' },
      }
    }
    case 'level': {
      const book = findBook(goal.bookId)!
      const level = book.levels[goal.level - 1]
      const done = isLevelComplete(book, goal.level, data.mastery, data.attempts)
      const mastered = level.skills.filter((skill) => isMastered(data.mastery, skill.id)).length
      return {
        label: `${book.name} level ${goal.level}: ${level.title}`,
        shortLabel: `${BOOK_SHORT_NAMES[book.id].name} L${goal.level}`,
        glyph: BOOK_SHORT_NAMES[book.id].glyph,
        current: done ? level.skills.length : mastered,
        target: level.skills.length,
        done,
        link: { href: bookLink(book.id), label: 'Lessons' },
      }
    }
    case 'check': {
      const done = data.checks[goal.id] === true
      return {
        label: goal.label,
        shortLabel: goal.shortLabel,
        glyph: '✎',
        current: done ? 1 : 0,
        target: 1,
        done,
        link: null,
      }
    }
  }
}

export function isStageDone(stage: Stage, data: RoadmapProgressData): boolean {
  return stage.goals.every((goal) => goalProgress(goal, data).done)
}

/** The first stage with a goal left, or null once every stage is done. */
export function currentStageIndex(data: RoadmapProgressData): number | null {
  const index = STAGES.findIndex((stage) => !isStageDone(stage, data))
  return index === -1 ? null : index
}

export function toggleCheck(checks: RoadmapChecks, id: string): RoadmapChecks {
  if (checks[id]) {
    const rest = { ...checks }
    delete rest[id]
    return rest
  }
  return { ...checks, [id]: true }
}
