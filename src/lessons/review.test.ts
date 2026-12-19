import { describe, expect, it } from 'vitest'
import { addMisses, applyReview, dueForReview, nextDueAt, type ReviewItem } from './review'
import type { ChoiceQuestion, NumberQuestion } from './tests'

const DAY = 24 * 60 * 60 * 1000
const NOW = 1_000 * DAY

const numberQuestion: NumberQuestion = {
  kind: 'number',
  topic: 'Derivatives',
  prompt: 'What is 2 + 2?',
  answer: { num: 4, den: 1 },
  explanation: 'It’s 4.',
}
const choiceQuestion: ChoiceQuestion = {
  kind: 'choice',
  topic: 'Big-O',
  prompt: 'Which is faster?',
  choices: ['O(n)', 'O(n²)'],
  correctIndex: 0,
  explanation: 'O(n) grows slower.',
}

function missed(): ReviewItem[] {
  return addMisses([], [numberQuestion, choiceQuestion], ['5', 1], NOW)
}

describe('addMisses', () => {
  it('adds only the wrong answers, due in 3 days', () => {
    const items = addMisses([], [numberQuestion, choiceQuestion], ['5', 0], NOW)
    expect(items).toEqual([{ question: numberQuestion, dueAt: NOW + 3 * DAY, timesRight: 0 }])
  })

  it('keeps one copy of a question missed twice, and restarts its wait', () => {
    const halfway = applyReview(missed(), [numberQuestion], ['4'], NOW + 3 * DAY)
    const items = addMisses(halfway, [numberQuestion], ['9'], NOW + 4 * DAY)
    const entries = items.filter((item) => item.question.prompt === numberQuestion.prompt)
    expect(entries).toEqual([{ question: numberQuestion, dueAt: NOW + 7 * DAY, timesRight: 0 }])
  })
})

describe('dueForReview', () => {
  it('waits the full 3 days', () => {
    expect(dueForReview(missed(), NOW + 3 * DAY - 1)).toEqual([])
    expect(dueForReview(missed(), NOW + 3 * DAY)).toHaveLength(2)
  })
})

describe('applyReview', () => {
  const dueDay = NOW + 3 * DAY

  it('brings a right answer back 7 days later, then clears it after a second right answer', () => {
    const once = applyReview(missed().slice(0, 1), [numberQuestion], ['4'], dueDay)
    expect(once).toEqual([{ question: numberQuestion, dueAt: dueDay + 7 * DAY, timesRight: 1 }])
    expect(applyReview(once, [numberQuestion], ['4'], dueDay + 7 * DAY)).toEqual([])
  })

  it('restarts the 3-day wait on a wrong answer, even after a right one', () => {
    const once = applyReview(missed().slice(0, 1), [numberQuestion], ['4'], dueDay)
    const later = dueDay + 7 * DAY
    expect(applyReview(once, [numberQuestion], ['1'], later)).toEqual([
      { question: numberQuestion, dueAt: later + 3 * DAY, timesRight: 0 },
    ])
  })

  it('leaves questions that weren’t in the review alone', () => {
    const items = missed()
    const after = applyReview(items, [numberQuestion], ['1'], dueDay)
    expect(after.find((item) => item.question.prompt === choiceQuestion.prompt)).toEqual(items[1])
  })
})

describe('nextDueAt', () => {
  it('is the soonest due time, or null with an empty pile', () => {
    const later = applyReview(missed(), [numberQuestion], ['4'], NOW + 3 * DAY)
    expect(nextDueAt(later)).toBe(NOW + 3 * DAY)
    expect(nextDueAt([])).toBeNull()
  })
})
