import { describe, expect, it } from 'vitest'
import { blockState, BLOCKED_URL_PATTERN, readStatus } from './blocking.js'

const NOON = new Date(2026, 9, 14, 12).getTime()
const TOMORROW = NOON + 24 * 60 * 60 * 1000
const unfinished = {
  day: '2026-10-14',
  hasPlan: true,
  hasDailyPlan: true,
  done: false,
  remaining: ['CS 124: 35 min left'],
  updatedAt: NOON,
}

describe('blocking YouTube', () => {
  it('blocks while today’s plan is unfinished and lets YouTube through once it is done', () => {
    expect(blockState(readStatus(unfinished), NOON)).toEqual({ blocked: true, remaining: ['CS 124: 35 min left'] })
    expect(blockState(readStatus({ ...unfinished, done: true, remaining: [] }), NOON).blocked).toBe(false)
  })

  it('blocks nothing without a plan, or before Solaris has reported one', () => {
    expect(blockState(readStatus({ ...unfinished, hasPlan: false, hasDailyPlan: false }), NOON).blocked).toBe(false)
    expect(blockState(null, NOON).blocked).toBe(false)
  })

  it('blocks again after midnight only when the plan repeats daily', () => {
    const finished = { ...unfinished, done: true, remaining: [] }
    expect(blockState(readStatus(finished), TOMORROW)).toEqual({
      blocked: true,
      remaining: ['Open Solaris to start today’s plan'],
    })
    expect(blockState(readStatus({ ...finished, hasDailyPlan: false }), TOMORROW).blocked).toBe(false)
  })

  it('blocks once an unticked schedule block ends, even before Solaris reports again', () => {
    const scheduled = {
      ...unfinished,
      done: true,
      remaining: [],
      deadlines: [{ at: NOON + 60 * 60 * 1000, label: 'Check off CS 124 homework (12:00 – 1:00 PM)' }],
    }
    expect(blockState(readStatus(scheduled), NOON).blocked).toBe(false)
    expect(blockState(readStatus(scheduled), NOON + 60 * 60 * 1000)).toEqual({
      blocked: true,
      remaining: ['Check off CS 124 homework (12:00 – 1:00 PM)'],
    })
  })

  it('reads statuses saved before schedule deadlines as having none', () => {
    expect(readStatus(unfinished).deadlines).toEqual([])
    expect(readStatus({ ...unfinished, deadlines: [{ at: 'soon' }] }).deadlines).toEqual([])
  })

  it('ignores a status that isn’t one', () => {
    expect(readStatus({ day: '2026-10-14', done: 'yes' })).toBeNull()
    expect(readStatus(null)).toBeNull()
  })

  it('matches YouTube pages but not other sites or embedded players elsewhere', () => {
    const pattern = new RegExp(BLOCKED_URL_PATTERN)
    for (const url of ['https://www.youtube.com/', 'https://youtube.com/watch?v=x', 'https://m.youtube.com/feed']) {
      expect(pattern.test(url)).toBe(true)
    }
    for (const url of ['https://notyoutube.com/', 'https://solaris-quant.netlify.app/#/study/timer']) {
      expect(pattern.test(url)).toBe(false)
    }
  })
})
