import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { saveCourses, saveExams, saveScheduleBlocks, saveSessions, saveStudyPlans } from './storage'

const MINUTE = 60 * 1000
// Monday, October 26, 2026, at 2:00 PM local time.
const NOW = new Date(2026, 9, 26, 14).getTime()
const CS124 = { id: 'cs', code: 'CS 124', name: '', color: '#5e6ad2' }

function block(id: string, start: number, end: number, title: string) {
  return { id, day: '2026-10-26', start, end, title, classId: 'cs', done: false }
}

function studiedDaysAgo(days: number, minutes: number) {
  const startedAt = new Date(2026, 9, 26 - days, 9).getTime()
  return { id: `s${days}`, classId: 'cs', startedAt, endedAt: startedAt + minutes * MINUTE }
}

function setWindowWide(wide: boolean) {
  window.matchMedia = ((query: string) => ({
    matches: wide,
    media: query,
    addEventListener: () => {},
    removeEventListener: () => {},
  })) as unknown as typeof window.matchMedia
}

describe('side panels', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    saveCourses([CS124])
  })

  afterEach(() => {
    vi.useRealTimers()
    // jsdom has no matchMedia of its own; removing the stub keeps other tests narrow.
    delete (window as Partial<Window>).matchMedia
  })

  it('stay hidden on narrower windows', () => {
    setWindowWide(false)
    render(<App />)
    expect(screen.queryByRole('complementary', { name: 'Today at a glance' })).not.toBeInTheDocument()
  })

  it('show every block of the day, and ticking the missed one unblocks distractions', () => {
    setWindowWide(true)
    saveScheduleBlocks([
      block('a', 11 * 60, 12 * 60, 'Problem set'),
      block('b', 13 * 60 + 30, 14 * 60 + 30, 'CS 124 homework'),
      block('c', 16 * 60, 17 * 60, 'LeetCode practice'),
      block('d', 19 * 60, 20 * 60, 'Mental math'),
    ])
    window.history.replaceState(null, '', '#/practice/brainteasers')
    render(<App />)

    const today = screen.getByRole('complementary', { name: 'Today at a glance' })
    expect(within(today).getByText('Distractions blocked')).toBeInTheDocument()
    expect(within(today).getAllByRole('checkbox', { name: /^Done:/ })).toHaveLength(4)
    expect(within(today).getByText('Missed')).toBeInTheDocument()
    expect(within(today).getByText('Now')).toBeInTheDocument()
    expect(within(today).getByText('Next')).toBeInTheDocument()
    expect(within(today).getByText('Mental math')).toBeInTheDocument()

    fireEvent.click(within(today).getByRole('checkbox', { name: /Done: Problem set/ }))
    expect(within(today).getByRole('checkbox', { name: /Done: Problem set/ })).toBeChecked()
    expect(within(today).getByText('Done')).toBeInTheDocument()
    expect(within(today).getByText('Distractions open')).toBeInTheDocument()
  })

  it('show today’s plan progress, the study streak, and the next exam', () => {
    setWindowWide(true)
    saveStudyPlans({ defaultPlan: [{ kind: 'class', classId: 'cs', minutes: 60 }], days: {} })
    saveSessions([studiedDaysAgo(0, 45), studiedDaysAgo(1, 30), studiedDaysAgo(2, 30), studiedDaysAgo(4, 30)])
    saveExams([{ id: 'e', classId: 'cs', name: 'Midterm 2', date: '2026-11-01' }])
    window.history.replaceState(null, '', '#/internships')
    render(<App />)

    const today = screen.getByRole('complementary', { name: 'Today at a glance' })
    expect(within(today).getByText('45/60 min')).toBeInTheDocument()
    expect(within(today).getByText('1 thing left today')).toBeInTheDocument()

    const streaks = screen.getByRole('complementary', { name: 'Streaks and what’s next' })
    expect(within(streaks).getByRole('link', { name: /Study.*0\.7 h today.*3 days/ })).toHaveAttribute(
      'href',
      '#/study/overview',
    )
    expect(within(streaks).getByText('CS 124 Midterm 2')).toBeInTheDocument()
    expect(within(streaks).getByText('in 6 days')).toBeInTheDocument()
  })
})
