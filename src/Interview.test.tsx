import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'

function openInterview() {
  window.location.hash = '#/career/interview'
  return render(<App />)
}

const reply = (scores: number[]) =>
  'Here is my feedback.\n\n```json\n' +
  JSON.stringify({
    scores: scores.map((score, index) => ({ question: index + 1, score, feedback: `Feedback ${index + 1}.` })),
    summary: 'Keep practicing.',
  }) +
  '\n```'

function answerAllQuestions() {
  for (let i = 1; i <= 3; i++) {
    expect(screen.getByRole('heading', { name: new RegExp(`Question ${i} of 3`) })).toBeInTheDocument()
    fireEvent.change(screen.getByLabelText('Your answer'), { target: { value: `My answer ${i}` } })
    fireEvent.click(screen.getByRole('button', { name: i < 3 ? 'Next question' : 'Finish interview' }))
  }
}

afterEach(() => {
  vi.restoreAllMocks()
})

describe('Mock interview screen', () => {
  it('is a Quant subtab and starts with no past interviews', () => {
    openInterview()
    expect(screen.getByRole('link', { name: 'Interview', current: 'page' })).toBeInTheDocument()
    expect(screen.getByText(/No interviews yet/)).toBeInTheDocument()
  })

  it('runs a technical interview, copies it for Claude, and saves the pasted scores in the history', async () => {
    const writeText = vi.fn().mockResolvedValue(undefined)
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true })
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    const { unmount } = openInterview()

    fireEvent.click(screen.getByRole('button', { name: 'Technical' }))
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))
    expect(screen.getByRole('heading', { name: 'Question 1 of 3 · Technical' })).toBeInTheDocument()
    answerAllQuestions()

    fireEvent.click(screen.getByRole('button', { name: 'Copy for Claude' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Copied.')
    const copied = writeText.mock.calls[0][0] as string
    expect(copied).toContain('My answer (0 s): My answer 1')
    expect(copied).toContain('My answer (0 s): My answer 3')
    expect(open).toHaveBeenCalledWith('https://claude.ai/new', '_blank', 'noopener,noreferrer')

    fireEvent.change(screen.getByLabelText('Paste Claude’s whole reply'), { target: { value: reply([3, 4, 4]) } })
    fireEvent.click(screen.getByRole('button', { name: 'Save scores' }))
    expect(screen.getByRole('status')).toHaveTextContent('Scores saved: 3.7 / 5 on average.')
    const history = within(screen.getByRole('list', { name: 'Past interviews' }))
    expect(history.getByText('Technical interview')).toBeInTheDocument()
    expect(history.getByText('3.7 / 5')).toBeInTheDocument()
    expect(history.getByText('Feedback 2.')).toBeInTheDocument()

    // The just-scored interview opens; Fold all folds it back to its one-line summary.
    const record = screen.getByText('Technical interview').closest('details')!
    expect(record.open).toBe(true)
    fireEvent.click(screen.getByRole('button', { name: 'Fold all' }))
    expect(record.open).toBe(false)
    expect(screen.queryByRole('button', { name: 'Fold all' })).not.toBeInTheDocument()

    unmount()
    openInterview()
    expect(screen.getByText('3.7 / 5')).toBeInTheDocument()
  })

  it('rejects a reply without scores, and keeps an interview scored later as Not scored', () => {
    openInterview()
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))
    answerAllQuestions()

    fireEvent.change(screen.getByLabelText('Paste Claude’s whole reply'), { target: { value: 'Great job!' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save scores' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Couldn’t find the scores')

    fireEvent.click(screen.getByRole('button', { name: 'Score later' }))
    expect(screen.getByText('Mixed interview')).toBeInTheDocument()
    expect(screen.getByText('Not scored')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Score with Claude' }))
    fireEvent.change(screen.getByLabelText('Paste Claude’s whole reply'), { target: { value: reply([5, 5, 4]) } })
    fireEvent.click(screen.getByRole('button', { name: 'Save scores' }))
    expect(screen.getByText('4.7 / 5')).toBeInTheDocument()
  })

  it('discards an interview after confirming Quit', () => {
    openInterview()
    fireEvent.click(screen.getByRole('button', { name: 'Start interview' }))
    fireEvent.click(screen.getByRole('button', { name: 'Quit' }))
    fireEvent.click(screen.getByRole('button', { name: 'Discard' }))
    expect(screen.getByRole('button', { name: 'Start interview' })).toBeInTheDocument()
    expect(screen.getByText(/No interviews yet/)).toBeInTheDocument()
  })
})
