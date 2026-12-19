import { describe, expect, it } from 'vitest'
import type { Course } from './courses'
import {
  dayKey,
  EMPTY_PLANS,
  planFor,
  planStatus,
  validatePlan,
  withDayPlan,
  withDefaultPlan,
  type PlanActivity,
  type PlanTarget,
} from './studyPlan'

const NOON = new Date(2026, 9, 14, 12, 0).getTime()
const MINUTE = 60 * 1000
const cs124: Course = { id: 'cs', code: 'CS 124', name: '', color: '#000' }
const math: Course = { id: 'math', code: 'MATH 314', name: '', color: '#000' }
const courses = [cs124, math]
const idle: PlanActivity = { sessions: [], runningTimer: null, games: [], understoodAt: {}, now: NOON }
const plan: PlanTarget[] = [
  { kind: 'class', classId: 'cs', minutes: 60 },
  { kind: 'mental-math', games: 1 },
  { kind: 'brainteasers', count: 2 },
]

function session(classId: string, startedAt: number, minutes: number) {
  return { id: String(startedAt), classId, startedAt, endedAt: startedAt + minutes * MINUTE }
}

describe('study plans', () => {
  it('uses the daily plan unless today was changed, and drops removed classes', () => {
    const plans = withDefaultPlan(EMPTY_PLANS, '2026-10-14', plan)
    expect(planFor(plans, '2026-10-15', courses)).toEqual({ targets: plan, isCustom: false })

    const changed = withDayPlan(plans, '2026-10-14', [{ kind: 'class', classId: 'math', minutes: 30 }])
    expect(planFor(changed, '2026-10-14', courses).isCustom).toBe(true)
    expect(planFor(changed, '2026-10-14', [cs124]).targets).toEqual([])

    expect(planFor(withDefaultPlan(changed, '2026-10-14', plan), '2026-10-14', courses).isCustom).toBe(false)
  })

  it('forgets plans for days that have passed', () => {
    const old = withDayPlan(EMPTY_PLANS, '2026-10-10', plan)
    expect(Object.keys(withDayPlan(old, '2026-10-14', plan).days)).toEqual(['2026-10-14'])
  })

  it('rejects out-of-range numbers and repeated goals', () => {
    expect(validatePlan(plan)).toBeNull()
    expect(validatePlan([{ kind: 'class', classId: 'cs', minutes: 2 }])).toMatch(/from 5 to 720/)
    expect(validatePlan([{ kind: 'mental-math', games: Number.NaN }])).toMatch(/whole number/)
    expect(validatePlan([plan[0], { kind: 'class', classId: 'cs', minutes: 30 }])).toMatch(/only be in the plan once/)
  })

  it('uses the local date', () => {
    expect(dayKey(NOON)).toBe('2026-10-14')
  })
})

describe('plan status', () => {
  const plans = withDefaultPlan(EMPTY_PLANS, '2026-10-14', plan)

  it('lists what is left', () => {
    const status = planStatus(plans, courses, idle, [])
    expect(status).toMatchObject({ day: '2026-10-14', hasPlan: true, hasDailyPlan: true, done: false })
    expect(status.remaining).toEqual(['CS 124: 60 min left', '1 mental math game left', '2 brainteasers to understand'])
  })

  it('counts only today: saved sessions, the running timer, games, and puzzles understood', () => {
    const yesterday = NOON - 24 * 60 * MINUTE
    const activity: PlanActivity = {
      sessions: [
        session('cs', NOON - 120 * MINUTE, 40),
        session('cs', yesterday, 90),
        session('math', NOON - 60 * MINUTE, 50),
      ],
      runningTimer: { classId: 'cs', startedAt: NOON - 15 * MINUTE },
      games: [{ id: 'g', mode: 'fractions', durationSeconds: 30, score: 4, playedAt: NOON - MINUTE, questions: [] }],
      understoodAt: { 3: NOON - MINUTE, 4: yesterday },
      now: NOON,
    }
    const left = planStatus(plans, courses, activity, []).remaining
    expect(left).toEqual(['CS 124: 5 min left', '1 brainteaser to understand'])

    const later = { ...activity, now: NOON + 5 * MINUTE, understoodAt: { ...activity.understoodAt, 5: NOON } }
    expect(planStatus(plans, courses, later, [])).toMatchObject({ done: true, remaining: [] })
  })

  it('blocks for schedule blocks that ended unticked, and sends the end times of ones still ahead', () => {
    const block = (id: string, start: number, end: number, done = false) => ({
      id,
      day: '2026-10-14',
      start,
      end,
      title: `Block ${id}`,
      classId: null,
      done,
    })
    // NOON is 12:00 PM: block a ended at 11, b ended at 12 but is ticked, c ends at 2 PM.
    const blocks = [block('a', 600, 660), block('b', 660, 720, true), block('c', 780, 840)]
    const status = planStatus(EMPTY_PLANS, courses, idle, blocks)
    expect(status).toMatchObject({ hasPlan: true, done: false, remaining: ['Check off Block a (10:00 – 11:00 AM)'] })
    expect(status.deadlines).toEqual([{ at: NOON + 120 * MINUTE, label: 'Check off Block c (1:00 – 2:00 PM)' }])

    const ticked = blocks.map((entry) => ({ ...entry, done: true }))
    expect(planStatus(EMPTY_PLANS, courses, idle, ticked)).toMatchObject({ hasPlan: true, done: true, remaining: [], deadlines: [] })
  })

  it('has nothing to block without a plan', () => {
    expect(planStatus(EMPTY_PLANS, courses, idle, [])).toMatchObject({ hasPlan: false, hasDailyPlan: false, done: true })
  })
})
