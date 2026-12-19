import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { PLAN_STATUS_KEY, saveCourses } from './storage'

const MINUTE = 60 * 1000
const NOW = new Date(2026, 9, 14, 12).getTime()
const CS124 = { id: 'cs', code: 'CS 124', name: '', color: '#5e6ad2' }

function letTimePass(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

function savedStatus() {
  return JSON.parse(localStorage.getItem(PLAN_STATUS_KEY)!)
}

describe('today’s plan', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    saveCourses([CS124])
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('counts down a class as you study and says when the plan is done', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Set a plan' }))
    const editor = screen.getByRole('region', { name: 'Edit today’s plan' })
    fireEvent.click(within(editor).getByRole('button', { name: '+ Class time' }))
    fireEvent.change(within(editor).getByLabelText('Minutes'), { target: { value: '10' } })
    fireEvent.click(within(editor).getByRole('button', { name: 'Save as daily plan' }))

    const card = screen.getByRole('region', { name: 'Today’s plan' })
    expect(within(card).getByText('0 / 10 min')).toBeInTheDocument()
    expect(savedStatus()).toMatchObject({ hasPlan: true, done: false, remaining: ['CS 124: 10 min left'] })

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    letTimePass(4 * MINUTE)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(within(card).getByText('4 / 10 min')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    letTimePass(6 * MINUTE)
    fireEvent.click(screen.getByRole('button', { name: 'Stop' }))
    expect(within(card).getByText('10 / 10 min')).toBeInTheDocument()
    expect(within(card).getByText(/Plan done for today/)).toBeInTheDocument()
    expect(savedStatus()).toMatchObject({ done: true, remaining: [] })
  })

  it('refuses a plan with numbers out of range', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Set a plan' }))
    fireEvent.click(screen.getByRole('button', { name: '+ Mental math' }))
    fireEvent.change(screen.getByLabelText('Mental math games'), { target: { value: '0' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save for today' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Mental math games must be a whole number from 1 to 20.')
  })
})
