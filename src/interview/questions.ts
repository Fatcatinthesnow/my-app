/** The mock interview's question bank: behavioral questions and spoken technical ones, written for Solaris. */

export type QuestionKind = 'behavioral' | 'technical'

export type InterviewType = QuestionKind | 'mixed'

export interface InterviewQuestion {
  id: string
  kind: QuestionKind
  /** Worded to be read aloud, so no symbols or formulas. */
  prompt: string
  /** What a strong answer looks like; sent to Claude for judging, never shown during the interview. */
  notes: string
}

export const QUESTIONS_PER_INTERVIEW = 3

export const INTERVIEW_TYPE_LABELS: Record<InterviewType, string> = {
  behavioral: 'Behavioral',
  technical: 'Technical',
  mixed: 'Mixed',
}

export const INTERVIEW_TYPES = Object.keys(INTERVIEW_TYPE_LABELS) as InterviewType[]

const STAR_NOTES =
  'Look for one specific example (not a general habit), told as situation, action, and result, with what the candidate personally did and what they learned. About one to two minutes is the right length.'

export const QUESTIONS: InterviewQuestion[] = [
  {
    id: 'b-background',
    kind: 'behavioral',
    prompt: 'Walk me through your background and what brought you to quant trading.',
    notes:
      'A clear, roughly one-minute story: school and major, the experiences that led to trading, and why now. It should end on why this role, not trail off.',
  },
  {
    id: 'b-why-trading',
    kind: 'behavioral',
    prompt: 'Why do you want to work at a trading firm instead of a big tech company?',
    notes:
      'Specific reasons tied to the work itself: fast feedback, decisions under uncertainty, probability and markets. Vague answers about money or prestige are weak.',
  },
  {
    id: 'b-failure',
    kind: 'behavioral',
    prompt: 'Tell me about a time you failed at something. What happened, and what did you do afterward?',
    notes: `${STAR_NOTES} A real failure the candidate owns, not a disguised strength.`,
  },
  {
    id: 'b-incomplete-info',
    kind: 'behavioral',
    prompt: 'Tell me about a time you had to make a decision without all the information you wanted.',
    notes: `${STAR_NOTES} Strong answers explain how they weighed the risks and what they would do differently.`,
  },
  {
    id: 'b-disagreement',
    kind: 'behavioral',
    prompt: 'Tell me about a time you disagreed with a teammate. How did you handle it?',
    notes: `${STAR_NOTES} Look for listening, using evidence, and keeping the relationship, not just winning the argument.`,
  },
  {
    id: 'b-risk',
    kind: 'behavioral',
    prompt: 'Describe a time you took a risk. How did you decide it was worth it?',
    notes: `${STAR_NOTES} Trading firms like candidates who think about upside, downside, and sizing, even outside markets.`,
  },
  {
    id: 'b-proud-project',
    kind: 'behavioral',
    prompt: 'Tell me about a project you are proud of. What was the hardest part?',
    notes: `${STAR_NOTES} The candidate should explain the hardest technical or personal obstacle in detail.`,
  },
  {
    id: 'b-learn-fast',
    kind: 'behavioral',
    prompt: 'Tell me about a time you had to learn something difficult very quickly.',
    notes: `${STAR_NOTES} Look for a concrete learning method and a measurable result.`,
  },
  {
    id: 'b-deadline',
    kind: 'behavioral',
    prompt: 'Tell me about a time you were under a tight deadline. How did you prioritize?',
    notes: `${STAR_NOTES} Strong answers name what they chose not to do and why.`,
  },
  {
    id: 'b-lost-competition',
    kind: 'behavioral',
    prompt: 'Tell me about a time you lost at something competitive. What did you do next?',
    notes: `${STAR_NOTES} Trading involves losing often; look for emotional control and a concrete change in approach.`,
  },
  {
    id: 'b-changed-mind',
    kind: 'behavioral',
    prompt: 'What is something you changed your mind about, and what made you change it?',
    notes:
      'Look for updating on evidence: what they believed, what new information arrived, and how they reasoned. Intellectual honesty matters more than the topic.',
  },
  {
    id: 't-die-until-six',
    kind: 'technical',
    prompt: 'You roll a fair six-sided die until you get a six. What is the expected number of rolls?',
    notes:
      'Answer: 6. The number of rolls is geometric with success chance one sixth, so the mean is 1 divided by one sixth. A strong answer also shows the recursion E = 1 + (5/6)E.',
  },
  {
    id: 't-two-heads',
    kind: 'technical',
    prompt: 'You flip a fair coin until you get two heads in a row. What is the expected number of flips?',
    notes:
      'Answer: 6. Set up states: E0 = 1 + (1/2)E1 + (1/2)E0 and E1 = 1 + (1/2)(0) + (1/2)E0, which gives E1 = 4 and E0 = 6. A common wrong answer is 4.',
  },
  {
    id: 't-two-aces',
    kind: 'technical',
    prompt: 'You draw two cards from a standard 52-card deck without replacement. What is the probability both are aces?',
    notes: 'Answer: 1/221. That is 4/52 times 3/51, which is 12/2652 = 1/221, a bit under half a percent.',
  },
  {
    id: 't-broken-stick',
    kind: 'technical',
    prompt:
      'You break a stick at two points chosen uniformly at random. What is the probability the three pieces can form a triangle?',
    notes:
      'Answer: 1/4. The pieces form a triangle exactly when every piece is shorter than half the stick; picturing the two break points in the unit square, that region has area one quarter.',
  },
  {
    id: 't-disease-test',
    kind: 'technical',
    prompt:
      'A disease affects one percent of people. A test catches ninety-nine percent of sick people and wrongly flags one percent of healthy people. If you test positive, what is the chance you are sick?',
    notes:
      "Answer: 1/2. Out of 10,000 people, 100 are sick and 99 of them test positive; 9,900 are healthy and 99 of them test positive. So 99 of the 198 positives are sick. Look for Bayes' rule or this counting argument.",
  },
  {
    id: 't-reroll-die',
    kind: 'technical',
    prompt:
      'I roll a die and pay you the number that comes up in dollars. After seeing the first roll you may roll once more, but then you must take the second roll. What is the fair price of this game?',
    notes:
      'Answer: $4.25. The second roll is worth 3.5, so keep a first roll of 4, 5, or 6 and reroll 1, 2, or 3. Value = (4 + 5 + 6)/6 + (3/6)(3.5) = 2.5 + 1.75 = 4.25.',
  },
  {
    id: 't-max-two-dice',
    kind: 'technical',
    prompt: 'You roll two fair dice. What is the expected value of the larger of the two numbers?',
    notes:
      'Answer: 161/36, about 4.47. The maximum is k with probability (2k - 1)/36, so the mean is the sum of k(2k - 1)/36 for k from 1 to 6, which is 161/36.',
  },
  {
    id: 't-market-dice-sum',
    kind: 'technical',
    prompt: 'Make me a market on the sum of two dice that I am about to roll.',
    notes:
      'The fair value is 7. A good answer quotes a two-sided market around it, for example 6.5 bid at 7.5 offer, explains the width in terms of the spread of outcomes (standard deviation about 2.4) and how they would adjust if the interviewer kept buying.',
  },
  {
    id: 't-gamblers-ruin',
    kind: 'technical',
    prompt:
      'You start with three dollars and bet one dollar on fair coin flips until you either reach ten dollars or go broke. What is the probability you reach ten dollars?',
    notes:
      'Answer: 3/10. A fair game is a martingale, so the expected final wealth equals the starting 3: 10p + 0(1 - p) = 3. Mentioning optional stopping or the gambler’s ruin formula is a plus.',
  },
  {
    id: 't-kelly',
    kind: 'technical',
    prompt:
      'You can bet on a coin that lands heads sixty percent of the time, at even odds, as many times as you like. What fraction of your bankroll should you bet each time to grow it fastest?',
    notes:
      'Answer: 20 percent, the Kelly fraction 2p - 1 = 0.2 (in general edge divided by odds). Strong answers explain that betting more raises variance and lowers long-run growth.',
  },
  {
    id: 't-trailing-zeros',
    kind: 'technical',
    prompt: 'How many zeros are at the end of one hundred factorial?',
    notes: 'Answer: 24. Count factors of 5: 100/5 = 20 multiples of 5, plus 100/25 = 4 multiples of 25, for 24.',
  },
  {
    id: 't-hats',
    kind: 'technical',
    prompt:
      'Twenty people throw their hats in a pile and each picks one at random. On average, how many people get their own hat back?',
    notes:
      'Answer: 1. Each person gets their own hat with probability 1/20, and linearity of expectation adds twenty of those, even though the events are not independent.',
  },
  {
    id: 't-gas-estimate',
    kind: 'technical',
    prompt: 'Estimate how many gallons of gasoline are sold in the United States each day.',
    notes:
      'About 350 to 400 million gallons a day. Judge the reasoning more than the number: for example about 280 million cars, about 30 miles driven per car per day, about 25 miles per gallon. Anything within a factor of three with clear, stated assumptions is a good answer.',
  },
]

export const QUESTIONS_BY_ID = new Map(QUESTIONS.map((question) => [question.id, question]))

function shuffled<T>(items: T[], random: () => number): T[] {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}

/** `count` random questions of a kind, ones never asked before first. */
function pickOfKind(kind: QuestionKind, count: number, askedIds: Set<string>, random: () => number) {
  const pool = shuffled(
    QUESTIONS.filter((question) => question.kind === kind),
    random,
  )
  return [...pool.filter(({ id }) => !askedIds.has(id)), ...pool.filter(({ id }) => askedIds.has(id))].slice(0, count)
}

/**
 * The questions for a new interview. Mixed opens with one behavioral question, like most first
 * rounds, then goes technical.
 */
export function pickQuestions(
  type: InterviewType,
  askedIds: Set<string> = new Set(),
  random: () => number = Math.random,
): InterviewQuestion[] {
  if (type !== 'mixed') return pickOfKind(type, QUESTIONS_PER_INTERVIEW, askedIds, random)
  return [
    ...pickOfKind('behavioral', 1, askedIds, random),
    ...pickOfKind('technical', QUESTIONS_PER_INTERVIEW - 1, askedIds, random),
  ]
}
