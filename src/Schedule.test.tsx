import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function openSchedule() {
  localStorage.setItem('studyTracker.classes', JSON.stringify([{ id: 'cs124', code: 'CS 124', name: '', color: '#5e6ad2' }]))
  window.location.hash = '#/study/schedule'
  return render(<App />)
}

function fillBlock(fields: { title: string; start?: string; end?: string; classId?: string }) {
  fireEvent.change(screen.getByLabelText('What'), { target: { value: fields.title } })
  if (fields.classId) fireEvent.change(screen.getByLabelText('Class (optional)'), { target: { value: fields.classId } })
  if (fields.start) fireEvent.change(screen.getByLabelText('Start'), { target: { value: fields.start } })
  if (fields.end) fireEvent.change(screen.getByLabelText('End'), { target: { value: fields.end } })
}

describe('schedule planner', () => {
  it('adds a 1:00–2:00 PM block from its hour on the timeline and keeps it after a reload', () => {
    const { unmount } = openSchedule()
    expect(screen.getByRole('link', { name: 'Schedule', current: 'page' })).toBeInTheDocument()
    expect(screen.getByText('Today')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 1:00 PM' }))
    expect(screen.getByLabelText('Start')).toHaveValue('13:00')
    expect(screen.getByLabelText('End')).toHaveValue('14:00')
    fillBlock({ title: 'CS 124 homework', classId: 'cs124' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByRole('status')).toHaveTextContent('Added CS 124 homework, 1:00 – 2:00 PM.')
    const blockButton = screen.getByRole('button', { name: 'Edit CS 124 homework, 1:00 – 2:00 PM' })
    expect(blockButton).toHaveTextContent('1:00 – 2:00 PM · CS 124')
    // 7 AM is the top of the timeline, so 1 PM sits six hours down.
    expect(blockButton.parentElement!.style.top).toBe(`${6 * 56}px`)
    expect(blockButton.parentElement!.style.height).toBe('56px')

    unmount()
    openSchedule()
    expect(screen.getByRole('button', { name: 'Edit CS 124 homework, 1:00 – 2:00 PM' })).toBeInTheDocument()
  })

  it('rejects an overlapping block, then edits and deletes one', () => {
    openSchedule()
    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 1:00 PM' }))
    fillBlock({ title: 'CS 124 homework' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 1:00 PM' }))
    fillBlock({ title: 'LeetCode', start: '13:30', end: '14:30' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('That overlaps CS 124 homework (1:00 – 2:00 PM).')
    fillBlock({ title: 'LeetCode', start: '14:00', end: '15:00' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('button', { name: 'Edit LeetCode, 2:00 – 3:00 PM' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Edit LeetCode, 2:00 – 3:00 PM' }))
    fillBlock({ title: 'LeetCode', end: '15:30' })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('status')).toHaveTextContent('Saved LeetCode, 2:00 – 3:30 PM.')

    fireEvent.click(screen.getByRole('button', { name: 'Edit LeetCode, 2:00 – 3:30 PM' }))
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByRole('status')).toHaveTextContent('Deleted LeetCode.')
    expect(screen.queryByRole('button', { name: /Edit LeetCode/ })).not.toBeInTheDocument()
  })

  it('plans each day separately, copies the day before, and jumps back to today', () => {
    openSchedule()
    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 9:00 AM' }))
    fillBlock({ title: 'Lecture' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    fireEvent.click(screen.getByRole('button', { name: 'Next day' }))
    expect(screen.getByText('Tomorrow')).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Edit Lecture/ })).not.toBeInTheDocument()
    expect(screen.getByText('Nothing planned. Click an hour below, or Add a block.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Copy today' }))
    expect(screen.getByRole('status')).toHaveTextContent('Copied 1 block.')
    expect(screen.getByRole('button', { name: 'Edit Lecture, 9:00 – 10:00 AM' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Copy today' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Today' }))
    expect(screen.queryByRole('button', { name: 'Today' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Lecture, 9:00 – 10:00 AM' })).toBeInTheDocument()
  })
})

describe('schedule checkmarks and the YouTube blocker', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  function savedPlanStatus() {
    return JSON.parse(localStorage.getItem('studyTracker.planStatus')!)
  }

  it('ticks a block off and keeps it ticked after a reload', () => {
    const { unmount } = openSchedule()
    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 1:00 PM' }))
    fillBlock({ title: 'CS 124 homework' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    const checkbox = screen.getByRole('checkbox', { name: 'Done: CS 124 homework, 1:00 – 2:00 PM' })
    expect(checkbox).not.toBeChecked()
    fireEvent.click(checkbox)
    expect(checkbox).toBeChecked()
    expect(screen.getByRole('status')).toHaveTextContent('Checked off CS 124 homework.')

    unmount()
    openSchedule()
    expect(screen.getByRole('checkbox', { name: 'Done: CS 124 homework, 1:00 – 2:00 PM' })).toBeChecked()
  })

  it('blocks YouTube for a block that ended unticked until it is ticked', () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 9, 25, 12, 0))
    openSchedule()
    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 9:00 AM' }))
    fillBlock({ title: 'Lecture' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    fireEvent.click(screen.getByRole('button', { name: 'Add a block at 3:00 PM' }))
    fillBlock({ title: 'LeetCode' })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))

    expect(screen.getByText('YouTube is blocked until you tick this block: Lecture.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Edit Lecture, 9:00 – 10:00 AM' })).toHaveTextContent('Missed')
    expect(savedPlanStatus()).toMatchObject({ hasPlan: true, done: false, remaining: ['Check off Lecture (9:00 – 10:00 AM)'] })
    expect(savedPlanStatus().deadlines).toEqual([
      { at: new Date(2026, 9, 25, 16, 0).getTime(), label: 'Check off LeetCode (3:00 – 4:00 PM)' },
    ])

    fireEvent.click(screen.getByRole('checkbox', { name: 'Done: Lecture, 9:00 – 10:00 AM' }))
    expect(screen.queryByText(/YouTube is blocked/)).not.toBeInTheDocument()
    expect(savedPlanStatus()).toMatchObject({ done: true, remaining: [] })
  })
})
