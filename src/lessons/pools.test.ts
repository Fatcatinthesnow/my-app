import { describe, expect, it } from 'vitest'
import { randomInt } from '../mentalMath/questions'
import { toFractionString } from '../mentalMath/rational'
import { equationPieces, INLINE_MATH, toMathML } from '../components/lessonMarkup'
import { BOOKS } from './books'

const NESTED_MARKUP = /[\^_]\{[^}]*\{/

const SKILLS_WITH_POOLS = BOOKS.flatMap((book) =>
  book.levels.flatMap((level, index) =>
    level.skills.flatMap((skill) => (skill.pool ? [{ name: `${book.name} ${index + 1}: ${skill.name}`, pool: skill.pool }] : [])),
  ),
)

const SKILL_LESSONS = BOOKS.flatMap((book) =>
  book.levels.flatMap((level) => level.skills.map((skill) => ({ name: skill.name, lesson: skill.lesson }))),
)

describe('every skill’s lesson', () => {
  it('splits long equations only at top-level equals signs', () => {
    expect(equationPieces(String.raw`P(B) = \frac{x = 1}{2} = \left(y = 3\right) = 4`)).toEqual([
      'P(B)',
      String.raw`= \frac{x = 1}{2}`,
      String.raw`= \left(y = 3\right)`,
      '= 4',
    ])
    expect(equationPieces('x + y')).toEqual(['x + y'])
  })

  it.each(SKILL_LESSONS)('$name has every part, with math KaTeX can draw', ({ lesson }) => {
    expect(lesson.keyIdea.length).toBeGreaterThan(0)
    expect(lesson.formulas.length).toBeGreaterThan(0)
    expect(lesson.example.steps.length).toBeGreaterThan(1)
    const texts = [...lesson.keyIdea, lesson.example.problem, ...lesson.example.steps, lesson.example.answer, lesson.trap]
    for (const text of texts) {
      expect(text.trim()).not.toBe('')
      for (const [, tex] of text.matchAll(INLINE_MATH)) {
        // Each piece is drawn separately so long equations can wrap at "=".
        for (const piece of equationPieces(tex)) expect(() => toMathML(piece, false)).not.toThrow()
      }
      // A \( or \) left over once the math is taken out would show as raw LaTeX.
      expect(text.replace(INLINE_MATH, '')).not.toMatch(/\\[()]/)
      // Code goes between backticks, so an odd count would leave one showing.
      expect(text.split('`').length % 2).toBe(1)
    }
    for (const formula of lesson.formulas) expect(() => toMathML(formula, true)).not.toThrow()
    // Paragraphs, formulas, and steps are React keys, so repeats would collide.
    const keys = [...lesson.keyIdea, ...lesson.formulas, ...lesson.example.steps]
    expect(new Set(keys).size).toBe(keys.length)
  })
})

describe('every skill’s questions', () => {
  it.each(SKILLS_WITH_POOLS)('$name only makes well-formed questions', ({ pool }) => {
    for (const maker of pool.generated) {
      for (let attempt = 0; attempt < 300; attempt++) {
        const question = maker(randomInt)
        const text = `${question.prompt} ${question.explanation}`
        // Leftovers of badly built expressions: "1x" or "−1x" for x, "+ −3", a hyphen as a minus, NaN, undefined.
        expect(text).not.toMatch(/NaN|undefined|Infinity|(^|[^\d.])1x|[+−] [+−]|(^|[\s([,])-\d/)
        // MathText can't nest ^{…} and _{…}, so e^{W_{t}} would show raw braces.
        expect(text).not.toMatch(NESTED_MARKUP)
        if (question.kind === 'number') {
          // Fractions must stay workable by hand; whole numbers (like dollar P&L) can be larger.
          expect(Math.abs(question.answer.num)).toBeLessThan(question.answer.den === 1 ? 100000 : 5000)
          // The worked explanation ends at the answer it says is right.
          expect(question.explanation).toContain(toFractionString(question.answer).replace('-', '−'))
        } else {
          expect(new Set(question.choices).size).toBe(question.choices.length)
          expect(question.choices[question.correctIndex]).toBeDefined()
        }
      }
    }
  })

  it.each(SKILLS_WITH_POOLS)('$name gives every written question exactly one right choice among four', ({ pool }) => {
    for (const written of pool.written) {
      expect(new Set([written.correct, ...written.wrong]).size).toBe(4)
      for (const text of [written.prompt, written.correct, ...written.wrong, written.explanation]) {
        expect(text).not.toMatch(NESTED_MARKUP)
      }
    }
  })
})
