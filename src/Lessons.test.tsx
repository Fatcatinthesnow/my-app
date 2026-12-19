import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { BOOKS } from './lessons/books'
import { loadReviewItems, loadSkillMastery, saveSkillMastery } from './storage'

/** Predictable Math level 1 questions: each says its own answer ("Type 7"). */
vi.mock('./lessons/mathLevel1', async (importOriginal) => {
  let next = 1
  const maker = () => {
    const n = next++
    return { kind: 'number', topic: '', prompt: `Type ${n}`, answer: { num: n, den: 1 }, explanation: `It’s ${n}.` }
  }
  const pool = { generated: [maker, maker, maker, maker, maker], written: [] }
  // The real lessons stay; only the questions are replaced.
  const actual = await importOriginal<typeof import('./lessons/mathLevel1')>()
  return { ...actual, ALGEBRA_POOL: pool, EXPONENT_LOG_POOL: pool, DERIVATIVE_POOL: pool, SERIES_POOL: pool }
})

function goTo(hash: string) {
  act(() => {
    window.history.replaceState(null, '', hash)
    window.dispatchEvent(new HashChangeEvent('hashchange'))
  })
}

/** Answers every question in the quiz or test on screen, getting the first `rightCount` right. */
function answerAll(total: number, rightCount: number) {
  for (let index = 0; index < total; index++) {
    expect(screen.getByText(`Question ${index + 1} of ${total}`)).toBeInTheDocument()
    const answer = Number(screen.getByText(/^Type \d+$/).textContent!.slice(5))
    fireEvent.change(screen.getByRole('textbox'), { target: { value: String(index < rightCount ? answer : 0) } })
    fireEvent.click(screen.getByRole('button', { name: index < total - 1 ? 'Next' : 'Finish' }))
  }
}

/** Mastery with the first `count` skills of the library at 100 points. */
function masteredSkills(count: number) {
  const ids = BOOKS.flatMap((book) => book.levels.flatMap((level) => level.skills.map((skill) => skill.id)))
  return Object.fromEntries(ids.slice(0, count).map((id) => [id, 100]))
}

function skillNode(name: string) {
  return screen.getByRole('link', { name: new RegExp(`^${name}(, essential)?:`) })
}

describe('quant library', () => {
  it('shows four books, and a book opens to its skill tree', () => {
    render(<App />)
    goTo('#/practice/lessons')
    for (const name of ['Mathematics', 'Probability & Statistics', 'Computer Science', 'Markets']) {
      expect(screen.getByRole('link', { name: `${name}: 0 of 16 skills mastered` })).toBeInTheDocument()
    }
    expect(screen.getByText(/of 64 skills mastered/)).toBeInTheDocument()

    goTo('#/practice/lessons/markets')
    expect(screen.getByRole('heading', { name: 'Markets' })).toBeInTheDocument()
    expect(screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)).toEqual([
      'Market mechanics',
      'Trading',
      'Options',
      'The desk',
    ])
    expect(skillNode('Order book & spread')).toHaveAccessibleName('Order book & spread, essential: 0 of 100 mastery points')
    expect(skillNode('Volatility trading')).toHaveAccessibleName('Volatility trading: 0 of 100 mastery points')
  })

  it('shows each book’s progress on its card', () => {
    saveSkillMastery(masteredSkills(16))
    render(<App />)
    goTo('#/practice/lessons')
    expect(screen.getByRole('link', { name: 'Mathematics: 16 of 16 skills mastered' })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Markets: 0 of 16 skills mastered' })).toBeInTheDocument()
    expect(screen.getByText('16 / 16 mastered')).toBeInTheDocument()
  })

  it('earns 10 mastery points per right answer in a skill quiz', async () => {
    render(<App />)
    goTo('#/practice/lessons/math/algebra')
    const dialog = screen.getByRole('dialog', { name: 'Algebra & functions' })
    expect(dialog).toHaveTextContent('Solve linear equations')
    fireEvent.click(within(dialog).getByRole('button', { name: 'Start quiz' }))

    answerAll(4, 3)
    expect(screen.getByRole('heading', { name: '+30 mastery points' })).toBeInTheDocument()
    expect(screen.getAllByText('✗ Wrong')).toHaveLength(1)

    fireEvent.click(screen.getByRole('button', { name: 'Back to the tree' }))
    expect(skillNode('Algebra & functions')).toHaveAccessibleName('Algebra & functions: 30 of 100 mastery points')
    // Going back closes the skill's card by changing the address, which lands a moment later.
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('completes a level when its last skill is mastered', () => {
    saveSkillMastery({ algebra: 100, 'exponents-logs': 100, derivatives: 100, 'sequences-series': 90 })
    render(<App />)
    goTo('#/practice/lessons/math/sequences-series')
    fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))
    answerAll(4, 1)
    expect(screen.getByText('Sequences & series is mastered! Level 1 is complete.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back to the tree' }))
    expect(screen.getAllByText('Complete')).toHaveLength(1)
  })

  it('warns before a proficiency exam and lets you back out', () => {
    render(<App />)
    goTo('#/practice/lessons/math')
    fireEvent.click(within(screen.getByRole('region', { name: 'Foundations' })).getByRole('button', { name: 'Proficiency' }))
    const warning = screen.getByRole('alertdialog', { name: 'Level 1: Foundations' })
    expect(warning).toHaveTextContent('No going back')
    expect(warning).toHaveTextContent('18 right (90%)')
    expect(within(warning).getByRole('button', { name: 'Cancel' })).toHaveFocus()

    fireEvent.click(within(warning).getByRole('button', { name: 'Cancel' }))
    expect(screen.queryByRole('alertdialog')).not.toBeInTheDocument()
    expect(screen.queryByText(/Question 1 of/)).not.toBeInTheDocument()
  })

  it('completes a level with a proficiency exam, without adding mastery points', () => {
    render(<App />)
    goTo('#/practice/lessons/math')
    fireEvent.click(within(screen.getByRole('region', { name: 'Foundations' })).getByRole('button', { name: 'Proficiency' }))
    fireEvent.click(screen.getByRole('button', { name: 'Begin exam' }))
    answerAll(20, 17)
    expect(screen.getByRole('heading', { name: 'Not passed yet' })).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Retake with new questions' }))
    answerAll(20, 18)
    expect(screen.getByRole('heading', { name: 'Passed the level 1 proficiency exam' })).toBeInTheDocument()
    expect(screen.getByText('Level 1 is complete.')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Back to the tree' }))
    expect(screen.getAllByText('Complete')).toHaveLength(1)
    expect(skillNode('Algebra & functions')).toHaveAccessibleName('Algebra & functions: 0 of 100 mastery points')
  })

  it('opens every level from the start, so any skill’s quiz can be taken', () => {
    render(<App />)
    goTo('#/practice/lessons/probability')
    expect(screen.queryByText('Locked')).not.toBeInTheDocument()
    expect(skillNode('Volatility models')).toHaveAccessibleName('Volatility models: 0 of 100 mastery points')
    expect(screen.getAllByRole('button', { name: 'Proficiency' })).toHaveLength(4)

    goTo('#/practice/lessons/probability/martingales')
    expect(screen.getByRole('dialog')).not.toHaveTextContent('Locked')
    fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument()
    expect(screen.getByText('Martingales & optional stopping quiz')).toBeInTheDocument()
  })

  it('closes a skill with Escape', () => {
    render(<App />)
    goTo('#/practice/lessons/math/integration')
    expect(screen.getByRole('dialog', { name: 'Integration' })).toBeInTheDocument()
    fireEvent.keyDown(document, { key: 'Escape' })
    expect(window.location.hash).toBe('#/practice/lessons/math')
  })

  it('teaches a skill with a lesson before its quiz', () => {
    render(<App />)
    goTo('#/practice/lessons/probability/conditional-bayes')
    fireEvent.click(screen.getByRole('button', { name: 'Read lesson' }))

    const lesson = screen.getByRole('article', { name: 'Conditional probability & Bayes' })
    for (const heading of ['Key idea', 'Worked example', 'Common trap']) {
      expect(within(lesson).getByRole('heading', { name: heading })).toBeInTheDocument()
    }
    expect(lesson).toHaveTextContent('Machine A makes 60%')
    expect(lesson).not.toHaveTextContent('Answer:')
    // Formulas are drawn as math, with P(A | B) = P(A and B)/P(B) as a stacked fraction.
    expect(within(lesson).getByRole('group', { name: 'Formulas' }).querySelectorAll('math mfrac')).toHaveLength(2)

    // Each click reveals one step; the answer shows only after the last.
    fireEvent.click(screen.getByRole('button', { name: 'Show step 1 of 5' }))
    expect(within(lesson).getAllByRole('listitem').filter((item) => item.closest('ol'))).toHaveLength(1)
    for (let step = 2; step <= 5; step++) {
      fireEvent.click(screen.getByRole('button', { name: `Show step ${step} of 5` }))
    }
    const answer = within(lesson).getByText('Answer:').parentElement!
    expect(answer).toHaveTextContent('or 62.5%')
    expect(answer.querySelector('mfrac')).not.toBeNull()
    // The comma after 5/8 can't wrap onto a line of its own.
    const fractionAndComma = answer.querySelector('.lesson-nowrap')!
    expect(fractionAndComma.querySelector('mfrac')).not.toBeNull()
    expect(fractionAndComma).toHaveTextContent(/,$/)
    expect(screen.queryByRole('button', { name: /^Show step/ })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))
    expect(screen.getByText('Question 1 of 4')).toBeInTheDocument()
    expect(screen.getByText('Conditional probability & Bayes quiz')).toBeInTheDocument()
  })

  it('goes back from a lesson to its skill', () => {
    render(<App />)
    goTo('#/practice/lessons/probability/conditional-bayes')
    fireEvent.click(screen.getByRole('button', { name: 'Read lesson' }))
    fireEvent.click(screen.getByRole('button', { name: '← Back to the skill' }))
    expect(screen.getByRole('dialog', { name: 'Conditional probability & Bayes' })).toBeInTheDocument()
  })

  it('stars the skills quant trading interviews lean on most, and says so in their dialog', () => {
    render(<App />)
    goTo('#/practice/lessons/probability')
    expect(screen.getByText(/the 6 skills here that quant trading interviews lean on most/)).toBeInTheDocument()
    expect(skillNode('Expected value')).toHaveAccessibleName('Expected value, essential: 0 of 100 mastery points')
    expect(skillNode('Estimation')).toHaveAccessibleName('Estimation: 0 of 100 mastery points')

    goTo('#/practice/lessons/probability/expected-value')
    const dialog = screen.getByRole('dialog', { name: 'Expected value' })
    expect(within(dialog).getByText('Essential for quant trading interviews')).toBeInTheDocument()
    goTo('#/practice/lessons/probability/estimation')
    expect(screen.queryByText('Essential for quant trading interviews')).not.toBeInTheDocument()
  })

  describe('review of missed questions', () => {
    const DAY = 24 * 60 * 60 * 1000
    const START = new Date(2026, 10, 3, 12).getTime()

    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(START)
    })
    afterEach(() => vi.useRealTimers())

    /** Takes the Derivatives quiz, missing all but the first `rightCount`, and returns to the library. */
    function takeQuiz(rightCount: number) {
      goTo('#/practice/lessons/math/derivatives')
      fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))
      answerAll(4, rightCount)
      goTo('#/practice/lessons')
    }

    /** Reloads the app on a later day and opens the library. */
    function reopenAt(time: number, unmount: () => void) {
      unmount()
      vi.setSystemTime(time)
      const app = render(<App />)
      goTo('#/practice/lessons')
      return app
    }

    function answerReview(total: number, right: boolean) {
      fireEvent.click(screen.getByRole('button', { name: 'Start review' }))
      for (let index = 0; index < total; index++) {
        const answer = Number(screen.getByText(/^Type \d+$/).textContent!.slice(5))
        fireEvent.change(screen.getByRole('textbox'), { target: { value: String(right ? answer : 0) } })
        fireEvent.click(screen.getByRole('button', { name: index < total - 1 ? 'Next' : 'Finish' }))
      }
    }

    it('shows nothing before anything is missed', () => {
      render(<App />)
      goTo('#/practice/lessons')
      expect(screen.queryByRole('heading', { name: 'Review' })).not.toBeInTheDocument()
    })

    it('holds a missed question for 3 days, and survives a reload', () => {
      const first = render(<App />)
      takeQuiz(3)
      expect(screen.getByText(/1 question waiting/)).toBeInTheDocument()
      expect(screen.queryByRole('button', { name: 'Start review' })).not.toBeInTheDocument()

      const early = reopenAt(START + 2 * DAY, first.unmount)
      expect(screen.getByText(/1 question waiting/)).toBeInTheDocument()

      reopenAt(START + 3 * DAY, early.unmount)
      expect(screen.getByText('1 question')).toBeInTheDocument()
      expect(screen.getByText(/due for review/)).toBeInTheDocument()
    })

    it('clears a question after two right answers, without changing mastery', () => {
      const first = render(<App />)
      takeQuiz(3)
      const mastery = loadSkillMastery()

      const second = reopenAt(START + 3 * DAY, first.unmount)
      answerReview(1, true)
      expect(screen.getByRole('heading', { name: 'Review finished' })).toBeInTheDocument()
      expect(screen.getByRole('button', { name: 'Back to the library' })).toBeInTheDocument()
      expect(screen.getByText(/Your answer/)).toBeInTheDocument()
      fireEvent.click(screen.getByRole('button', { name: 'Back to the library' }))
      expect(screen.getByText(/1 question waiting/)).toBeInTheDocument()

      reopenAt(START + 10 * DAY, second.unmount)
      answerReview(1, true)
      fireEvent.click(screen.getByRole('button', { name: 'Back to the library' }))
      expect(screen.queryByRole('heading', { name: 'Review' })).not.toBeInTheDocument()
      expect(loadSkillMastery()).toEqual(mastery)
    })

    it('brings a question back in 3 days after a wrong answer', () => {
      const first = render(<App />)
      takeQuiz(3)
      reopenAt(START + 3 * DAY, first.unmount)
      answerReview(1, false)
      fireEvent.click(screen.getByRole('button', { name: 'Back to the library' }))
      expect(screen.getByText(/1 question waiting/)).toBeInTheDocument()
      expect(loadReviewItems()[0].dueAt).toBe(START + 6 * DAY)
    })

    it('also collects misses from a proficiency exam', () => {
      render(<App />)
      goTo('#/practice/lessons/math')
      fireEvent.click(screen.getAllByRole('button', { name: 'Proficiency' })[0])
      fireEvent.click(screen.getByRole('button', { name: 'Begin exam' }))
      answerAll(20, 19)
      expect(loadReviewItems()).toHaveLength(1)
    })
  })

  it('keeps mastery points after a reload', () => {
    const { unmount } = render(<App />)
    goTo('#/practice/lessons/math/derivatives')
    fireEvent.click(screen.getByRole('button', { name: 'Start quiz' }))
    answerAll(4, 4)
    unmount()

    render(<App />)
    goTo('#/practice/lessons/math')
    expect(skillNode('Derivatives')).toHaveAccessibleName('Derivatives: 40 of 100 mastery points')
  })
})
