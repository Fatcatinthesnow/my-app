import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'

const NOW = new Date(2026, 9, 11, 12).getTime()

function renderMentalMath() {
  window.history.replaceState(null, '', '#/practice/mental-math')
  return render(<App />)
}

function letTimePass(ms: number) {
  act(() => {
    vi.advanceTimersByTime(ms)
  })
}

/** Solves a Zetamac question like "47 + 38" or "564 ÷ 12". */
function solve(prompt: string): number {
  const [a, operator, b] = prompt.split(' ')
  const [x, y] = [Number(a), Number(b)]
  return { '+': x + y, '−': x - y, '×': x * y, '÷': x / y }[operator]!
}

/** Answers the question on screen after `seconds`, typing one character at a time like a person. */
function answerAfter(seconds: number) {
  letTimePass(seconds * 1000)
  const answer = String(solve(screen.getByTestId('math-prompt').textContent!))
  for (let length = 1; length <= answer.length; length++) {
    fireEvent.change(screen.getByLabelText('Answer'), { target: { value: answer.slice(0, length) } })
  }
}

function choose(groupName: string, optionName: RegExp | string) {
  fireEvent.click(within(screen.getByRole('group', { name: groupName })).getByRole('button', { name: optionName }))
}

describe('mental math', () => {
  beforeEach(() => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  it('plays a 30-second Zetamac game and shows the score, a new best, and each question’s time', () => {
    renderMentalMath()
    choose('Mode', /^Zetamac/)
    choose('Length', '30s')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    expect(screen.getByTestId('math-clock')).toHaveTextContent('0:30')

    const firstPrompt = screen.getByTestId('math-prompt').textContent
    answerAfter(2)
    expect(screen.getByTestId('math-score')).toHaveTextContent('1')
    expect(screen.getByTestId('math-prompt').textContent).not.toBe(firstPrompt)
    expect(screen.getByLabelText('Answer')).toHaveValue('')

    answerAfter(5)
    answerAfter(1)
    letTimePass(30_000)

    expect(screen.getByTestId('final-score')).toHaveTextContent('3')
    expect(screen.getByText('Practice round: bests are kept for 2-minute games.')).toBeInTheDocument()
    const times = screen.getAllByRole('row').map((row) => row.textContent)
    expect(times.some((text) => text?.includes(firstPrompt!) && text.endsWith('2.0s'))).toBe(true)
    expect(screen.getByText(/\(time ran out\)/)).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Slowest first' }))
    const firstQuestionRow = within(screen.getAllByRole('table')[1]).getAllByRole('row')[1]
    expect(firstQuestionRow).toHaveTextContent('(time ran out)')
  })

  it('beats the 2-minute best on a better game, ignores other lengths, and keeps it after a reload', () => {
    const { unmount } = renderMentalMath()
    choose('Length', '2 min')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    answerAfter(1)
    letTimePass(120_000)
    expect(screen.getByText('Your first 2-minute game in this mode: it’s your best so far.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Play again' }))
    answerAfter(1)
    answerAfter(1)
    letTimePass(120_000)
    expect(screen.getByText('New best! Up from 1.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Change mode' }))
    choose('Length', '30s')
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    answerAfter(1)
    answerAfter(1)
    answerAfter(1)
    letTimePass(30_000)
    expect(screen.getByText('Practice round: bests are kept for 2-minute games (yours is 2).')).toBeInTheDocument()

    unmount()
    renderMentalMath()
    expect(within(screen.getByRole('button', { name: /^Zetamac/ })).getByText('2-min best 2')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '30s' })).toHaveAttribute('aria-pressed', 'true')
  })

  it('explains each mode behind its (i) button', () => {
    renderMentalMath()
    fireEvent.click(screen.getByRole('button', { name: 'About Decimals' }))
    const dialog = screen.getByRole('dialog', { name: 'Decimals' })
    expect(within(dialog).getByText(/^Missing numbers: 66 × \? = 138\.6/)).toBeInTheDocument()
    expect(within(dialog).getByRole('button', { name: 'Close' })).toHaveFocus()

    fireEvent.keyDown(document, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'About Decimals' })).toHaveFocus()
  })

  it('quits without saving', () => {
    renderMentalMath()
    fireEvent.click(screen.getByRole('button', { name: 'Start' }))
    answerAfter(1)
    fireEvent.click(screen.getByRole('button', { name: 'Quit without saving' }))
    expect(within(screen.getByRole('button', { name: /^Zetamac/ })).getByText('No 2-min best yet')).toBeInTheDocument()
  })

  it('charts scores in Statistics, filtered by range, with each game’s breakdown', () => {
    const DAY = 24 * 60 * 60 * 1000
    const game = (score: number, daysAgo: number) => ({
      id: `game-${score}`,
      mode: 'fractions',
      durationSeconds: 60,
      score,
      playedAt: NOW - daysAgo * DAY,
      questions: [{ kind: 'fraction-to-decimal', prompt: '7/8 as a decimal', answerText: '0.875', ms: 4200, answered: true }],
    })
    localStorage.setItem('studyTracker.mentalMathGames', JSON.stringify([game(12, 40), game(18, 3), game(21, 0.2)]))
    localStorage.setItem('studyTracker.mentalMathSettings', JSON.stringify({ mode: 'fractions', durationSeconds: 60 }))
    renderMentalMath()

    fireEvent.click(screen.getByRole('button', { name: 'Statistics' }))
    const scores = screen.getByRole('region', { name: 'Fractions · 1 min scores' })
    expect(within(scores).getByRole('img', { name: /Scores of 3 games/ })).toBeInTheDocument()
    expect(within(scores).getByText('Best').nextSibling).toHaveTextContent('21')

    choose('Time range', 'W')
    expect(within(scores).getByRole('img', { name: /Scores of 2 games/ })).toBeInTheDocument()
    choose('Time range', 'D')
    expect(within(scores).getByRole('img', { name: /Scores of 1 game\./ })).toBeInTheDocument()

    fireEvent.click(screen.getAllByRole('button', { expanded: false })[0])
    expect(screen.getByText('7/8 as a decimal')).toBeInTheDocument()
    expect(screen.getAllByText('4.2s').length).toBeGreaterThan(0)

    choose('Game length', '8 min')
    expect(screen.getByText('No Fractions · 8 min games in the last day. Try a longer range.')).toBeInTheDocument()
  })
})
