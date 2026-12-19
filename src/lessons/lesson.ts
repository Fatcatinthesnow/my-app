/**
 * A skill's lesson, read before its quiz. Math inside text is LaTeX between \( and \), so write
 * lessons with String.raw to keep the backslashes single.
 */
export interface Lesson {
  /** The idea in a few short paragraphs. */
  keyIdea: string[]
  /** Formulas worth remembering, each in LaTeX (no \( \)) and shown on its own line. */
  formulas: string[]
  example: WorkedExample
  /** The mistake interviewers expect, and how to avoid it. */
  trap: string
}

/** A problem like the quiz's, solved one revealed step at a time. */
export interface WorkedExample {
  problem: string
  steps: string[]
  answer: string
}
