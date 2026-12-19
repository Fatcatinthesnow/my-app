import { act, fireEvent, render, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { PUZZLE_INDEX } from './quant/puzzleIndex'
import { loadRoadmapChecks, saveMentalMathGames, savePuzzleProgress } from './storage'

function goTo(hash: string) {
  act(() => {
    window.history.replaceState(null, '', hash)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

describe('quant roadmap', () => {
  beforeEach(() => {
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
  })

  it('fills in goals on the map from saved Zetamac games and brainteasers', () => {
    saveMentalMathGames([{ id: 'a', mode: 'zetamac', durationSeconds: 120, score: 34, playedAt: 0, questions: [] }])
    savePuzzleProgress(Object.fromEntries(PUZZLE_INDEX.slice(0, 12).map((puzzle) => [puzzle.id, 'understood'])))
    render(<App />)
    goTo('#/career/roadmap')

    expect(screen.getByText('Stage 1')).toBeInTheDocument()
    expect(screen.getByText('You are here')).toBeInTheDocument()
    const zetamac30 = 'Zetamac best of 30+ in a 2-minute game: 30 of 30, done'
    expect(screen.getByRole('button', { name: zetamac30 })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '15 brainteasers understood: 12 of 15' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: /^Zetamac best of 45\+/ }))
    const details = screen.getByRole('dialog', { name: 'Zetamac best of 45+ in a 2-minute game' })
    expect(within(details).getByText('34 / 45')).toBeInTheDocument()
    const practiceLink = within(details).getByRole('link', { name: 'Mental math →' })
    expect(practiceLink).toHaveAttribute('href', '#/practice/mental-math')

    fireEvent.click(within(details).getByRole('button', { name: 'Close' }))
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('keeps a ticked goal after leaving the tab', () => {
    render(<App />)
    goTo('#/career/roadmap')
    fireEvent.click(screen.getByRole('button', { name: /^Finish a one-page resume/ }))
    fireEvent.click(within(screen.getByRole('dialog')).getByRole('checkbox', { name: 'Done' }))
    expect(loadRoadmapChecks()).toEqual({ resume: true })

    goTo('#/practice/brainteasers')
    goTo('#/career/roadmap')
    expect(screen.getByRole('button', { name: 'Finish a one-page resume: 1 of 1, done' })).toBeInTheDocument()
  })
})
