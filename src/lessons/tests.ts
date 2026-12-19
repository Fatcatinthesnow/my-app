import type { RandomInt } from '../mentalMath/questions'
import { equals, parseAnswer, toFractionString, type Rational } from '../mentalMath/rational'

/** A skill quiz has this many questions. */
export const QUIZ_LENGTH = 4
/** A level's skip test has this many questions, and passing takes 90%. */
export const TEST_LENGTH = 20
export const PASS_SCORE = 18

interface BaseQuestion {
  /** Shown in the results, so a failed test says what to study. */
  topic: string
  /** May use ^{…} and _{…} for exponents and log bases (see MathText). */
  prompt: string
  explanation: string
}

/** Answered by typing a number: whole, decimal, or fraction, compared exactly. */
export interface NumberQuestion extends BaseQuestion {
  kind: 'number'
  answer: Rational
}

/** Answered by picking one of a few choices. */
export interface ChoiceQuestion extends BaseQuestion {
  kind: 'choice'
  choices: string[]
  correctIndex: number
}

export type TestQuestion = NumberQuestion | ChoiceQuestion

/** What was typed for a number question, or the index of the choice picked. */
export type TestResponse = string | number

/** A hand-written multiple-choice question; its choices are shuffled each time it's asked. */
export interface WrittenChoice {
  prompt: string
  correct: string
  wrong: string[]
  explanation: string
}

/** Makes one question with fresh numbers. */
export type QuestionMaker = (random: RandomInt) => TestQuestion

/** Where a skill's questions come from: generated ones, plus written multiple choice. */
export interface QuestionPool {
  generated: QuestionMaker[]
  written: WrittenChoice[]
}

/**
 * Picks `count` different questions from a pool, labeled with the skill's name. About one
 * in four is a written concept question when the pool has any; the rest are generated, reusing
 * a generator (with new numbers) only when the pool has fewer than needed.
 */
export function pickQuestions(pool: QuestionPool, count: number, topic: string, random: RandomInt): TestQuestion[] {
  const writtenCount = pool.written.length > 0 ? Math.min(pool.written.length, Math.max(1, Math.round(count / 4))) : 0
  const generatedCount = count - writtenCount
  const makers = shuffle(pool.generated, random)
  const generated = Array.from({ length: generatedCount }, (_, index) => makers[index % makers.length](random))
  const written = shuffle(pool.written, random)
    .slice(0, writtenCount)
    .map((question) => choiceQuestion(topic, question, random))
  return [...generated, ...written].map((question) => ({ ...question, topic }))
}

export function isCorrect(question: TestQuestion, response: TestResponse): boolean {
  if (question.kind === 'choice') return response === question.correctIndex
  const typed = typeof response === 'string' ? parseAnswer(response) : null
  return typed !== null && equals(typed, question.answer)
}

/** True when a response can be submitted: a choice is picked, or the typed text reads as a number. */
export function isComplete(question: TestQuestion, response: TestResponse | null): boolean {
  if (response === null) return false
  return question.kind === 'choice' ? typeof response === 'number' : parseAnswer(String(response)) !== null
}

export function correctAnswerText(question: TestQuestion): string {
  return question.kind === 'choice' ? question.choices[question.correctIndex] : toFractionString(question.answer)
}

export function responseText(question: TestQuestion, response: TestResponse): string {
  return question.kind === 'choice' ? (question.choices[Number(response)] ?? '') : String(response).trim()
}

export function score(questions: TestQuestion[], responses: TestResponse[]): number {
  return questions.filter((question, index) => isCorrect(question, responses[index])).length
}

export function shuffle<T>(items: readonly T[], random: RandomInt): T[] {
  const shuffled = [...items]
  for (let index = shuffled.length - 1; index > 0; index--) {
    const swapWith = random(0, index)
    ;[shuffled[index], shuffled[swapWith]] = [shuffled[swapWith], shuffled[index]]
  }
  return shuffled
}

export function choiceQuestion(topic: string, written: WrittenChoice, random: RandomInt): ChoiceQuestion {
  const choices = shuffle([written.correct, ...written.wrong], random)
  return {
    kind: 'choice',
    topic,
    prompt: written.prompt,
    choices,
    correctIndex: choices.indexOf(written.correct),
    explanation: written.explanation,
  }
}

/** How many questions of each topic were right, in the order the topics first appear. */
export function scoreByTopic(
  questions: TestQuestion[],
  responses: TestResponse[],
): { topic: string; correct: number; total: number }[] {
  const topics = new Map<string, { correct: number; total: number }>()
  questions.forEach((question, index) => {
    const entry = topics.get(question.topic) ?? { correct: 0, total: 0 }
    entry.total++
    if (isCorrect(question, responses[index])) entry.correct++
    topics.set(question.topic, entry)
  })
  return [...topics].map(([topic, counts]) => ({ topic, ...counts }))
}
