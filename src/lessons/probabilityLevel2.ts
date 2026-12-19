import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { choose, divide, fraction, harmonic, num, numberQuestion, ONE, pick, sum } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Probability level 2: distributions, variance and covariance, expectation tricks, and Markov chains. */

const SIMPLE_CHANCES = [rational(1, 2), rational(1, 3), rational(1, 4), rational(1, 5), rational(1, 10), rational(2, 5)]

function power(base: Rational, exponent: number): Rational {
  return rational(base.num ** exponent, base.den ** exponent)
}

// Common distributions

function binomialMoments(random: RandomInt): TestQuestion {
  const p = pick(SIMPLE_CHANCES, random)
  const n = p.den * random(1, 8)
  const mean = multiply(rational(n), p)
  const variance = multiply(mean, subtract(ONE, p))
  const askVariance = random(0, 1) === 1
  return numberQuestion(
    'Common distributions',
    `X counts successes in ${n} independent trials, each succeeding with probability ${fraction(p)}. What is ${askVariance ? 'Var(X)' : 'E[X]'}?`,
    askVariance ? variance : mean,
    askVariance
      ? `X is Binomial(${n}, ${fraction(p)}), so Var(X) = np(1 − p) = ${n} · ${fraction(p)} · ${fraction(subtract(ONE, p))} = ${fraction(variance)}.`
      : `X is Binomial(${n}, ${fraction(p)}), so E[X] = np = ${n} · ${fraction(p)} = ${fraction(mean)}.`,
  )
}

function binomialExactly(random: RandomInt): TestQuestion {
  const p = pick([rational(1, 2), rational(1, 3), rational(1, 6)], random)
  const n = random(3, p.den === 6 ? 4 : 6)
  const k = random(1, n - 1)
  const ways = choose(n, k)
  const answer = multiply(rational(ways), multiply(power(p, k), power(subtract(ONE, p), n - k)))
  return numberQuestion(
    'Common distributions',
    `Each of ${n} independent trials succeeds with probability ${fraction(p)}. What is the probability of exactly ${k} ${k === 1 ? 'success' : 'successes'}?`,
    answer,
    `Binomial: (${n} choose ${k}) · (${fraction(p)})^{${k}} · (${fraction(subtract(ONE, p))})^{${n - k}} = ` +
      `${ways} · ${fraction(power(p, k))} · ${fraction(power(subtract(ONE, p), n - k))} = ${fraction(answer)}.`,
  )
}

function geometricFirstSuccess(random: RandomInt): TestQuestion {
  const p = pick([rational(1, 2), rational(1, 3), rational(1, 6), rational(1, 4)], random)
  const trial = random(2, 4)
  const answer = multiply(power(subtract(ONE, p), trial - 1), p)
  return numberQuestion(
    'Common distributions',
    `Each try succeeds with probability ${fraction(p)}, independently. What is the probability the first success is on try ${trial}?`,
    answer,
    `Geometric: ${trial - 1} failures then a success: (${fraction(subtract(ONE, p))})^{${trial - 1}} · ${fraction(p)} = ${fraction(answer)}.`,
  )
}

function uniformQuestion(random: RandomInt): TestQuestion {
  const low = random(0, 10)
  const high = low + random(2, 12)
  const kind = random(0, 2)
  if (kind === 0) {
    const answer = rational((high - low) ** 2, 12)
    return numberQuestion(
      'Common distributions',
      `X is uniform on [${low}, ${high}]. What is Var(X)?`,
      answer,
      `For a uniform on [a, b], Var = (b − a)^{2}/12 = ${(high - low) ** 2}/12 = ${fraction(answer)}.`,
    )
  }
  if (kind === 1) {
    const answer = rational(low + high, 2)
    return numberQuestion(
      'Common distributions',
      `X is uniform on [${low}, ${high}]. What is E[X]?`,
      answer,
      `The midpoint: (${low} + ${high})/2 = ${fraction(answer)}.`,
    )
  }
  const cut = random(low + 1, high - 1)
  const answer = rational(high - cut, high - low)
  return numberQuestion(
    'Common distributions',
    `X is uniform on [${low}, ${high}]. What is P(X > ${cut})?`,
    answer,
    `The part of the interval above ${cut} has length ${high - cut} out of ${high - low}: ${fraction(answer)}.`,
  )
}

function memoryless(random: RandomInt): TestQuestion {
  const mean = pick([5, 8, 10, 12, 15, 20], random)
  const waited = random(2, 30)
  return numberQuestion(
    'Common distributions',
    `Buses come as a Poisson process, on average one every ${mean} minutes. You’ve already waited ${waited} minutes. ` +
      'What is your expected additional wait, in minutes?',
    mean,
    `Gaps in a Poisson process are exponential, which is memoryless: the time already waited doesn’t matter, so it’s still ${mean}.`,
  )
}

function poissonMoments(random: RandomInt): TestQuestion {
  const first = random(1, 6)
  const second = random(1, 6)
  if (random(0, 1) === 0) {
    const total = first + second
    const answer = total + total * total
    return numberQuestion(
      'Common distributions',
      `X ~ Poisson(${first}) and Y ~ Poisson(${second}) are independent. What is E[(X + Y)^{2}]?`,
      answer,
      `X + Y ~ Poisson(${total}), with mean and variance ${total}. E[Z^{2}] = Var(Z) + E[Z]^{2} = ${total} + ${total * total} = ${answer}.`,
    )
  }
  const answer = first + first * first
  return numberQuestion(
    'Common distributions',
    `X ~ Poisson(${first}). What is E[X^{2}]?`,
    answer,
    `A Poisson’s mean and variance are both ${first}, so E[X^{2}] = Var(X) + E[X]^{2} = ${first} + ${first * first} = ${answer}.`,
  )
}

function zScore(random: RandomInt): TestQuestion {
  const z = pick([-3, -2, -1.5, -1, -0.5, 0.5, 1, 1.5, 2, 2.5, 3], random)
  // A half-standard-deviation z needs an even σ for a whole-number score.
  const sigma = Number.isInteger(z) ? random(2, 15) : 2 * random(1, 7)
  // At least 3σ, so no score is negative.
  const mean = random(3 * sigma, 3 * sigma + 60)
  const x = mean + z * sigma
  const answer = rational(Math.round(z * 2), 2)
  return numberQuestion(
    'Common distributions',
    `Scores are normal with mean ${mean} and standard deviation ${sigma}. How many standard deviations from the mean is ` +
      `a score of ${x}? (Below the mean is negative.)`,
    answer,
    `z = (x − μ)/σ = (${x} − ${mean})/${sigma} = ${num(x - mean)}/${sigma} = ${fraction(answer)}.`,
  )
}

export const DISTRIBUTION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'For a normal distribution, about what share of values lie within 2 standard deviations of the mean?',
    correct: '95%',
    wrong: ['68%', '99.7%', '50%'],
    explanation: 'The 68–95–99.7 rule: 1, 2, and 3 standard deviations.',
  },
  {
    prompt: 'Which distributions are memoryless?',
    correct: 'Exponential and geometric',
    wrong: ['Normal and uniform', 'Poisson and binomial', 'Only the uniform'],
    explanation: 'Having waited doesn’t change the remaining wait only for the exponential (continuous) and geometric (discrete).',
  },
  {
    prompt: 'Binomial(n, p) with n large and p small, np moderate, is well approximated by',
    correct: 'Poisson(np)',
    wrong: ['Uniform(0, n)', 'Exponential(p)', 'Geometric(p)'],
    explanation: 'Many rare chances add up to a Poisson count with the same mean, the law of rare events.',
  },
  {
    prompt: 'X is a continuous random variable. P(X = 3) is',
    correct: '0',
    wrong: ['The density at 3', '1/2', 'It depends on the variance'],
    explanation: 'Single points carry no probability for a continuous variable; only intervals do.',
  },
  {
    prompt: 'X ~ N(1, 4) and Y ~ N(2, 5) are independent. X + Y is',
    correct: 'N(3, 9)',
    wrong: ['N(3, 3)', 'N(3, 81)', 'Not normal'],
    explanation: 'Sums of independent normals are normal; means add and variances add (standard deviations don’t).',
  },
  {
    prompt: 'What is the variance of a uniform on [0, 1]?',
    correct: '1/12',
    wrong: ['1/2', '1/3', '1/4'],
    explanation: 'E[X^{2}] = 1/3 and E[X]^{2} = 1/4, so Var = 1/12.',
  },
]

export const DISTRIBUTIONS_LESSON: Lesson = {
  keyIdea: [
    'A handful of distributions covers most problems, so learn to recognize the story. Binomial: successes in n ' +
      'independent tries with the same chance p. Geometric: the try on which the first success comes. Poisson: the ' +
      'count of rare events in a fixed window, with mean and variance both λ. Uniform on [a, b]: every value equally ' +
      'likely.',
    'Exponential: the waiting time between Poisson events, with mean 1/λ. It’s memoryless: time already waited ' +
      'doesn’t change how much longer you expect to wait (the geometric is its discrete twin). Normal: sums of many ' +
      'small independent effects, with about 68% of values within one standard deviation and 95% within two.',
    String.raw`Learn each one’s mean and variance. For a second moment, use \(E[X^2] = \text{Var}(X) + E[X]^2\).`,
  ],
  formulas: [
    String.raw`\text{Binomial: } P(X = k) = \binom{n}{k} p^k (1-p)^{n-k}`,
    String.raw`\text{Binomial: } E = np, \quad \text{Var} = np(1-p)`,
    String.raw`\text{Poisson: } P(X = k) = \frac{e^{-\lambda} \lambda^k}{k!}`,
    String.raw`\text{Uniform}[a, b]: E = \frac{a + b}{2}, \quad \text{Var} = \frac{(b - a)^2}{12}`,
  ],
  example: {
    problem:
      'A trading desk receives large orders at random, 2 an hour on average. What is the chance of at least 2 in ' +
      'the next hour? And if none has come for 20 minutes, how much longer do you expect to wait?',
    steps: [
      String.raw`Counts of random events in a window are Poisson, here with \(\lambda = 2\) per hour.`,
      String.raw`“At least 2” has many cases, so use the complement: \(P(0) + P(1) = e^{-2} + 2e^{-2} = 3e^{-2}\).`,
      String.raw`So \(P(\text{at least } 2) = 1 - 3e^{-2} \approx 1 - 3(0.135) \approx 0.59\).`,
      String.raw`The time between Poisson events is exponential with mean \(\dfrac{1}{\lambda} = \dfrac{1}{2}\) hour, ` +
        '30 minutes. It’s memoryless, so the 20 minutes already waited change nothing: still 30 minutes on average.',
    ],
    answer: 'About 0.59; 30 more minutes',
  },
  trap:
    'Calling something binomial when the tries aren’t independent. Counting hearts in 5 cards dealt from one deck ' +
    'isn’t Binomial(5, 1/4): each card dealt changes the chances for the next. Binomial needs independent tries with ' +
    'the same p, like dealing from 5 separate shuffled decks.',
}

// Variance & covariance

function dieVariance(random: RandomInt): TestQuestion {
  const sides = pick([4, 6, 8, 10, 12, 20], random)
  const answer = rational(sides * sides - 1, 12)
  return numberQuestion(
    'Variance & covariance',
    `What is the variance of one roll of a fair ${sides}-sided die (faces 1–${sides})?`,
    answer,
    `For a fair die with n faces, Var = (n^{2} − 1)/12 = ${sides * sides - 1}/12 = ${fraction(answer)}.`,
  )
}

function linearTransform(random: RandomInt): TestQuestion {
  const variance = random(1, 9)
  const scale = pick([-3, -2, 2, 3, 4, 5], random)
  const shift = random(-10, 10)
  const answer = scale * scale * variance
  const shiftText = shift === 0 ? '' : shift < 0 ? ` − ${-shift}` : ` + ${shift}`
  return numberQuestion(
    'Variance & covariance',
    `Var(X) = ${variance}. What is Var(${num(scale)}X${shiftText})?`,
    answer,
    `Shifting doesn’t change spread, and scaling by a multiplies variance by a^{2}: ${scale * scale} · ${variance} = ${answer}.`,
  )
}

function independentDifference(random: RandomInt): TestQuestion {
  const varX = random(1, 9)
  const varY = random(1, 9)
  const a = random(1, 3)
  const b = random(1, 3)
  const answer = a * a * varX + b * b * varY
  const left = a === 1 ? 'X' : `${a}X`
  const right = b === 1 ? 'Y' : `${b}Y`
  return numberQuestion(
    'Variance & covariance',
    `X and Y are independent with Var(X) = ${varX} and Var(Y) = ${varY}. What is Var(${left} − ${right})?`,
    answer,
    `For independent variables the variances add, even for a difference: ${a * a} · ${varX} + ${b * b} · ${varY} = ${answer}.`,
  )
}

function correlatedSum(random: RandomInt): TestQuestion {
  const sigmaX = random(1, 6)
  const sigmaY = random(1, 6)
  const rho = pick([rational(1, 2), rational(-1, 2), rational(1, 4), rational(-1, 4), rational(1, 3), rational(-1, 3)], random)
  const covariance = multiply(rho, rational(sigmaX * sigmaY))
  const answer = add(rational(sigmaX * sigmaX + sigmaY * sigmaY), multiply(rational(2), covariance))
  return numberQuestion(
    'Variance & covariance',
    `SD(X) = ${sigmaX}, SD(Y) = ${sigmaY}, and their correlation is ${fraction(rho)}. What is Var(X + Y)?`,
    answer,
    `Cov(X, Y) = ρ · σ_{X} · σ_{Y} = ${fraction(covariance)}. Var(X + Y) = ${sigmaX * sigmaX} + ${sigmaY * sigmaY} + 2 · ` +
      `(${fraction(covariance)}) = ${fraction(answer)}.`,
  )
}

function correlationFromCovariance(random: RandomInt): TestQuestion {
  const sigmaX = random(1, 8)
  const sigmaY = random(1, 8)
  const rho = pick([rational(1, 2), rational(-1, 2), rational(1, 4), rational(3, 4), rational(-3, 4), rational(1, 5)], random)
  const covariance = multiply(rho, rational(sigmaX * sigmaY))
  return numberQuestion(
    'Variance & covariance',
    `Var(X) = ${sigmaX * sigmaX}, Var(Y) = ${sigmaY * sigmaY}, and Cov(X, Y) = ${fraction(covariance)}. What is the correlation of X and Y?`,
    rho,
    `ρ = Cov/(σ_{X}σ_{Y}) = ${fraction(covariance)}/(${sigmaX} · ${sigmaY}) = ${fraction(rho)}.`,
  )
}

function diversification(random: RandomInt): TestQuestion {
  const assets = pick([2, 4, 5, 10], random)
  const variance = pick([100, 200, 400], random)
  const rho = pick([rational(0), rational(1, 4), rational(1, 2)], random)
  const answer = multiply(rational(variance), add(rational(1, assets), multiply(subtract(ONE, rational(1, assets)), rho)))
  const correlation = rho.num === 0 ? 'independent' : `each pair correlated ${fraction(rho)}`
  return numberQuestion(
    'Variance & covariance',
    `A portfolio splits money equally across ${assets} assets, each with return variance ${variance}, ${correlation}. ` +
      'What is the portfolio’s return variance?',
    answer,
    `Var = σ^{2}(1/n + (1 − 1/n)ρ) = ${variance} · (1/${assets} + ${fraction(subtract(ONE, rational(1, assets)))} · ` +
      `${fraction(rho)}) = ${fraction(answer)}.`,
  )
}

/** Small distributions to compute a variance from by hand. */
const SPLITS = [
  [rational(1, 2), rational(1, 2)],
  [rational(1, 4), rational(1, 2), rational(1, 4)],
  [rational(1, 3), rational(1, 3), rational(1, 3)],
  [rational(1, 4), rational(3, 4)],
]

function varianceFromTable(random: RandomInt): TestQuestion {
  const chances = pick(SPLITS, random)
  // Increasing values with gaps of 1–4, so they never repeat.
  const values = [random(-4, 4)]
  while (values.length < chances.length) values.push(values[values.length - 1] + random(1, 4))
  const mean = sum(values.map((value, index) => multiply(rational(value), chances[index])))
  const meanSquare = sum(values.map((value, index) => multiply(rational(value * value), chances[index])))
  const answer = subtract(meanSquare, multiply(mean, mean))
  const table = values.map((value, index) => `${num(value)} with probability ${fraction(chances[index])}`).join(', ')
  return numberQuestion(
    'Variance & covariance',
    `X is ${table}. What is Var(X)?`,
    answer,
    `E[X] = ${fraction(mean)} and E[X^{2}] = ${fraction(meanSquare)}, so Var(X) = E[X^{2}] − E[X]^{2} = ${fraction(answer)}.`,
  )
}

export const VARIANCE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Var(X + Y) = Var(X) + Var(Y) holds when',
    correct: 'X and Y are uncorrelated',
    wrong: ['Always', 'Only when X and Y have equal variance', 'Only when X = Y'],
    explanation: 'In general Var(X + Y) = Var(X) + Var(Y) + 2Cov(X, Y); the cross term vanishes when Cov = 0.',
  },
  {
    prompt: 'If Cov(X, Y) = 0, then X and Y are',
    correct: 'Uncorrelated, but not necessarily independent',
    wrong: ['Independent', 'Equal', 'Perfectly negatively related'],
    explanation: 'X uniform on {−1, 0, 1} and Y = X^{2} have zero covariance yet Y is a function of X.',
  },
  {
    prompt: 'Correlation always lies between',
    correct: '−1 and 1',
    wrong: ['0 and 1', '−∞ and ∞', '0 and the variance'],
    explanation: 'By Cauchy–Schwarz |Cov(X, Y)| ≤ σ_{X}σ_{Y}; ±1 means a perfect straight-line relationship.',
  },
  {
    prompt: 'Doubling a random variable does what to its standard deviation?',
    correct: 'Doubles it',
    wrong: ['Quadruples it', 'Leaves it unchanged', 'Halves it'],
    explanation: 'SD(2X) = 2·SD(X); the variance is the one that quadruples.',
  },
  {
    prompt: 'Adding many independent assets of equal variance to an equal-weight portfolio makes its variance',
    correct: 'Shrink toward 0, like 1/n',
    wrong: ['Stay the same', 'Grow like n', 'Shrink toward the average covariance only if they’re correlated'],
    explanation: 'Var = σ^{2}/n for independent assets. With correlation ρ it only shrinks to ρσ^{2}, the undiversifiable part.',
  },
]

export const VARIANCE_LESSON: Lesson = {
  keyIdea: [
    'Variance measures spread: the average squared distance from the mean. The standard deviation is its square ' +
      String.raw`root, back in the original units. The quickest way to compute it is \(E[X^2] - E[X]^2\).`,
    String.raw`Shifting doesn’t change spread, and scaling squares: \(\text{Var}(aX + b) = a^2\,\text{Var}(X)\). For ` +
      'a sum, variances add plus twice the covariance. Independent variables have zero covariance, so their ' +
      String.raw`variances simply add, even for a difference: \(\text{Var}(X - Y) = \text{Var}(X) + \text{Var}(Y)\).`,
    'Correlation is covariance rescaled to lie between −1 and 1. Diversification follows from these rules: ' +
      String.raw`averaging \(n\) independent assets, each with variance \(\sigma^2\), gives variance ` +
      String.raw`\(\dfrac{\sigma^2}{n}\).`,
  ],
  formulas: [
    String.raw`\text{Var}(X) = E[X^2] - E[X]^2`,
    String.raw`\text{Var}(aX + b) = a^2\,\text{Var}(X)`,
    String.raw`\text{Var}(X + Y) = \sigma_X^2 + \sigma_Y^2 + 2\rho\,\sigma_X \sigma_Y`,
    String.raw`\rho = \frac{\text{Cov}(X, Y)}{\sigma_X\,\sigma_Y}`,
  ],
  example: {
    problem:
      'You run two strategies whose daily P&L has standard deviations of $3k and $4k. What is the standard deviation ' +
      'of their combined P&L if their correlation is 0? If it is 0.5? If it is −0.5?',
    steps: [
      String.raw`Variance of a sum, in \((\$\text{k})^2\): \(9 + 16 + 2\rho \cdot 3 \cdot 4 = 25 + 24\rho\).`,
      String.raw`\(\rho = 0\): variance 25, so the SD is 5. Standard deviations don’t add (\(3 + 4 = 7\)); variances do.`,
      String.raw`\(\rho = 0.5\): \(25 + 12 = 37\), so the SD is \(\sqrt{37} \approx 6.08\).`,
      String.raw`\(\rho = -0.5\): \(25 - 12 = 13\), so the SD is \(\sqrt{13} \approx 3.61\), less than the second ` +
        'strategy alone. Negative correlation hedges.',
      String.raw`Sanity check: at \(\rho = 1\) the variance is \(49\) and the SD is \(7 = 3 + 4\). SDs only add when ` +
        'perfectly correlated, which is the most risk two positions can have together.',
    ],
    answer: 'About $5k, $6.1k, and $3.6k',
  },
  trap:
    String.raw`Forgetting to square a scale factor, or thinking a difference cancels noise. \(\text{Var}(2X) = ` +
    String.raw`4\,\text{Var}(X)\), not \(2\,\text{Var}(X)\). And for independent \(X\) and \(Y\), \(X - Y\) is just as ` +
    String.raw`noisy as \(X + Y\): \(\text{Var}(X - Y) = \text{Var}(X) + \text{Var}(Y)\).`,
}

// Expectation tricks

function distinctFaces(random: RandomInt): TestQuestion {
  const rolls = random(2, 4)
  const missing = power(rational(5, 6), rolls)
  const answer = multiply(rational(6), subtract(ONE, missing))
  return numberQuestion(
    'Expectation tricks',
    `A fair die is rolled ${rolls} times. What is the expected number of different faces that appear?`,
    answer,
    `Use an indicator for each face: it appears with probability 1 − (5/6)^{${rolls}} = ${fraction(subtract(ONE, missing))}. ` +
      `Six faces: 6 · ${fraction(subtract(ONE, missing))} = ${fraction(answer)}.`,
  )
}

function sharedBirthdays(random: RandomInt): TestQuestion {
  const people = random(5, 40)
  const days = pick([365, 30, 12, 7], random)
  const unit = { 365: 'birthday', 30: 'birth date of the month', 12: 'birth month', 7: 'weekday of birth' }[days]
  const pairs = choose(people, 2)
  const answer = rational(pairs, days)
  return numberQuestion(
    'Expectation tricks',
    `${people} people each have a random ${unit} (${days} equally likely choices). What is the expected number of pairs that share one?`,
    answer,
    `Each of the ${people} choose 2 = ${pairs} pairs matches with probability 1/${days}, so the expectation is ${pairs}/${days} = ${fraction(answer)}.`,
  )
}

function coinPatterns(random: RandomInt): TestQuestion {
  const flips = random(3, 30)
  if (random(0, 1) === 0) {
    const answer = rational(flips + 1, 2)
    return numberQuestion(
      'Expectation tricks',
      `A fair coin is flipped ${flips} times. What is the expected number of runs (maximal blocks of equal results)?`,
      answer,
      `A new run starts at flip 1 and at each later flip that differs from the one before (probability 1/2): ` +
        `1 + ${flips - 1}/2 = ${fraction(answer)}.`,
    )
  }
  const answer = rational(flips - 1, 4)
  return numberQuestion(
    'Expectation tricks',
    `A fair coin is flipped ${flips} times. What is the expected number of times HH appears (overlaps count, so HHH has two)?`,
    answer,
    `Each of the ${flips - 1} neighboring pairs is HH with probability 1/4: ${flips - 1}/4 = ${fraction(answer)}.`,
  )
}

function emptyBoxes(random: RandomInt): TestQuestion {
  const boxes = random(2, 5)
  const balls = random(2, 5)
  const answer = multiply(rational(boxes), power(rational(boxes - 1, boxes), balls))
  return numberQuestion(
    'Expectation tricks',
    `${balls} balls are each tossed into one of ${boxes} boxes at random. What is the expected number of empty boxes?`,
    answer,
    `A box stays empty with probability (${boxes - 1}/${boxes})^{${balls}}; add over ${boxes} boxes: ${fraction(answer)}.`,
  )
}

function cardsBeforeAce(random: RandomInt): TestQuestion {
  const aces = random(1, 4)
  const others = random(6, 48)
  const answer = rational(others, aces + 1)
  return numberQuestion(
    'Expectation tricks',
    `A shuffled pile has ${aces} ${aces === 1 ? 'ace' : 'aces'} and ${others} other cards. What is the expected number of cards before the first ace?`,
    answer,
    `The ${aces} aces split the others into ${aces + 1} gaps, each the same size on average, and each other card is ` +
      `before the first ace with probability 1/${aces + 1}: ${others}/${aces + 1} = ${fraction(answer)}.`,
  )
}

function records(random: RandomInt): TestQuestion {
  const n = random(2, 7)
  const answer = harmonic(n)
  return numberQuestion(
    'Expectation tricks',
    `The numbers 1 to ${n} are shuffled. A “record” is a number bigger than everything before it. What is the expected number of records?`,
    answer,
    `The k-th number is the largest of the first k with probability 1/k, so the expectation is 1 + 1/2 + … + 1/${n} = ${fraction(answer)}.`,
  )
}

function uniformOrderStatistic(random: RandomInt): TestQuestion {
  const n = random(2, 9)
  const which = random(0, 1) === 0 ? 'smallest' : 'largest'
  const answer = which === 'smallest' ? rational(1, n + 1) : rational(n, n + 1)
  return numberQuestion(
    'Expectation tricks',
    `${n} numbers are drawn independently and uniformly from [0, 1]. What is the expected value of the ${which}?`,
    answer,
    `${n} points cut [0, 1] into ${n + 1} pieces of equal expected length 1/${n + 1}, so the ${which} is on average ` +
      `${fraction(answer)}.`,
  )
}

export const EXPECTATION_TRICK_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'For a random variable X taking values 0, 1, 2, …, E[X] equals',
    correct: 'P(X ≥ 1) + P(X ≥ 2) + P(X ≥ 3) + …',
    wrong: ['P(X = 1) + P(X = 2) + …', 'The most likely value', 'P(X > E[X])'],
    explanation: 'The tail-sum formula: X = Σ 1{X ≥ k}, and expectations of indicators are probabilities.',
  },
  {
    prompt: 'An indicator variable 1_{A} has expected value',
    correct: 'P(A)',
    wrong: ['1', '1/2', 'P(A)(1 − P(A))'],
    explanation: 'It’s 1 with probability P(A) and 0 otherwise. (P(A)(1 − P(A)) is its variance.)',
  },
  {
    prompt: 'A stick is broken at two uniform random points. What is the expected length of the shortest piece (stick length 1)?',
    correct: '1/9',
    wrong: ['1/3', '1/6', '1/4'],
    explanation: 'For n pieces from n − 1 uniform cuts, the shortest averages 1/n^{2}: here 1/9.',
  },
  {
    prompt: 'Why can you add expectations of overlapping indicators (like shared-birthday pairs)?',
    correct: 'Linearity of expectation needs no independence',
    wrong: ['The pairs are independent', 'The overlaps cancel out', 'It’s only an approximation'],
    explanation: 'E[Σ X_{i}] = Σ E[X_{i}] always holds; the variance is what needs the dependence.',
  },
  {
    prompt: 'In a random permutation of 10 people’s hats, the expected number who get their own hat back is',
    correct: '1',
    wrong: ['1/10', '10/e', '0'],
    explanation: 'Each person has a 1/10 chance; 10 of them add to 1, for any number of people.',
  },
]

export const EXPECTATION_TRICKS_LESSON: Lesson = {
  keyIdea: [
    'Linearity: expected values add, whether or not the pieces are independent. So to find the expected count of ' +
      'anything, split it into indicators, one for each place the thing could happen, and add their probabilities. ' +
      'Overlapping, dependent indicators are fine.',
    'Symmetry: when items are interchangeable, each is equally likely to be the largest, the first, or the one ' +
      String.raw`chosen. For example, \(n\) uniform points cut \([0, 1]\) into \(n + 1\) pieces, each with expected ` +
      String.raw`length \(\dfrac{1}{n + 1}\).`,
    String.raw`Two more tools: for \(X\) taking values 0, 1, 2, …, \(E[X]\) is the sum of the tail probabilities ` +
      String.raw`\(P(X \ge k)\). And conditioning splits a hard expectation into easier cases.`,
  ],
  formulas: [
    String.raw`E[\text{count}] = \sum_i P(\text{event } i \text{ happens})`,
    String.raw`E[X] = \sum_{k \ge 1} P(X \ge k)`,
    String.raw`E[X] = E[X \mid A]\,P(A) + E[X \mid A^c]\,P(A^c)`,
  ],
  example: {
    problem:
      'The numbers 1 to 10 are shuffled into a row. A “peak” is a number bigger than its neighbors (an end has only ' +
      'one neighbor). What is the expected number of peaks?',
    steps: [
      'Use an indicator for each of the 10 positions: 1 if the number there is a peak. The expected count is the sum ' +
        'of their probabilities.',
      'A middle position is compared with two neighbors. By symmetry each of those three numbers is equally likely ' +
        String.raw`to be the biggest, so it’s a peak with probability \(\dfrac{1}{3}\).`,
      String.raw`An end position has one neighbor, so it’s a peak with probability \(\dfrac{1}{2}\).`,
      String.raw`Add: \(8 \cdot \dfrac{1}{3} + 2 \cdot \dfrac{1}{2} = \dfrac{8}{3} + 1 = \dfrac{11}{3} \approx 3.67\).`,
      String.raw`Check on 3 numbers, where the same method gives \(\dfrac{1}{3} + 2 \cdot \dfrac{1}{2} = \dfrac{4}{3}\). ` +
        'Listing all six orders (123, 132, 213, 231, 312, 321) gives 1, 1, 2, 1, 2, 1 peaks: 8 in all, and ' +
        String.raw`\(\dfrac{8}{6} = \dfrac{4}{3}\).`,
    ],
    answer: String.raw`\(\dfrac{11}{3}\), about 3.67`,
  },
  trap:
    'Treating every position the same. Ends and middles have different numbers of neighbors, so their chances ' +
    String.raw`differ (\(\dfrac{1}{2}\) versus \(\dfrac{1}{3}\) here). Indicator problems come down to getting each ` +
    'position’s probability right, so check the edge cases separately.',
}

// Markov chains & waiting times

/** How much `pattern`'s end overlaps `other`'s start, as Conway's sum of alphabet^{k} over matching k. */
function overlapSum(pattern: string, other: string, alphabet: number): number {
  let total = 0
  for (let k = 1; k <= Math.min(pattern.length, other.length); k++) {
    if (pattern.slice(pattern.length - k) === other.slice(0, k)) total += alphabet ** k
  }
  return total
}

function patternWait(random: RandomInt): TestQuestion {
  const dice = random(0, 3) === 0
  const symbols = dice ? ['1', '2', '3', '4', '5', '6'] : ['H', 'T']
  const length = dice ? 2 : random(2, 4)
  const pattern = Array.from({ length }, () => pick(symbols, random)).join('')
  const alphabet = symbols.length
  const answer = overlapSum(pattern, pattern, alphabet)
  const overlaps = Array.from({ length }, (_, index) => index + 1).filter(
    (k) => pattern.slice(length - k) === pattern.slice(0, k),
  )
  const shown = dice ? pattern.split('').join(' then ') : pattern
  return numberQuestion(
    'Markov chains & waiting times',
    dice
      ? `A fair die is rolled until it shows ${shown} on consecutive rolls. What is the expected number of rolls?`
      : `A fair coin is flipped until ${shown} appears in a row. What is the expected number of flips?`,
    answer,
    `Add ${alphabet}^{k} for every k where the pattern’s last k ${dice ? 'rolls' : 'flips'} match its first k ` +
      `(k = ${overlaps.join(', ')}): ${overlaps.map((k) => `${alphabet}^{${k}}`).join(' + ')} = ${answer}. ` +
      'Setting up states for the progress so far gives the same answer.',
  )
}

function penney(random: RandomInt): TestQuestion {
  const length = random(2, 3)
  const options = length === 2 ? ['HH', 'HT', 'TH', 'TT'] : ['HHH', 'HHT', 'HTH', 'HTT', 'THH', 'THT', 'TTH', 'TTT']
  const first = pick(options, random)
  const second = pick(
    options.filter((option) => option !== first),
    random,
  )
  const firstOdds = overlapSum(second, second, 2) - overlapSum(second, first, 2)
  const secondOdds = overlapSum(first, first, 2) - overlapSum(first, second, 2)
  const answer = rational(firstOdds, firstOdds + secondOdds)
  return numberQuestion(
    'Markov chains & waiting times',
    `A fair coin is flipped until ${first} or ${second} appears. What is the probability ${first} comes first?`,
    answer,
    `Conway’s formula, where L(A,B) adds 2^{k} whenever A’s last k flips equal B’s first k: the odds for ${first} are (L(${second},${second}) − ` +
      `L(${second},${first})) : (L(${first},${first}) − L(${first},${second})) = ${firstOdds} : ${secondOdds}, ` +
      `so the probability is ${fraction(answer)}.`,
  )
}

function twoStateChain(random: RandomInt): TestQuestion {
  const leave = pick([rational(1, 2), rational(1, 3), rational(1, 4), rational(1, 5), rational(2, 5)], random)
  const back = pick([rational(1, 2), rational(1, 3), rational(1, 4), rational(3, 5), rational(1, 10)], random)
  const answer = divide(back, add(leave, back))
  return numberQuestion(
    'Markov chains & waiting times',
    `A market is either calm or volatile each day. A calm day is followed by a volatile one with probability ` +
      `${fraction(leave)}; a volatile day is followed by a calm one with probability ${fraction(back)}. ` +
      'In the long run, what fraction of days are calm?',
    answer,
    `In balance, flow out of calm equals flow in: π_{calm} · ${fraction(leave)} = π_{volatile} · ${fraction(back)}. ` +
      `So π_{calm} = ${fraction(back)}/(${fraction(leave)} + ${fraction(back)}) = ${fraction(answer)}.`,
  )
}

function repeatRoll(random: RandomInt): TestQuestion {
  const sides = pick([4, 6, 8, 10, 20], random)
  const answer = sides + 1
  return numberQuestion(
    'Markov chains & waiting times',
    `A fair ${sides}-sided die is rolled until two consecutive rolls are equal. What is the expected number of rolls?`,
    answer,
    `After the first roll, each new roll matches the one before with probability 1/${sides}, a geometric wait of ` +
      `${sides} more rolls: 1 + ${sides} = ${answer}.`,
  )
}

function absorbingLadder(random: RandomInt): TestQuestion {
  const steps = random(2, 6)
  const stay = pick([rational(1, 2), rational(1, 3), rational(2, 3)], random)
  const answer = multiply(rational(steps), divide(ONE, subtract(ONE, stay)))
  return numberQuestion(
    'Markov chains & waiting times',
    `A frog climbs a ladder of ${steps} rungs. Each second it climbs one rung with probability ` +
      `${fraction(subtract(ONE, stay))} and otherwise stays put. What is the expected number of seconds to reach the top?`,
    answer,
    `Each rung is a geometric wait averaging 1 ÷ ${fraction(subtract(ONE, stay))} = ` +
      `${fraction(divide(ONE, subtract(ONE, stay)))} seconds; ${steps} rungs take ${fraction(answer)}.`,
  )
}

function sumUntilSix(random: RandomInt): TestQuestion {
  const target = random(2, 4)
  const answer = 6 * target
  return numberQuestion(
    'Markov chains & waiting times',
    `A fair die is rolled until it has shown a six ${target} times in total (not necessarily in a row). What is the expected number of rolls?`,
    answer,
    `Each six is a geometric wait of 6 rolls, and the waits add: ${target} · 6 = ${answer}. ` +
      `(${target} sixes in a row would take far longer.)`,
  )
}

export const MARKOV_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The Markov property says the next state depends on',
    correct: 'Only the current state',
    wrong: ['The whole history', 'Only the starting state', 'Nothing; states are independent'],
    explanation: 'Given the present, the past adds no information about the future.',
  },
  {
    prompt: 'In a chain with stationary probability π_{i} for state i, the expected time to return to i is',
    correct: '1/π_{i}',
    wrong: ['π_{i}', '1 − π_{i}', 'The number of states'],
    explanation: 'Kac’s formula: if the chain spends a fraction π_{i} of its time at i, visits come every 1/π_{i} steps on average.',
  },
  {
    prompt: 'Expected flips until HH (fair coin) compared with until HT:',
    correct: 'HH takes longer: 6 versus 4',
    wrong: ['Both take 4', 'Both take 6', 'HT takes longer'],
    explanation: 'A failed HH attempt (HT) sends you back to the start; after H, a failed HT attempt (HH) still ends in H.',
  },
  {
    prompt: 'A symmetric random walk starts at 0. It returns to 0',
    correct: 'With probability 1, but the expected time is infinite',
    wrong: ['With probability 1/2', 'In 2 steps on average', 'Never, almost surely'],
    explanation: 'In one dimension the walk is recurrent, yet the return-time tail is so heavy its mean diverges.',
  },
  {
    prompt: 'An absorbing state is one that',
    correct: 'Can’t be left once entered',
    wrong: ['Is visited most often', 'Is the starting state', 'Has no way in'],
    explanation: 'Its probability of staying is 1, like ruin or a finished pattern in waiting-time problems.',
  },
]

export const MARKOV_LESSON: Lesson = {
  keyIdea: [
    'A Markov chain moves between states, and where it goes next depends only on where it is now. To find an ' +
      'expected waiting time, make a state for each situation that matters (like “the last flip was H”) and write ' +
      'one equation per state: the expected time from here is 1 step plus the average of the expected times from ' +
      'wherever you go next.',
    'Hitting probabilities work the same way without the +1: the chance of winning from a state is the average of ' +
      'the chances from the next states, with 1 at winning states and 0 at losing ones.',
    String.raw`In the long run, a chain settles into a stationary distribution \(\pi\), where the flow into each state ` +
      String.raw`equals the flow out. The expected time to return to state \(i\) is \(\dfrac{1}{\pi_i}\).`,
  ],
  formulas: [
    String.raw`E_s = 1 + \sum_t P(s \to t)\,E_t`,
    String.raw`p_s = \sum_t P(s \to t)\,p_t`,
    String.raw`\pi = \pi P, \qquad E[\text{return to } i] = \frac{1}{\pi_i}`,
  ],
  example: {
    problem: 'A fair coin is flipped until HTH appears. What is the expected number of flips?',
    steps: [
      'Make states for how much of HTH you’ve built so far: Start (nothing useful), H, and HT. You’re done when HTH ' +
        'appears.',
      String.raw`From Start, H moves you to H and T leaves you at Start: \(E_S = 1 + \tfrac{1}{2}E_H + \tfrac{1}{2}E_S\), ` +
        String.raw`so \(E_S = 2 + E_H\).`,
      'From H, another H keeps you at H, since the newest H can still begin HTH; T moves you to HT: ' +
        String.raw`\(E_H = 1 + \tfrac{1}{2}E_H + \tfrac{1}{2}E_{HT}\), so \(E_H = 2 + E_{HT}\).`,
      'From HT, H finishes. T leaves HTT, and no end of that can start HTH, so you’re back to Start: ' +
        String.raw`\(E_{HT} = 1 + \tfrac{1}{2}E_S\).`,
      String.raw`Substitute: \(E_S = 2 + 2 + 1 + \tfrac{1}{2}E_S\), so \(\tfrac{1}{2}E_S = 5\) and \(E_S = 10\). ` +
        String.raw`Then \(E_{HT} = 6\) and \(E_H = 8\), and each equation checks out.`,
    ],
    answer: '10 flips',
  },
  trap:
    'Sending a failed attempt all the way back to Start when part of it can be reused. From H, a second H doesn’t ' +
    'reset you: that H can begin HTH. After each flip, ask: what’s the longest ending of the flips so far that is ' +
    'still the start of the pattern?',
}

/** The four Probability level 2 skills' question pools. */
export const DISTRIBUTIONS_POOL: QuestionPool = {
  generated: [binomialMoments, binomialExactly, geometricFirstSuccess, uniformQuestion, memoryless, poissonMoments, zScore],
  written: DISTRIBUTION_CONCEPTS,
}

export const VARIANCE_POOL: QuestionPool = {
  generated: [
    dieVariance,
    linearTransform,
    independentDifference,
    correlatedSum,
    correlationFromCovariance,
    diversification,
    varianceFromTable,
  ],
  written: VARIANCE_CONCEPTS,
}

export const EXPECTATION_TRICKS_POOL: QuestionPool = {
  generated: [distinctFaces, sharedBirthdays, coinPatterns, emptyBoxes, cardsBeforeAce, records, uniformOrderStatistic],
  written: EXPECTATION_TRICK_CONCEPTS,
}

export const MARKOV_POOL: QuestionPool = {
  generated: [patternWait, penney, twoStateChain, repeatRoll, absorbingLadder, sumUntilSix],
  written: MARKOV_CONCEPTS,
}
