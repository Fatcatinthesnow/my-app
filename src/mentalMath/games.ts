import { QUESTION_KIND_LABELS, type GameMode, type QuestionKind } from './questions'

export const GAME_MODES: { mode: GameMode; label: string; example: string }[] = [
  { mode: 'zetamac', label: 'Zetamac', example: '47 + 38 · 9 × 64' },
  { mode: 'fractions', label: 'Fractions', example: '7/8 as a decimal · 3/8 of 64' },
  { mode: 'percentages', label: 'Percentages', example: '16% of 25 · 45 is 15% of ?' },
  { mode: 'decimals', label: 'Decimals', example: '8.5 × 14.4 · 66 × ? = 138.6' },
  { mode: 'big', label: 'Big × and squares', example: '47 × 23 · 65² · 1872 ÷ 48' },
  { mode: 'combined', label: 'Combined', example: 'All of the above, mixed' },
]

export const DURATIONS: { seconds: number; label: string }[] = [
  { seconds: 30, label: '30s' },
  { seconds: 60, label: '1 min' },
  { seconds: 120, label: '2 min' },
  { seconds: 300, label: '5 min' },
  { seconds: 480, label: '8 min' },
]

export function modeLabel(mode: GameMode): string {
  return GAME_MODES.find((option) => option.mode === mode)!.label
}

export function durationLabel(seconds: number): string {
  return DURATIONS.find((option) => option.seconds === seconds)?.label ?? `${seconds}s`
}

/** One question of a finished game. The last one is unanswered when time ran out on it. */
export interface PlayedQuestion {
  kind: QuestionKind
  prompt: string
  answerText: string
  ms: number
  answered: boolean
}

export interface MentalMathGame {
  id: string
  mode: GameMode
  durationSeconds: number
  score: number
  /** When the game ended. */
  playedAt: number
  questions: PlayedQuestion[]
}

/** A mode at one length, e.g. Fractions · 1 min: scores are only compared within one. */
export interface GameCategory {
  mode: GameMode
  durationSeconds: number
}

export function inCategory(game: MentalMathGame, category: GameCategory): boolean {
  return game.mode === category.mode && game.durationSeconds === category.durationSeconds
}

export function categoryLabel(category: GameCategory): string {
  return `${modeLabel(category.mode)} · ${durationLabel(category.durationSeconds)}`
}

/** Bests are only kept for the standard 2-minute game (Zetamac's default); other lengths are practice. */
export const BEST_SCORE_SECONDS = 120

/** The mode's best 2-minute score, or null before its first 2-minute game. */
export function bestScore(games: MentalMathGame[], mode: GameMode): number | null {
  const scores = games
    .filter((game) => inCategory(game, { mode, durationSeconds: BEST_SCORE_SECONDS }))
    .map((game) => game.score)
  return scores.length > 0 ? Math.max(...scores) : null
}

export type StatsRange = 'D' | 'W' | 'M' | '6M' | 'All'

const DAY_MS = 24 * 60 * 60 * 1000

/** How far back each range looks: the last day, 7 days, 30 days, or 182 days. */
export const RANGE_SPANS: Record<StatsRange, number | null> = {
  D: DAY_MS,
  W: 7 * DAY_MS,
  M: 30 * DAY_MS,
  '6M': 182 * DAY_MS,
  All: null,
}

/** The games in a category within the range, oldest first. */
export function gamesInRange(
  games: MentalMathGame[],
  category: GameCategory,
  range: StatsRange,
  now: number,
): MentalMathGame[] {
  const span = RANGE_SPANS[range]
  return games
    .filter((game) => inCategory(game, category) && (span === null || game.playedAt > now - span))
    .sort((a, b) => a.playedAt - b.playedAt)
}

export interface KindAverage {
  kind: QuestionKind
  label: string
  count: number
  averageMs: number
}

/** Average seconds per answered question of each kind, slowest kind first. */
export function averagesByKind(questions: PlayedQuestion[]): KindAverage[] {
  const totals = new Map<QuestionKind, { count: number; ms: number }>()
  for (const question of questions) {
    if (!question.answered) continue
    const total = totals.get(question.kind) ?? { count: 0, ms: 0 }
    totals.set(question.kind, { count: total.count + 1, ms: total.ms + question.ms })
  }
  return [...totals]
    .map(([kind, { count, ms }]) => ({ kind, label: QUESTION_KIND_LABELS[kind], count, averageMs: ms / count }))
    .sort((a, b) => b.averageMs - a.averageMs)
}

export function formatSeconds(ms: number): string {
  return `${(ms / 1000).toFixed(1)}s`
}
