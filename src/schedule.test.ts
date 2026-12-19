import { describe, expect, it } from 'vitest'
import {
  copyDay,
  firstHour,
  formatTime,
  formatTimeRange,
  missedBlocks,
  parseTime,
  readBlocks,
  timedBlocks,
  upcomingDeadlines,
  validateBlock,
  type ScheduleBlock,
} from './schedule'

function block(id: string, start: number, end: number, day = '2026-10-24'): ScheduleBlock {
  return { id, day, start, end, title: `Block ${id}`, classId: null, done: false }
}

describe('times', () => {
  it('reads time inputs, with 00:00 as an end meaning midnight', () => {
    expect(parseTime('13:30')).toBe(810)
    expect(parseTime('00:00')).toBe(0)
    expect(parseTime('00:00', true)).toBe(1440)
    expect(parseTime('')).toBeNull()
  })

  it('formats times and ranges in 12-hour time', () => {
    expect(formatTime(0)).toBe('12:00 AM')
    expect(formatTime(810)).toBe('1:30 PM')
    expect(formatTimeRange(780, 840)).toBe('1:00 – 2:00 PM')
    expect(formatTimeRange(660, 750)).toBe('11:00 AM – 12:30 PM')
    expect(formatTimeRange(1380, 1440)).toBe('11:00 PM – 12:00 AM')
  })
})

describe('validateBlock', () => {
  const others = [block('a', 780, 840)]

  it('accepts a block that touches but does not overlap another', () => {
    expect(validateBlock({ title: 'Lunch', classId: null, start: 720, end: 780 }, others)).toBeNull()
    expect(validateBlock({ title: 'Gym', classId: null, start: 840, end: 900 }, others)).toBeNull()
  })

  it('rejects a missing title, an end before the start, and an overlap', () => {
    expect(validateBlock({ title: '', classId: null, start: 600, end: 660 }, others)).toMatch(/what the block is for/)
    expect(validateBlock({ title: 'X', classId: null, start: 660, end: 600 }, others)).toMatch(/after the start/)
    expect(validateBlock({ title: 'X', classId: null, start: 810, end: 870 }, others)).toBe(
      'That overlaps Block a (1:00 – 2:00 PM).',
    )
  })
})

describe('firstHour', () => {
  it('starts at 7 AM unless a block starts earlier', () => {
    expect(firstHour([])).toBe(7)
    expect(firstHour([block('a', 780, 840)])).toBe(7)
    expect(firstHour([block('a', 330, 390)])).toBe(5)
  })
})

describe('copyDay', () => {
  it('copies only that day’s blocks onto the new day with new ids, unticked', () => {
    let next = 0
    const blocks = [{ ...block('a', 780, 840, '2026-10-23'), done: true }, block('b', 600, 660, '2026-10-22')]
    expect(copyDay(blocks, '2026-10-23', '2026-10-24', () => `new-${next++}`)).toEqual([
      { ...blocks[0], id: 'new-0', day: '2026-10-24', done: false },
    ])
  })
})

describe('missed blocks and deadlines', () => {
  const blocks = [block('a', 600, 660), { ...block('b', 660, 720), done: true }, block('c', 780, 840), block('d', 600, 660, '2026-10-23')]

  it('counts a block as missed once it ends unticked, on that day only', () => {
    expect(missedBlocks(blocks, '2026-10-24', 720).map((entry) => entry.id)).toEqual(['a'])
    expect(missedBlocks(blocks, '2026-10-24', 840).map((entry) => entry.id)).toEqual(['a', 'c'])
  })

  it('gives the end times of today’s unticked blocks still ahead', () => {
    const noon = new Date(2026, 9, 24, 12).getTime()
    expect(upcomingDeadlines(blocks, '2026-10-24', noon)).toEqual([
      { at: new Date(2026, 9, 24, 14).getTime(), label: 'Check off Block c (1:00 – 2:00 PM)' },
    ])
  })
})

describe('readBlocks', () => {
  it('starts blocks saved before checkmarks unticked', () => {
    const { done: _done, ...beforeCheckmarks } = block('a', 780, 840)
    expect(readBlocks([beforeCheckmarks])).toEqual([block('a', 780, 840)])
  })

  it('drops blocks that are malformed or end before they start', () => {
    const good = block('a', 780, 840)
    expect(readBlocks([good, { ...good, id: 'b', end: 700 }, { id: 'c' }, null])).toEqual([good])
  })
})

describe('timedBlocks', () => {
  it('lists every block of the day in order, marking missed, now, next, and later', () => {
    const blocks = [block('a', 540, 600), block('b', 660, 720), block('c', 780, 840), block('d', 900, 960)]
    const timeline = timedBlocks(blocks, '2026-10-24', 690)
    expect(timeline.map(({ block, timing }) => [block.id, timing])).toEqual([
      ['a', 'missed'],
      ['b', 'now'],
      ['c', 'next'],
      ['d', 'later'],
    ])
  })

  it('keeps checked-off blocks as done, and skips them when choosing the next one', () => {
    const blocks = [block('a', 540, 600), { ...block('b', 780, 840), done: true }, block('c', 900, 960)]
    const timeline = timedBlocks(blocks, '2026-10-24', 700)
    expect(timeline.map(({ block, timing }) => [block.id, timing])).toEqual([
      ['a', 'missed'],
      ['b', 'done'],
      ['c', 'next'],
    ])
  })
})
