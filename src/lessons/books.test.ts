import { describe, expect, it } from 'vitest'
import { randomInt } from '../mentalMath/questions'
import { rational } from '../mentalMath/rational'
import {
  addMastery,
  BOOKS,
  buildLevelTest,
  buildQuiz,
  findBook,
  levelState,
  SKILL_COUNT,
  type Mastery,
  type TestAttempt,
} from './books'
import { isComplete, isCorrect, scoreByTopic, type TestQuestion } from './tests'

const half: TestQuestion = { kind: 'number', topic: 'Fractions', prompt: '1 ÷ 2', answer: rational(1, 2), explanation: '' }
const choice: TestQuestion = {
  kind: 'choice',
  topic: 'Logs',
  prompt: 'log(ab)',
  choices: ['log a · log b', 'log a + log b'],
  correctIndex: 1,
  explanation: '',
}
const math = findBook('math')!
const LEVEL_1_SKILLS = ['algebra', 'exponents-logs', 'derivatives', 'sequences-series']

function masteredAll(skillIds: string[]): Mastery {
  return Object.fromEntries(skillIds.map((id) => [id, 100]))
}

function attempt(level: number, score: number): TestAttempt {
  return { trackId: 'math', level, score, total: 20, finishedAt: 0 }
}

describe('grading', () => {
  it('accepts any exact way of writing the answer', () => {
    expect(isCorrect(half, '1/2')).toBe(true)
    expect(isCorrect(half, '0.5')).toBe(true)
    expect(isCorrect(half, ' 2/4 ')).toBe(true)
    expect(isCorrect(half, '0.50001')).toBe(false)
    expect(isCorrect(half, 'one half')).toBe(false)
  })

  it('only lets a readable answer be submitted', () => {
    expect(isComplete(half, null)).toBe(false)
    expect(isComplete(half, '')).toBe(false)
    expect(isComplete(half, '3/')).toBe(false)
    expect(isComplete(half, '-3/4')).toBe(true)
    expect(isComplete(choice, 0)).toBe(true)
  })

  it('marks the chosen option and totals each topic', () => {
    expect(isCorrect(choice, 1)).toBe(true)
    expect(isCorrect(choice, 0)).toBe(false)
    expect(scoreByTopic([half, choice, half], ['1/2', 0, '2'])).toEqual([
      { topic: 'Fractions', correct: 1, total: 2 },
      { topic: 'Logs', correct: 0, total: 1 },
    ])
  })
})

describe('the library', () => {
  it('has four books of four levels with four skills each, all with different ids', () => {
    expect(BOOKS).toHaveLength(4)
    for (const book of BOOKS) {
      expect(book.levels).toHaveLength(4)
      for (const level of book.levels) expect(level.skills).toHaveLength(4)
    }
    const ids = BOOKS.flatMap((book) => book.levels.flatMap((level) => level.skills.map((skill) => skill.id)))
    expect(new Set(ids).size).toBe(SKILL_COUNT)
    expect(SKILL_COUNT).toBe(64)
  })

  it('builds a 4-question quiz and a 20-question test with 5 from each skill', () => {
    const algebra = math.levels[0].skills[0]
    const quiz = buildQuiz(algebra, randomInt)
    expect(quiz).toHaveLength(4)
    expect(new Set(quiz.map((question) => question.prompt)).size).toBe(4)
    expect(quiz.every((question) => question.topic === 'Algebra & functions')).toBe(true)

    const test = buildLevelTest(math.levels[0], randomInt)
    expect(test).toHaveLength(20)
    expect(scoreByTopic(test, []).map(({ total }) => total)).toEqual([5, 5, 5, 5])
  })

  it('adds 10 points per right answer, up to 100', () => {
    let mastery = addMastery({}, 'algebra', 3)
    expect(mastery.algebra).toBe(30)
    mastery = addMastery({ algebra: 90 }, 'algebra', 4)
    expect(mastery.algebra).toBe(100)
  })
})

describe('level progress', () => {
  it('opens every level at the start', () => {
    for (let level = 1; level <= 4; level++) expect(levelState(math, level, {}, [])).toBe('open')
  })

  it('completes a level once every skill in it is mastered', () => {
    const almost = { ...masteredAll(LEVEL_1_SKILLS), 'sequences-series': 90 }
    expect(levelState(math, 1, almost, [])).toBe('open')
    expect(levelState(math, 1, masteredAll(LEVEL_1_SKILLS), [])).toBe('complete')
    expect(levelState(math, 2, masteredAll(LEVEL_1_SKILLS), [])).toBe('open')
  })

  it('completes a level after a skip test of 18 or more', () => {
    expect(levelState(math, 1, {}, [attempt(1, 17)])).toBe('open')
    expect(levelState(math, 1, {}, [attempt(1, 17), attempt(1, 18)])).toBe('complete')
  })
})
