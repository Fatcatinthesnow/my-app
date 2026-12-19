import { describe, expect, it } from 'vitest'
import { nextQuestion, type GameMode, type Question, type QuestionKind } from './questions'
import { equals, parseAnswer } from './rational'

const MODES: GameMode[] = ['zetamac', 'fractions', 'percentages', 'decimals', 'big', 'combined']

function many(mode: GameMode, count = 2000): Question[] {
  const questions: Question[] = []
  let previous: Question | null = null
  for (let i = 0; i < count; i++) {
    previous = nextQuestion(mode, previous)
    questions.push(previous)
  }
  return questions
}

describe('nextQuestion', () => {
  it.each(MODES)('%s: typing the shown answer always counts as right', (mode) => {
    for (const question of many(mode)) {
      const typed = parseAnswer(question.answerText, question.format)
      expect(typed, `${question.prompt} = ${question.answerText}`).not.toBeNull()
      expect(equals(typed!, question.answer), question.prompt).toBe(true)
    }
  })

  it('never repeats the same question twice in a row', () => {
    const questions = many('big')
    for (let i = 1; i < questions.length; i++) {
      expect(questions[i].prompt).not.toBe(questions[i - 1].prompt)
    }
  })

  it('keeps Zetamac to its default ranges', () => {
    for (const { kind, prompt } of many('zetamac')) {
      const [a, b] = prompt.split(/ [+−×÷] /).map(Number)
      if (kind === 'addition') {
        expect([a, b].every((n) => n >= 2 && n <= 100)).toBe(true)
      } else if (kind === 'multiplication') {
        expect(a >= 2 && a <= 12 && b >= 2 && b <= 100).toBe(true)
      }
    }
  })

  it('answers percent and decimal questions to at most 2 decimal places, like prices', () => {
    for (const question of [...many('percentages'), ...many('decimals')]) {
      expect(100 % question.answer.den, question.prompt).toBe(0)
    }
  })

  it('never makes subtraction answers negative outside percent change', () => {
    for (const question of many('combined')) {
      if (question.kind !== 'percent-change') expect(question.answer.num, question.prompt).toBeGreaterThan(0)
    }
  })

  it('mixes every kind of question into Combined, but no longer asks decimal → fraction', () => {
    const kinds = new Set<QuestionKind>(many('combined', 5000).map((question) => question.kind))
    expect(kinds.size).toBe(19)
    expect(kinds.has('decimal-to-fraction')).toBe(false)
  })

  it('asks fraction-of questions that come out whole', () => {
    for (const question of many('fractions')) {
      if (question.kind === 'fraction-of') expect(question.answer.den, question.prompt).toBe(1)
    }
  })

  it('asks Optiver-style missing-number questions whose answer fills the blank', () => {
    const missing = many('decimals').filter((question) => question.kind === 'missing-number')
    expect(missing.length).toBeGreaterThan(0)
    for (const { prompt, answerText } of missing) {
      const [left, right] = prompt.replace('?', answerText).split(' = ')
      const [a, operator, b] = left.split(' ')
      const value = operator === '×' ? Number(a) * Number(b) : Number(a) / Number(b)
      expect(value, prompt).toBeCloseTo(Number(right), 9)
    }
  })
})
