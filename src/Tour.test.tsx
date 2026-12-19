import { fireEvent, render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it } from 'vitest'
import App from './App'

const TOUR_SEEN_KEY = 'studyTracker.tourSeen'

function clickNextUntilDone() {
  for (let step = 0; step < 4; step++) fireEvent.click(screen.getByRole('button', { name: 'Next' }))
  fireEvent.click(screen.getByRole('button', { name: 'Done' }))
}

describe('first-run tour', () => {
  beforeEach(() => localStorage.clear())

  it('starts by itself when there is no saved data', () => {
    render(<App />)
    expect(screen.getByRole('dialog', { name: 'Welcome to Solaris' })).toBeInTheDocument()
  })

  it('doesn’t start for someone who already has saved data, and leaves that data alone', () => {
    const classes = JSON.stringify([{ id: 'a', code: 'MATH 241', name: 'Calculus III', color: '#123456' }])
    localStorage.setItem('studyTracker.classes', classes)
    render(<App />)
    expect(screen.queryByRole('dialog', { name: 'Welcome to Solaris' })).not.toBeInTheDocument()
    expect(localStorage.getItem('studyTracker.classes')).toContain('MATH 241')
  })

  it('walks through all four tabs, opening each, then returns to where it started', () => {
    window.location.hash = '#/study/schedule'
    render(<App />)
    const stops = [
      ['Study', '#/study/timer'],
      ['Practice', '#/practice/brainteasers'],
      ['Career', '#/career/roadmap'],
    ]
    for (const [title, address] of stops) {
      fireEvent.click(screen.getByRole('button', { name: 'Next' }))
      expect(screen.getByRole('dialog', { name: title })).toBeInTheDocument()
      expect(window.location.hash).toBe(address)
    }
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(screen.getByRole('dialog', { name: 'Arcade' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Skip tour' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Done' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(window.location.hash).toBe('#/study/schedule')
  })

  it('ends on the Timer for a first-time visitor who opened the plain address', () => {
    render(<App />)
    clickNextUntilDone()
    expect(screen.getByRole('link', { name: 'Timer' })).toHaveAttribute('aria-current', 'page')
  })

  it.each([
    ['finishing', clickNextUntilDone],
    ['skipping', () => fireEvent.click(screen.getByRole('button', { name: 'Skip tour' }))],
    ['pressing Escape', () => fireEvent.keyDown(document, { key: 'Escape' })],
  ])('never shows again after %s', (_name, endTour) => {
    const { unmount } = render(<App />)
    endTour()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    unmount()

    render(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('can be replayed from the ? button', () => {
    localStorage.setItem(TOUR_SEEN_KEY, 'true')
    render(<App />)
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Take the tour' }))
    expect(screen.getByRole('dialog', { name: 'Welcome to Solaris' })).toBeInTheDocument()
  })
})
