export type Difficulty = 'easy' | 'medium' | 'hard' | 'deadly'
export type Category = 'probability' | 'discrete' | 'strategy' | 'general'
export type PuzzleStatus = 'not-tried' | 'attempted' | 'understood'

export interface PuzzleSummary {
  id: number
  title: string
  difficulty: Difficulty
  category: Category
}

/** Saved progress: puzzles missing from it haven't been tried. */
export type PuzzleProgress = Record<number, Exclude<PuzzleStatus, 'not-tried'>>

export const DIFFICULTIES: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Easy' },
  { value: 'medium', label: 'Medium' },
  { value: 'hard', label: 'Hard' },
  { value: 'deadly', label: 'Deadly' },
]

export const CATEGORIES: { value: Category; label: string }[] = [
  { value: 'probability', label: 'Probability' },
  { value: 'discrete', label: 'Discrete math' },
  { value: 'strategy', label: 'Strategy' },
  { value: 'general', label: 'General' },
]

export const STATUSES: { value: PuzzleStatus; label: string }[] = [
  { value: 'not-tried', label: 'Not tried' },
  { value: 'attempted', label: 'Attempted' },
  { value: 'understood', label: 'Understood' },
]

export function difficultyLabel(difficulty: Difficulty): string {
  return DIFFICULTIES.find((option) => option.value === difficulty)!.label
}

export function categoryLabel(category: Category): string {
  return CATEGORIES.find((option) => option.value === category)!.label
}

export function statusOf(progress: PuzzleProgress, id: number): PuzzleStatus {
  return progress[id] ?? 'not-tried'
}

export function withStatus(progress: PuzzleProgress, id: number, status: PuzzleStatus): PuzzleProgress {
  const updated = { ...progress }
  if (status === 'not-tried') {
    delete updated[id]
  } else {
    updated[id] = status
  }
  return updated
}

/** The status a quick click on a puzzle's status button moves to. */
export function nextStatus(status: PuzzleStatus): PuzzleStatus {
  const index = STATUSES.findIndex((option) => option.value === status)
  return STATUSES[(index + 1) % STATUSES.length].value
}

export interface PuzzleFilter {
  difficulty: Difficulty | 'all'
  category: Category | 'all'
}

export function filterPuzzles(puzzles: PuzzleSummary[], filter: PuzzleFilter): PuzzleSummary[] {
  return puzzles.filter(
    (puzzle) =>
      (filter.difficulty === 'all' || puzzle.difficulty === filter.difficulty) &&
      (filter.category === 'all' || puzzle.category === filter.category),
  )
}

export function countByStatus(puzzles: PuzzleSummary[], progress: PuzzleProgress): Record<PuzzleStatus, number> {
  const counts: Record<PuzzleStatus, number> = { 'not-tried': 0, attempted: 0, understood: 0 }
  for (const puzzle of puzzles) counts[statusOf(progress, puzzle.id)]++
  return counts
}

/**
 * A random puzzle from all of them, ignoring filters, skipping ones already understood and
 * (when there's another choice) the one open now. Null once every puzzle is understood.
 */
export function pickRandomPuzzle(
  puzzles: PuzzleSummary[],
  progress: PuzzleProgress,
  currentId: number | null,
  random: () => number = Math.random,
): PuzzleSummary | null {
  const candidates = puzzles.filter((puzzle) => statusOf(progress, puzzle.id) !== 'understood')
  const others = candidates.filter((puzzle) => puzzle.id !== currentId)
  const pool = others.length > 0 ? others : candidates
  if (pool.length === 0) return null
  return pool[Math.floor(random() * pool.length)]
}
