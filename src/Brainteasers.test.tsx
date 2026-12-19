import { fireEvent, render, screen, within } from '@testing-library/react'
import { afterEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { PUZZLE_INDEX } from './quant/puzzleIndex'
import { savePuzzleProgress } from './storage'

const MONTY_HALL_HTML =
  '<h2>Question</h2><p>Should you switch doors?</p><h2>Hint</h2><p>The host knows.</p><h2>Answer</h2><p>Two thirds</p><h2>Solution</h2><p>Because the host knows.</p>'

function renderScreen(hash: string) {
  window.history.replaceState(null, '', hash)
  return render(<App />)
}

function puzzleRows() {
  return within(screen.getByRole('region', { name: 'Puzzles' })).getAllByRole('listitem')
}

function mockBrainstellar(response: () => Promise<Response>) {
  const fetchMock = vi.fn(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

describe('brainteasers screen', () => {
  it('lists every puzzle and filters by difficulty and category', () => {
    renderScreen('#/practice/brainteasers')
    expect(screen.getByText(/of 101 understood/)).toBeInTheDocument()
    expect(puzzleRows()).toHaveLength(101)

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by difficulty' }), { target: { value: 'hard' } })
    const hardCount = PUZZLE_INDEX.filter((puzzle) => puzzle.difficulty === 'hard').length
    expect(puzzleRows()).toHaveLength(hardCount)
    expect(screen.getByText(`${hardCount} puzzles`)).toBeInTheDocument()

    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by category' }), { target: { value: 'general' } })
    const hardGeneral = PUZZLE_INDEX.filter((puzzle) => puzzle.difficulty === 'hard' && puzzle.category === 'general')
    expect(puzzleRows().map((row) => row.textContent)).toEqual(hardGeneral.map((puzzle) => expect.stringContaining(puzzle.title)))
  })

  it('shows a way back when no puzzle matches the filters', () => {
    renderScreen('#/practice/brainteasers')
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by difficulty' }), { target: { value: 'deadly' } })
    fireEvent.change(screen.getByRole('combobox', { name: 'Filter by category' }), { target: { value: 'general' } })
    expect(screen.getByText('No puzzles match these filters.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Show all puzzles' }))
    expect(puzzleRows()).toHaveLength(101)
  })

  it('keeps a puzzle marked understood after a reload', () => {
    const { unmount } = renderScreen('#/practice/brainteasers')
    const toggle = screen.getByRole('button', { name: /^Monty Hall Problem: Not tried/ })
    fireEvent.click(toggle)
    fireEvent.click(screen.getByRole('button', { name: /^Monty Hall Problem: Attempted/ }))
    expect(screen.getByText(/of 101 understood/)).toHaveTextContent('1 of 101 understood')

    unmount()
    renderScreen('#/practice/brainteasers')
    expect(screen.getByRole('button', { name: /^Monty Hall Problem: Understood/ })).toBeInTheDocument()
  })

  it('opens a random puzzle you haven’t understood yet', async () => {
    const allButOne = Object.fromEntries(
      PUZZLE_INDEX.filter((puzzle) => puzzle.id !== 14).map((puzzle) => [puzzle.id, 'understood' as const]),
    )
    savePuzzleProgress(allButOne)
    mockBrainstellar(() => new Promise(() => {}))
    // jsdom can't scroll; the app scrolls to the top when the puzzle opens.
    vi.spyOn(window, 'scrollTo').mockImplementation(() => {})
    renderScreen('#/practice/brainteasers')

    fireEvent.click(screen.getByRole('button', { name: 'Random puzzle' }))
    expect(window.location.hash).toBe('#/practice/brainteasers/14')
    expect(await screen.findByRole('heading', { name: 'Monty Hall Problem' })).toBeInTheDocument()
  })

  it('turns off Random once every puzzle is understood', () => {
    savePuzzleProgress(Object.fromEntries(PUZZLE_INDEX.map((puzzle) => [puzzle.id, 'understood' as const])))
    renderScreen('#/practice/brainteasers')
    expect(screen.getByRole('button', { name: 'Random puzzle' })).toBeDisabled()
    expect(screen.getByText('You’ve understood every puzzle!')).toBeInTheDocument()
  })

  it('loads a puzzle from Brainstellar and keeps the answer hidden until opened', async () => {
    const fetchMock = mockBrainstellar(async () =>
      Response.json({ result: { data: { markdownRemark: { html: MONTY_HALL_HTML } } } }),
    )
    renderScreen('#/practice/brainteasers/14')
    expect(screen.getByRole('heading', { name: 'Monty Hall Problem' })).toBeInTheDocument()
    expect(screen.getByText('Loading puzzle from Brainstellar…')).toBeInTheDocument()

    expect(await screen.findByText('Should you switch doors?')).toBeInTheDocument()
    expect(fetchMock).toHaveBeenCalledWith('https://brainstellar.com/page-data/puzzles/14/page-data.json', expect.anything())
    expect(screen.getByText('Two thirds')).not.toBeVisible()

    fireEvent.click(screen.getByText('Answer'))
    expect(screen.getByText('Two thirds')).toBeVisible()

    fireEvent.click(screen.getByRole('button', { name: /Understood/ }))
    expect(screen.getByRole('button', { name: /Understood/ })).toHaveAttribute('aria-pressed', 'true')
  })

  it('explains a failed load and can try again', async () => {
    const fetchMock = mockBrainstellar(async () => new Response('', { status: 503 }))
    renderScreen('#/practice/brainteasers/1')
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t load this puzzle from Brainstellar.')

    fetchMock.mockImplementation(async () =>
      Response.json({ result: { data: { markdownRemark: { html: MONTY_HALL_HTML } } } }),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))
    expect(await screen.findByText('Should you switch doors?')).toBeInTheDocument()
  })
})
