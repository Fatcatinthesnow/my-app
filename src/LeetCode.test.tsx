import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { dayKey, shiftDay } from './studyPlan'

function openTracker() {
  window.location.hash = '#/practice/leetcode'
  return render(<App />)
}

function logProblem(fields: { number?: string; title: string; difficulty?: string; topic?: string; solvedOn?: string }) {
  fireEvent.click(screen.getByRole('button', { name: 'Log a problem' }))
  if (fields.number) fireEvent.change(screen.getByLabelText('Number'), { target: { value: fields.number } })
  fireEvent.change(screen.getByLabelText('Title'), { target: { value: fields.title } })
  if (fields.difficulty) fireEvent.change(screen.getByLabelText('Difficulty'), { target: { value: fields.difficulty } })
  if (fields.topic) fireEvent.change(screen.getByLabelText('Topic'), { target: { value: fields.topic } })
  if (fields.solvedOn) fireEvent.change(screen.getByLabelText('Solved on'), { target: { value: fields.solvedOn } })
  fireEvent.click(screen.getByRole('button', { name: 'Log' }))
}

function rows() {
  return within(screen.getByRole('region', { name: 'Solved problems' })).getAllByRole('listitem')
}

describe('LeetCode tracker screen', () => {
  it('is a Study Tracker subtab and starts empty', () => {
    openTracker()
    expect(screen.getByRole('link', { name: 'LeetCode', current: 'page' })).toBeInTheDocument()
    expect(screen.getByText('No problems logged yet. Log one above.')).toBeInTheDocument()
    expect(screen.getByTestId('current-streak')).toHaveTextContent('0 days')
  })

  it('logs Two Sum, counts it as Easy with a 1-day streak, and keeps it after a reload', () => {
    const { unmount } = openTracker()
    logProblem({ number: '1', title: 'Two Sum', difficulty: 'easy', topic: 'Arrays' })

    expect(screen.getByRole('status')).toHaveTextContent('Logged 1. Two Sum.')
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent(/1\. Two Sum.*Easy.*Arrays/)
    expect(screen.getByTestId('solved-easy')).toHaveTextContent('1')
    expect(screen.getByTestId('current-streak')).toHaveTextContent('1 day')

    unmount()
    openTracker()
    expect(rows()[0]).toHaveTextContent('1. Two Sum')
    expect(screen.getByTestId('solved-easy')).toHaveTextContent('1')
    expect(screen.getByTestId('current-streak')).toHaveTextContent('1 day')
  })

  it('rejects a problem without a title or one already logged', () => {
    openTracker()
    logProblem({ number: '1', title: '' })
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the problem’s title.')
    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    logProblem({ number: '1', title: 'Two Sum' })
    logProblem({ number: '1', title: 'Two Sum' })
    expect(screen.getByRole('alert')).toHaveTextContent('1. Two Sum is already logged.')
  })

  it('filters by difficulty and topic', () => {
    openTracker()
    logProblem({ number: '1', title: 'Two Sum', difficulty: 'easy', topic: 'Arrays' })
    logProblem({ number: '104', title: 'Maximum Depth of Binary Tree', difficulty: 'easy', topic: 'Trees' })
    logProblem({ number: '200', title: 'Number of Islands', difficulty: 'medium', topic: 'Graphs' })
    expect(screen.getByTestId('solved-total')).toHaveTextContent('3')

    fireEvent.change(screen.getByLabelText('Filter by difficulty'), { target: { value: 'easy' } })
    expect(rows()).toHaveLength(2)
    fireEvent.change(screen.getByLabelText('Filter by topic'), { target: { value: 'Trees' } })
    expect(rows()).toHaveLength(1)
    expect(rows()[0]).toHaveTextContent('104. Maximum Depth of Binary Tree')
    fireEvent.change(screen.getByLabelText('Filter by topic'), { target: { value: 'Graphs' } })
    expect(screen.getByText('No problems match these filters.')).toBeInTheDocument()
  })

  it('edits a problem and removes it after confirming', () => {
    openTracker()
    logProblem({ number: '1', title: 'Two Sum' })

    fireEvent.click(screen.getByRole('button', { name: 'Edit 1. Two Sum' }))
    fireEvent.change(screen.getByLabelText('Difficulty'), { target: { value: 'medium' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('status')).toHaveTextContent('Saved 1. Two Sum.')
    expect(screen.getByTestId('solved-easy')).toHaveTextContent('0')
    expect(screen.getByTestId('solved-medium')).toHaveTextContent('1')

    fireEvent.click(screen.getByRole('button', { name: 'Remove 1. Two Sum' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.getByRole('status')).toHaveTextContent('Removed 1. Two Sum.')
    expect(screen.getByTestId('solved-total')).toHaveTextContent('0')
  })

  it('brings a problem back 3 days after solving it, then 7 days after Solved again, and 3 after Struggled', () => {
    const { unmount } = openTracker()
    const threeDaysAgo = shiftDay(dayKey(Date.now()), -3)
    logProblem({ number: '1', title: 'Two Sum' })
    logProblem({ number: '49', title: 'Group Anagrams', solvedOn: threeDaysAgo })
    logProblem({ number: '20', title: 'Valid Parentheses', solvedOn: threeDaysAgo })

    const due = () => within(screen.getByRole('list', { name: 'Problems due for review' })).getAllByRole('listitem')
    expect(screen.getByRole('heading', { name: 'Due for review · 2' })).toBeInTheDocument()
    expect(due()[0]).toHaveTextContent(/Review 1 of 3.*Review today/)

    fireEvent.click(screen.getByRole('button', { name: 'Solved 49. Group Anagrams again' }))
    expect(screen.getByRole('status')).toHaveTextContent('Next review of 49. Group Anagrams in 7 days.')
    expect(due()).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Struggled with 20. Valid Parentheses' }))
    expect(screen.getByRole('status')).toHaveTextContent('Next review of 20. Valid Parentheses in 3 days.')
    expect(screen.getByText(/Nothing due\./)).toBeInTheDocument()

    unmount()
    openTracker()
    expect(screen.getByText(/Nothing due\./)).toBeInTheDocument()
    expect(rows().find((row) => row.textContent?.includes('Group Anagrams'))).toHaveTextContent('Review in 7 days')
  })
})
