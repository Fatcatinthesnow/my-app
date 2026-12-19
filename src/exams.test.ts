import { describe, expect, it } from 'vitest'
import { countdownLabel, readExams, recentStudyMs, upcomingExams, validateExam, type Exam } from './exams'

const TODAY = '2026-10-24'

function exam(id: string, date: string): Exam {
  return { id, classId: 'cs124', name: `Exam ${id}`, date }
}

describe('upcomingExams', () => {
  it('keeps exams from today on, soonest first, and drops ones that are over', () => {
    const exams = [exam('a', '2026-11-20'), exam('b', '2026-10-23'), exam('c', TODAY), exam('d', '2026-10-30')]
    expect(upcomingExams(exams, TODAY).map((entry) => entry.id)).toEqual(['c', 'd', 'a'])
  })
})

describe('countdownLabel', () => {
  it('says Today, Tomorrow, or how many days, across a month boundary', () => {
    expect(countdownLabel(TODAY, TODAY)).toBe('Today')
    expect(countdownLabel('2026-10-25', TODAY)).toBe('Tomorrow')
    expect(countdownLabel('2026-11-02', TODAY)).toBe('in 9 days')
  })
})

describe('validateExam', () => {
  it('needs a name and a date from today on', () => {
    expect(validateExam({ name: 'Midterm 2', date: '2026-10-30' }, TODAY)).toBeNull()
    expect(validateExam({ name: 'Final', date: TODAY }, TODAY)).toBeNull()
    expect(validateExam({ name: '', date: '2026-10-30' }, TODAY)).toMatch(/name/)
    expect(validateExam({ name: 'Midterm 2', date: '' }, TODAY)).toMatch(/date/)
    expect(validateExam({ name: 'Midterm 2', date: '2026-10-23' }, TODAY)).toMatch(/passed/)
  })
})

describe('recentStudyMs', () => {
  it('adds up only this class’s sessions from the last 7 days', () => {
    const now = Date.UTC(2026, 9, 24, 12)
    const hour = 60 * 60 * 1000
    const sessions = [
      { id: '1', classId: 'cs124', startedAt: now - 2 * 24 * hour, endedAt: now - 2 * 24 * hour + hour },
      { id: '2', classId: 'cs124', startedAt: now - 6 * 24 * hour, endedAt: now - 6 * 24 * hour + 2 * hour },
      { id: '3', classId: 'cs124', startedAt: now - 8 * 24 * hour, endedAt: now - 8 * 24 * hour + hour },
      { id: '4', classId: 'math241', startedAt: now - hour, endedAt: now },
    ]
    expect(recentStudyMs(sessions, 'cs124', now)).toBe(3 * hour)
  })
})

describe('readExams', () => {
  it('keeps whole exams and drops anything else', () => {
    expect(readExams([exam('a', TODAY), { id: 'b', name: 'No class' }, null])).toEqual([exam('a', TODAY)])
    expect(readExams('junk')).toEqual([])
  })
})
