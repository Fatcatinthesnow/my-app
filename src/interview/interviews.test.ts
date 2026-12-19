import { describe, expect, it } from 'vitest'
import { averageScore, buildClaudePrompt, describeInterviewTime, formatDuration, parseVerdict, readInterviews, type Interview } from './interviews'
import { pickQuestions, QUESTIONS, QUESTIONS_PER_INTERVIEW } from './questions'

const interview: Interview = {
  id: 'i1',
  type: 'mixed',
  finishedAt: 0,
  answers: [
    { questionId: 'b-failure', kind: 'behavioral', prompt: 'Tell me about a time you failed.', answer: 'I failed calc.', seconds: 95, delivery: { pauses: [3.1], talkingPercent: 72, thinkingSeconds: 12 } },
    { questionId: 't-die-until-six', kind: 'technical', prompt: 'Rolls until a six?', answer: 'Six, it is geometric.', seconds: 40, delivery: null },
  ],
  verdict: null,
}

const claudeReply = `Nice work overall.

**Question 1:** Good structure, but more detail on the result.

\`\`\`json
{"scores": [{"question": 1, "score": 3, "feedback": "Needs a clearer result."}, {"question": 2, "score": 5, "feedback": "Correct and quick."}], "summary": "Solid first round."}
\`\`\``

describe('buildClaudePrompt', () => {
  it('includes every question with its answer, time, and the reference notes, and asks for the JSON format', () => {
    const prompt = buildClaudePrompt(interview)
    expect(prompt).toContain('Question 1 (behavioral): Tell me about a time you failed.')
    expect(prompt).toContain('My answer (1 min 35 s: 12 s thinking, 1 min 23 s speaking): I failed calc.')
    expect(prompt).toContain('My answer (40 s): Six, it is geometric.')
    expect(prompt).toContain('Question 2 (technical): Rolls until a six?')
    expect(prompt).toContain("Interviewer's notes (I did not see these): Answer: 6.")
    expect(prompt).toContain('Delivery (measured from my microphone): 1 pause over 2 s, longest 3.1 s, talking 72% of the time.')
    expect(prompt.match(/Delivery \(measured/g)).toHaveLength(1)
    expect(prompt).toContain('```json')
    expect(prompt).toContain('"scores"')
  })

  it('marks a blank answer instead of leaving it empty', () => {
    const blank = { ...interview, answers: [{ ...interview.answers[0], answer: '  ' }] }
    expect(buildClaudePrompt(blank)).toContain('(no answer)')
  })
})

describe('parseVerdict', () => {
  it('reads the scores from the JSON block at the end of Claude’s whole reply', () => {
    expect(parseVerdict(claudeReply, 2)).toEqual({
      ok: true,
      verdict: {
        scores: [
          { score: 3, feedback: 'Needs a clearer result.' },
          { score: 5, feedback: 'Correct and quick.' },
        ],
        summary: 'Solid first round.',
      },
    })
  })

  it('reads the JSON even when the code box markers were not copied', () => {
    const result = parseVerdict('{"scores": [{"question": 1, "score": 4, "feedback": "Good."}], "summary": ""}', 1)
    expect(result).toEqual({ ok: true, verdict: { scores: [{ score: 4, feedback: 'Good.' }], summary: '' } })
  })

  it('explains what went wrong for a reply without scores, a cut-off block, a bad score, or the wrong interview', () => {
    expect(parseVerdict('Great job!', 2)).toMatchObject({ ok: false, error: expect.stringContaining('Couldn’t find the scores') })
    expect(parseVerdict('```json\n{"scores": [{"question": 1, "sco\n```', 2)).toMatchObject({
      ok: false,
      error: expect.stringContaining('cut off'),
    })
    expect(parseVerdict(claudeReply.replace('"score": 5', '"score": 7'), 2)).toMatchObject({
      ok: false,
      error: 'Every score must be a whole number from 1 to 5.',
    })
    expect(parseVerdict(claudeReply, 3)).toMatchObject({ ok: false, error: expect.stringContaining('scored 2 of this interview’s 3') })
  })
})

describe('averageScore and formatDuration', () => {
  it('averages to one decimal and writes times in minutes and seconds', () => {
    expect(averageScore({ scores: [{ score: 3, feedback: '' }, { score: 4, feedback: '' }, { score: 4, feedback: '' }], summary: '' })).toBe(3.7)
    expect(formatDuration(45)).toBe('45 s')
    expect(formatDuration(125)).toBe('2 min 5 s')
    expect(formatDuration(59.6)).toBe('1 min 0 s')
  })
})

describe('describeInterviewTime', () => {
  it('splits thinking and speaking when every answer was timed, and gives a total otherwise', () => {
    const timed = interview.answers.map((answer) => ({ ...answer, delivery: { pauses: [], talkingPercent: 90, thinkingSeconds: 10 } }))
    expect(describeInterviewTime(timed)).toBe('20 s thinking · 1 min 55 s speaking')
    expect(describeInterviewTime(interview.answers)).toBe('2 min 15 s')
  })
})

describe('readInterviews', () => {
  it('keeps saved interviews and drops broken ones or broken scores', () => {
    const scored = { ...interview, id: 'i2', verdict: { scores: [{ score: 3, feedback: 'a' }, { score: 5, feedback: 'b' }], summary: 's' } }
    const badVerdict = { ...interview, id: 'i3', verdict: { scores: [{ score: 9, feedback: 'a' }], summary: '' } }
    const read = readInterviews([interview, scored, badVerdict, { id: 'x' }, null, { ...interview, type: 'nope' }])
    expect(read.map(({ id }) => id)).toEqual(['i1', 'i2', 'i3'])
    expect(read[1].verdict?.scores[1].score).toBe(5)
    expect(read[2].verdict).toBeNull()
    expect(read[0].answers[0].delivery).toEqual({ pauses: [3.1], talkingPercent: 72, thinkingSeconds: 12 })
    expect(readInterviews('not a list')).toEqual([])
  })

  it('reads answers saved before pauses were timed, or with broken pauses, as untimed', () => {
    const { delivery: _, ...oldAnswer } = interview.answers[0]
    const broken = { ...interview.answers[0], delivery: { pauses: ['long'], talkingPercent: 72 } }
    const [read] = readInterviews([{ ...interview, answers: [oldAnswer, broken] }])
    expect(read.answers.map((answer) => answer.delivery)).toEqual([null, null])
  })
})

describe('pickQuestions', () => {
  it('gives a mixed interview one behavioral question first, then technical ones', () => {
    const kinds = pickQuestions('mixed').map(({ kind }) => kind)
    expect(kinds).toEqual(['behavioral', ...Array(QUESTIONS_PER_INTERVIEW - 1).fill('technical')])
  })

  it('picks questions that haven’t been asked before first', () => {
    const technical = QUESTIONS.filter(({ kind }) => kind === 'technical')
    const askedIds = new Set(technical.slice(QUESTIONS_PER_INTERVIEW).map(({ id }) => id))
    const picked = pickQuestions('technical', askedIds).map(({ id }) => id)
    expect(new Set(picked)).toEqual(new Set(technical.slice(0, QUESTIONS_PER_INTERVIEW).map(({ id }) => id)))
  })

  it('has unique question ids and notes for judging every question', () => {
    expect(new Set(QUESTIONS.map(({ id }) => id)).size).toBe(QUESTIONS.length)
    expect(QUESTIONS.every(({ notes }) => notes.length > 20)).toBe(true)
  })
})
