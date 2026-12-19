import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { dayKey } from './studyPlan'

function open(hash: string) {
  window.location.hash = hash
  return render(<App />)
}

describe('weekly overview', () => {
  it('is a Study Tracker subtab and starts at zero with no data', () => {
    open('#/study/overview')
    expect(screen.getByRole('link', { name: 'Overview', current: 'page' })).toBeInTheDocument()
    expect(screen.getByText('This week')).toBeInTheDocument()
    expect(screen.getByTestId('overview-studyMs')).toHaveTextContent('0.0 h')
    expect(screen.getByTestId('overview-leetcodeSolved-change')).toHaveTextContent('Same as last week')
    expect(screen.getByText('No exams this week.')).toBeInTheDocument()
  })

  it('counts a LeetCode problem logged today as +1 vs last week', () => {
    const { unmount } = open('#/practice/leetcode')
    fireEvent.click(screen.getByRole('button', { name: 'Log a problem' }))
    fireEvent.change(screen.getByLabelText('Number'), { target: { value: '1' } })
    fireEvent.change(screen.getByLabelText('Title'), { target: { value: 'Two Sum' } })
    fireEvent.click(screen.getByRole('button', { name: 'Log' }))
    unmount()

    open('#/study/overview')
    expect(screen.getByTestId('overview-leetcodeSolved')).toHaveTextContent('1')
    expect(screen.getByTestId('overview-leetcodeSolved-change')).toHaveTextContent('+1 vs last week')
  })

  it('goes back to last week with ←, where this week’s problem counts against it', () => {
    localStorage.setItem(
      'studyTracker.leetcode',
      JSON.stringify([
        {
          id: 'p1',
          number: 1,
          title: 'Two Sum',
          difficulty: 'easy',
          topic: 'Arrays',
          solvedOn: dayKey(Date.now()),
          url: '',
          notes: '',
          reviews: [],
        },
      ]),
    )
    open('#/study/overview')
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled()

    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(screen.getByText('Last week')).toBeInTheDocument()
    expect(screen.getByTestId('overview-leetcodeSolved')).toHaveTextContent('0')
    expect(screen.getByTestId('overview-leetcodeSolved-change')).toHaveTextContent('Same as the week before')
    expect(screen.getByRole('button', { name: 'Next week' })).toBeEnabled()
  })

  describe('switching periods', () => {
    afterEach(() => {
      vi.useRealTimers()
    })

    it('changes every tile and the donut from the week to the month', () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date(2026, 9, 24, 12))
      const oct5 = new Date(2026, 9, 5, 15).getTime()
      localStorage.setItem('studyTracker.classes', JSON.stringify([{ id: 'cs124', code: 'CS 124', name: '', color: '#5e6ad2' }]))
      localStorage.setItem('studyTracker.sessions', JSON.stringify([{ id: 's1', classId: 'cs124', startedAt: oct5, endedAt: oct5 + 90 * 60 * 1000 }]))
      localStorage.setItem(
        'studyTracker.leetcode',
        JSON.stringify([
          { id: 'p1', number: 1, title: 'Two Sum', difficulty: 'easy', topic: 'Arrays', solvedOn: '2026-10-05', url: '', notes: '', reviews: [] },
        ]),
      )
      open('#/study/overview')
      expect(screen.getByTestId('overview-leetcodeSolved')).toHaveTextContent('0')
      expect(screen.getByText('No study time this week.')).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: 'Month' }))
      expect(screen.getByText('This month')).toBeInTheDocument()
      expect(screen.getByTestId('overview-leetcodeSolved')).toHaveTextContent('1')
      expect(screen.getByTestId('overview-leetcodeSolved-change')).toHaveTextContent('+1 vs last month')
      expect(screen.getByTestId('overview-studyMs')).toHaveTextContent('1.5 h')
      expect(within(screen.getByRole('region', { name: 'Study time by class' })).getByText('1.5 h')).toBeInTheDocument()
      expect(screen.getByText('No exams this month.')).toBeInTheDocument()
    })
  })
})
