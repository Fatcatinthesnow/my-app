/**
 * Finished mock interviews, and the round trip through claude.ai that scores them: Solaris writes
 * the interview out as a prompt, and Claude's reply ends in a JSON block that gets pasted back.
 */

import { describeDelivery, type Delivery } from './pauses'
import { INTERVIEW_TYPES, QUESTIONS_BY_ID, type InterviewType, type QuestionKind } from './questions'

export interface InterviewAnswer {
  questionId: string
  kind: QuestionKind
  /** Kept with the answer, so old interviews still read right if the question bank changes. */
  prompt: string
  answer: string
  seconds: number
  /** Pauses measured from the microphone; null for a typed answer (or one from before pauses were timed). */
  delivery: Delivery | null
}

export interface AnswerScore {
  /** 1 to 5. */
  score: number
  feedback: string
}

export interface Verdict {
  /** One per answer, in question order. */
  scores: AnswerScore[]
  summary: string
}

export interface Interview {
  id: string
  type: InterviewType
  finishedAt: number
  answers: InterviewAnswer[]
  /** Null until Claude's reply is pasted back. */
  verdict: Verdict | null
}

export const MIN_SCORE = 1
export const MAX_SCORE = 5
const MAX_FEEDBACK_LENGTH = 2000

export const CLAUDE_NEW_CHAT_URL = 'https://claude.ai/new'

/** "45 s" or "2 min 5 s". */
export function formatDuration(seconds: number): string {
  const whole = Math.round(seconds)
  const minutes = Math.floor(whole / 60)
  const rest = whole % 60
  return minutes === 0 ? `${rest} s` : `${minutes} min ${rest} s`
}

/** How long an answer took: "1 min 17 s", or "1 min 17 s: 12 s thinking, 1 min 5 s speaking" when the first word was heard. */
export function describeAnswerTime({ seconds, delivery }: Pick<InterviewAnswer, 'seconds' | 'delivery'>): string {
  const thinking = delivery?.thinkingSeconds
  if (thinking === null || thinking === undefined) return formatDuration(seconds)
  return `${formatDuration(seconds)}: ${formatDuration(thinking)} thinking, ${formatDuration(Math.max(0, seconds - thinking))} speaking`
}

/** A whole interview's time, split into thinking and speaking when every answer was timed by the microphone. */
export function describeInterviewTime(answers: InterviewAnswer[]): string {
  const total = answers.reduce((sum, { seconds }) => sum + seconds, 0)
  const thinking = answers.map(({ delivery }) => delivery?.thinkingSeconds ?? null)
  if (thinking.some((seconds) => seconds === null)) return formatDuration(total)
  const thinkingTotal = (thinking as number[]).reduce((sum, seconds) => sum + seconds, 0)
  return `${formatDuration(thinkingTotal)} thinking · ${formatDuration(Math.max(0, total - thinkingTotal))} speaking`
}

/** The text to paste into claude.ai: instructions, the reply format, and each question with its answer. */
export function buildClaudePrompt(interview: Interview): string {
  const questions = interview.answers.map((answer, index) => {
    const notes = QUESTIONS_BY_ID.get(answer.questionId)?.notes
    return [
      `Question ${index + 1} (${answer.kind}): ${answer.prompt}`,
      ...(notes ? [`Interviewer's notes (I did not see these): ${notes}`] : []),
      `My answer (${describeAnswerTime(answer)}): ${answer.answer.trim() || '(no answer)'}`,
      ...(answer.delivery ? [`Delivery (measured from my microphone): ${describeDelivery(answer.delivery)}.`] : []),
    ].join('\n')
  })

  return `You are interviewing me for a quant trading internship. Below is a mock interview I just did. My answers were spoken and turned into text by speech recognition, so ignore filler words and small transcription mistakes.

For each answer, give a score from ${MIN_SCORE} to ${MAX_SCORE} (1 = would fail the interview, 3 = acceptable, 5 = excellent) and two to four sentences of specific feedback: what was good, what was missing, and how to improve. For technical questions, judge both the reasoning and the final answer against the interviewer's notes. For behavioral questions, judge structure (situation, action, result), specifics, ownership, and what I learned. Where delivery was measured, also comment on my pacing: a short pause to think before a hard step is fine, but long or frequent pauses mid-explanation sound unsure. Then give a short overall summary.

End your reply with exactly one JSON block in this format, so I can paste it back into my tracker:

\`\`\`json
{"scores": [{"question": 1, "score": 3, "feedback": "..."}], "summary": "..."}
\`\`\`

${questions.join('\n\n')}`
}

export type VerdictResult = { ok: true; verdict: Verdict } | { ok: false; error: string }

/** The JSON in Claude's reply: the last fenced block if there is one, else everything from the first "{" to the last "}". */
function findJson(reply: string): string | null {
  const fenced = [...reply.matchAll(/```(?:json)?\s*([\s\S]*?)```/g)]
  if (fenced.length > 0) return fenced[fenced.length - 1][1]
  const start = reply.indexOf('{')
  const end = reply.lastIndexOf('}')
  return start !== -1 && end > start ? reply.slice(start, end + 1) : null
}

/** Reads the scores out of Claude's pasted reply, explaining what's wrong if it can't. */
export function parseVerdict(reply: string, questionCount: number): VerdictResult {
  const json = findJson(reply)
  if (json === null) {
    return { ok: false, error: 'Couldn’t find the scores. Copy Claude’s whole reply, including the code box at the end.' }
  }

  let parsed: { scores?: unknown; summary?: unknown }
  try {
    parsed = JSON.parse(json)
  } catch {
    return { ok: false, error: 'The scores are cut off or garbled. Copy Claude’s whole reply again.' }
  }

  const entries = Array.isArray(parsed?.scores) ? (parsed.scores as { question?: unknown; score?: unknown; feedback?: unknown }[]) : []
  const scores: (AnswerScore | undefined)[] = Array.from({ length: questionCount }, () => undefined)
  for (const [index, entry] of entries.entries()) {
    // Claude numbers the questions from 1; fall back to the entry's position if it didn't.
    const number = typeof entry?.question === 'number' ? entry.question : index + 1
    const { score, feedback } = entry ?? {}
    if (!Number.isInteger(score) || (score as number) < MIN_SCORE || (score as number) > MAX_SCORE) {
      return { ok: false, error: `Every score must be a whole number from ${MIN_SCORE} to ${MAX_SCORE}.` }
    }
    if (Number.isInteger(number) && number >= 1 && number <= questionCount) {
      scores[number - 1] = {
        score: score as number,
        feedback: typeof feedback === 'string' ? feedback.trim().slice(0, MAX_FEEDBACK_LENGTH) : '',
      }
    }
  }

  const scored = scores.filter((score) => score !== undefined)
  if (scored.length !== questionCount) {
    return {
      ok: false,
      error: `Claude scored ${scored.length} of this interview’s ${questionCount} answers. Is this the reply for this interview?`,
    }
  }
  const summary = typeof parsed.summary === 'string' ? parsed.summary.trim().slice(0, MAX_FEEDBACK_LENGTH) : ''
  return { ok: true, verdict: { scores: scored, summary } }
}

/** The mean score to one decimal, e.g. 3.7. */
export function averageScore(verdict: Verdict): number {
  const total = verdict.scores.reduce((sum, { score }) => sum + score, 0)
  return Math.round((total / verdict.scores.length) * 10) / 10
}

function readAnswer(value: unknown): InterviewAnswer | null {
  const answer = value as Partial<InterviewAnswer> | null
  if (
    typeof answer?.questionId !== 'string' ||
    (answer.kind !== 'behavioral' && answer.kind !== 'technical') ||
    typeof answer.prompt !== 'string' ||
    typeof answer.answer !== 'string' ||
    typeof answer.seconds !== 'number'
  ) {
    return null
  }
  return {
    questionId: answer.questionId,
    kind: answer.kind,
    prompt: answer.prompt,
    answer: answer.answer,
    seconds: answer.seconds,
    delivery: readDelivery(answer.delivery),
  }
}

function readDelivery(value: unknown): Delivery | null {
  const delivery = value as Partial<Delivery> | null
  if (
    !Array.isArray(delivery?.pauses) ||
    !delivery.pauses.every((pause) => typeof pause === 'number' && pause >= 0) ||
    typeof delivery.talkingPercent !== 'number' ||
    delivery.talkingPercent < 0 ||
    delivery.talkingPercent > 100
  ) {
    return null
  }
  const { thinkingSeconds } = delivery
  return {
    pauses: delivery.pauses,
    talkingPercent: delivery.talkingPercent,
    thinkingSeconds: typeof thinkingSeconds === 'number' && thinkingSeconds >= 0 ? thinkingSeconds : null,
  }
}

function readVerdict(value: unknown, questionCount: number): Verdict | null {
  const verdict = value as Partial<Verdict> | null
  if (!Array.isArray(verdict?.scores) || verdict.scores.length !== questionCount) return null
  const scores = verdict.scores.filter(
    (entry): entry is AnswerScore =>
      Number.isInteger(entry?.score) &&
      entry.score >= MIN_SCORE &&
      entry.score <= MAX_SCORE &&
      typeof entry.feedback === 'string',
  )
  if (scores.length !== questionCount) return null
  return { scores, summary: typeof verdict.summary === 'string' ? verdict.summary : '' }
}

/** Saved interviews, dropping any that don't read as one. */
export function readInterviews(stored: unknown): Interview[] {
  if (!Array.isArray(stored)) return []
  const interviews: Interview[] = []
  for (const entry of stored as Partial<Interview>[]) {
    const answers = Array.isArray(entry?.answers) ? entry.answers.map(readAnswer) : []
    if (
      typeof entry?.id !== 'string' ||
      !INTERVIEW_TYPES.includes(entry.type as InterviewType) ||
      typeof entry.finishedAt !== 'number' ||
      answers.length === 0 ||
      answers.some((answer) => answer === null)
    ) {
      continue
    }
    const validAnswers = answers as InterviewAnswer[]
    interviews.push({
      id: entry.id,
      type: entry.type as InterviewType,
      finishedAt: entry.finishedAt,
      answers: validAnswers,
      verdict: readVerdict(entry.verdict, validAnswers.length),
    })
  }
  return interviews
}
