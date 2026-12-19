import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { dayKey, shiftDay } from './studyPlan'

const HOUR = 60 * 60 * 1000

/** A CS 124 class with 1.5 hours studied 2 days ago and an hour 10 days ago. */
function seedClass() {
  const now = Date.now()
  localStorage.setItem('studyTracker.classes', JSON.stringify([{ id: 'cs124', code: 'CS 124', name: '', color: '#5e6ad2' }]))
  localStorage.setItem(
    'studyTracker.sessions',
    JSON.stringify([
      { id: 's1', classId: 'cs124', startedAt: now - 48 * HOUR, endedAt: now - 48 * HOUR + 1.5 * HOUR },
      { id: 's2', classId: 'cs124', startedAt: now - 240 * HOUR, endedAt: now - 240 * HOUR + HOUR },
    ]),
  )
}

function open(hash: string) {
  window.location.hash = hash
  return render(<App />)
}

function addExam(name: string, date: string) {
  fireEvent.click(screen.getByRole('button', { name: 'Add an exam for CS 124' }))
  fireEvent.change(screen.getByLabelText('Exam'), { target: { value: name } })
  fireEvent.change(screen.getByLabelText('Date'), { target: { value: date } })
  fireEvent.click(screen.getByRole('button', { name: 'Add exam' }))
}

describe('exam countdown', () => {
  it('counts down on the Timer screen to an exam added on the Classes screen', () => {
    seedClass()
    const today = dayKey(Date.now())
    const { unmount } = open('#/study/classes')
    addExam('Midterm 2', shiftDay(today, 6))
    expect(screen.getByRole('status')).toHaveTextContent('Added CS 124 Midterm 2.')
    expect(within(screen.getByRole('list', { name: 'CS 124 exams' })).getByRole('listitem')).toHaveTextContent('Midterm 2')
    unmount()

    open('#/study/timer')
    const card = screen.getByRole('region', { name: 'Upcoming exams' })
    expect(within(card).getByText('CS 124 Midterm 2')).toBeInTheDocument()
    expect(within(card).getByText('in 6 days')).toBeInTheDocument()
    expect(card).toHaveTextContent('1.5 h studied in the last 7 days')
  })

  it('lists the soonest exam first and hides exams that are over', () => {
    seedClass()
    const today = dayKey(Date.now())
    localStorage.setItem(
      'studyTracker.exams',
      JSON.stringify([
        { id: 'e1', classId: 'cs124', name: 'Final', date: shiftDay(today, 30) },
        { id: 'e2', classId: 'cs124', name: 'Quiz 3', date: today },
        { id: 'e3', classId: 'cs124', name: 'Midterm 1', date: shiftDay(today, -1) },
      ]),
    )
    open('#/study/timer')
    const rows = within(screen.getByRole('region', { name: 'Upcoming exams' })).getAllByRole('listitem')
    expect(rows.map((row) => row.textContent)).toEqual([expect.stringMatching(/Quiz 3.*Today/), expect.stringMatching(/Final.*in 30 days/)])
  })

  it('rejects an exam without a name or with a past date', () => {
    seedClass()
    open('#/study/classes')
    addExam('', shiftDay(dayKey(Date.now()), 3))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the exam’s name')
    fireEvent.change(screen.getByLabelText('Exam'), { target: { value: 'Midterm 2' } })
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: shiftDay(dayKey(Date.now()), -1) } })
    fireEvent.click(screen.getByRole('button', { name: 'Add exam' }))
    expect(screen.getByRole('alert')).toHaveTextContent('That date has passed.')
  })

  it('shows how to add exams when there are none, and removes an exam with its ×', () => {
    seedClass()
    const { unmount } = open('#/study/timer')
    expect(screen.getByRole('link', { name: 'Add exam dates' })).toHaveAttribute('href', '#/study/classes')
    unmount()

    open('#/study/classes')
    addExam('Midterm 2', shiftDay(dayKey(Date.now()), 6))
    fireEvent.click(screen.getByRole('button', { name: 'Remove CS 124 Midterm 2' }))
    expect(screen.getByRole('status')).toHaveTextContent('Removed CS 124 Midterm 2.')
    expect(screen.queryByRole('list', { name: 'CS 124 exams' })).not.toBeInTheDocument()
  })
})
