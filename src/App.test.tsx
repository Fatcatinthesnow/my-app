import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { saveCourses, saveSessions } from './storage'

const MINUTE = 60 * 1000
// Wednesday, October 7, 2026, at noon local time.
const NOW = new Date(2026, 9, 7, 12).getTime()

const CS124 = { id: 'cs', code: 'CS 124', name: 'Intro to Computer Science', color: '#5e6ad2' }
const MATH241 = { id: 'math', code: 'MATH 241', name: '', color: '#26b5ce' }

function sessionAt(classId: string, startedAt: number, minutes: number) {
  return { id: crypto.randomUUID(), classId, startedAt, endedAt: startedAt + minutes * MINUTE }
}

function renderScreen(hash: string) {
  window.history.replaceState(null, '', hash)
  return render(<App />)
}

function letTimePass(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

describe('timer screen', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('asks you to add a class when there are none', () => {
    renderScreen('#/')
    expect(screen.getByRole('link', { name: 'Add a class' })).toHaveAttribute('href', '#/study/classes')
    expect(screen.queryByRole('button', { name: 'Start' })).not.toBeInTheDocument()
  })

  it('adds 1.5 hours to the chosen class after a 90-minute session, and keeps it after reload', () => {
    saveCourses([MATH241, CS124])
    const { unmount } = renderScreen('#/')
    fireEvent.change(screen.getByLabelText('Class'), { target: { value: 'cs' } })
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    letTimePass(90 * MINUTE)
    expect(screen.getByTestId('elapsed')).toHaveTextContent('1:30:00')

    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(screen.getByText(/Saved 1h 30m of CS 124\./)).toBeInTheDocument()
    expect(screen.getByText('1.5 h')).toBeInTheDocument()

    unmount()
    renderScreen('#/')
    expect(screen.getByText('1.5 h')).toBeInTheDocument()
    expect(screen.getByLabelText('Class')).toHaveValue('cs')
  })

  it('keeps the timer running across a reload', () => {
    saveCourses([CS124])
    const { unmount } = renderScreen('#/')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    letTimePass(10 * MINUTE)
    unmount()

    renderScreen('#/')
    letTimePass(1000)
    expect(screen.getByTestId('elapsed')).toHaveTextContent('0:10:01')
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
  })

  it('does not save sessions shorter than a minute', () => {
    saveCourses([CS124])
    renderScreen('#/')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    letTimePass(20 * 1000)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(screen.getByText(/under a minute/)).toBeInTheDocument()
    expect(screen.getByText(/No study time yet/)).toBeInTheDocument()
  })
})

describe('classes screen', () => {
  it('adds a class that then appears in the timer dropdown', () => {
    const { unmount } = renderScreen('#/study/classes')
    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'CS 124' } })
    fireEvent.change(screen.getByLabelText('Name (optional)'), {
      target: { value: 'Intro to Computer Science' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add class' }))
    expect(screen.getByText('Added CS 124.')).toBeInTheDocument()
    expect(screen.getByLabelText('Code')).toHaveValue('')

    unmount()
    renderScreen('#/')
    expect(screen.getByRole('option', { name: 'CS 124 — Intro to Computer Science' })).toBeInTheDocument()
  })

  it('rejects a missing or duplicate code', () => {
    saveCourses([CS124])
    renderScreen('#/study/classes')
    fireEvent.click(screen.getByRole('button', { name: 'Add class' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter a class code')

    fireEvent.change(screen.getByLabelText('Code'), { target: { value: 'cs 124' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add class' }))
    expect(screen.getByRole('alert')).toHaveTextContent('already have a class called cs 124')
  })

  it('renames a class', () => {
    saveCourses([CS124])
    renderScreen('#/study/classes')
    fireEvent.click(screen.getByRole('button', { name: 'Edit' }))
    const codeInputs = screen.getAllByLabelText('Code')
    fireEvent.change(codeInputs[1], { target: { value: 'CS 128' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByText('CS 128')).toBeInTheDocument()
  })

  it('removes a class and its sessions after confirming', () => {
    saveCourses([CS124])
    saveSessions([sessionAt('cs', NOW, 30)])
    renderScreen('#/study/classes')
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByText('Remove CS 124 and its 1 session?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByText(/No classes yet/)).toBeInTheDocument()
    expect(localStorage.getItem('studyTracker.sessions')).toBe('[]')
  })
})

describe('stats screen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    saveCourses([CS124, MATH241])
    saveSessions([
      sessionAt('cs', NOW - 2 * 60 * MINUTE, 90), // today
      sessionAt('math', new Date(2026, 9, 5, 9).getTime(), 30), // Monday this week
      sessionAt('cs', new Date(2026, 8, 30, 9).getTime(), 45), // last week
    ])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  function legendRow(code: string) {
    return screen.getByRole('button', { name: new RegExp(`^${code}`) })
  }

  it('shows this week by default, with each class and the total', () => {
    renderScreen('#/study/overview')
    expect(screen.getByText('This week')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Study time by class' })).getByText('2.0 h')).toBeInTheDocument()
    expect(within(legendRow('CS 124')).getByText('1h 30m 0s')).toBeInTheDocument()
    expect(within(legendRow('MATH 241')).getByText('30m 0s')).toBeInTheDocument()
    expect(screen.getByRole('img', { name: /CS 124 75%, MATH 241 25%/ })).toBeInTheDocument()
  })

  it('steps back to last week, and cannot go past the current week', () => {
    renderScreen('#/study/overview')
    expect(screen.getByRole('button', { name: 'Next week' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'Previous week' }))
    expect(screen.getByText('Last week')).toBeInTheDocument()
    expect(within(legendRow('CS 124')).getByText('45m 0s')).toBeInTheDocument()
    expect(screen.queryByText('MATH 241')).not.toBeInTheDocument()
  })

  it('filters by day and month', () => {
    renderScreen('#/study/overview')
    fireEvent.click(screen.getByRole('button', { name: 'Day' }))
    expect(screen.getByText('Today')).toBeInTheDocument()
    expect(screen.queryByText('MATH 241')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Previous day' }))
    expect(screen.getByText(/No study time yesterday/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Month' }))
    expect(screen.getByText('This month')).toBeInTheDocument()
    expect(within(screen.getByRole('region', { name: 'Study time by class' })).getByText('2.0 h')).toBeInTheDocument()
  })

  it('lists a class’s sessions in the period when clicked', () => {
    renderScreen('#/study/overview')
    fireEvent.click(legendRow('CS 124'))
    const list = screen.getByRole('list', { name: 'CS 124 sessions' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(1)
    expect(within(list).getByText('1h 30m 0s')).toBeInTheDocument()
  })
})

describe('navigation', () => {
  it('switches screens from the tabs', async () => {
    renderScreen('#/')
    fireEvent.click(screen.getByRole('link', { name: 'Classes' }))
    expect(await screen.findByRole('heading', { name: 'Add a class' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Classes' })).toHaveAttribute('aria-current', 'page')
  })

  it('shows each top tab’s own subtabs', async () => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderScreen('#/')
    const subtabs = () => within(screen.getAllByRole('navigation')[1]).getAllByRole('link').map((link) => link.textContent)
    expect(screen.getByRole('link', { name: 'Study' })).toHaveAttribute('aria-current', 'true')
    expect(subtabs()).toEqual(['Timer', 'Schedule', 'Overview', 'Classes'])

    fireEvent.click(screen.getByRole('link', { name: 'Practice' }))
    expect(await screen.findByText(/of 101 understood/)).toBeInTheDocument()
    expect(subtabs()).toEqual(['Brainteasers', 'Mental math', 'Lessons', 'LeetCode'])

    fireEvent.click(screen.getByRole('link', { name: 'Lessons' }))
    expect(await screen.findByText(/of 64 skills mastered/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('link', { name: 'Career' }))
    expect(await screen.findByRole('heading', { name: 'Quant roadmap' })).toBeInTheDocument()
    expect(subtabs()).toEqual(['Roadmap', 'Interview', 'Internships'])

    fireEvent.click(screen.getByRole('link', { name: 'Arcade' }))
    expect(await screen.findByRole('link', { name: 'Solar Dash' })).toBeInTheDocument()
    expect(subtabs()).toEqual(['Solar Dash', 'Cynthia'])

    fireEvent.click(screen.getByRole('link', { name: 'Practice' }))
    fireEvent.click(await screen.findByRole('link', { name: 'Mental math' }))
    expect(await screen.findByRole('heading', { name: 'Mental math' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()
  })
})
