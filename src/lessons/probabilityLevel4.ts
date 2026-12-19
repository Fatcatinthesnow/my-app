import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { choose, divide, fraction, nonzero, num, numberQuestion, ONE, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Probability level 4: martingales, random walks, time series, and volatility models. */

function power(base: Rational, exponent: number): Rational {
  return rational(base.num ** exponent, base.den ** exponent)
}

/** A fraction in parentheses when negative, for dividing by it: "(−3/4)". */
function signed(value: Rational): string {
  return value.num < 0 ? `(${fraction(value)})` : fraction(value)
}

/** Ups probability p as a fraction for walks with drift. */
const BIASED_UPS = [rational(2, 3), rational(1, 3), rational(3, 4), rational(1, 4)]

// Martingales & optional stopping

function fairExit(random: RandomInt): TestQuestion {
  const target = random(3, 20)
  const start = random(1, target - 1)
  const answer = rational(start, target)
  return numberQuestion(
    'Martingales & optional stopping',
    `You start with $${start} and bet $1 on fair coin flips until you have $${target} or $0. What is the probability you reach $${target}?`,
    answer,
    `Your wealth is a martingale, so by optional stopping its expected final value is still ${start}: ` +
      `${target} · P(win) = ${start}, giving P = ${fraction(answer)}.`,
  )
}

function fairDuration(random: RandomInt): TestQuestion {
  const target = random(3, 20)
  const start = random(1, target - 1)
  const answer = start * (target - start)
  return numberQuestion(
    'Martingales & optional stopping',
    `You start with $${start} and bet $1 on fair coin flips until you have $${target} or $0. What is the expected number of flips?`,
    answer,
    `S_{n}^{2} − n is a martingale. Optional stopping gives E[τ] = E[S_{τ}^{2}] − ${start}^{2} = ${target}^{2} · ${start}/${target} − ` +
      `${start * start} = ${start} · ${target - start} = ${answer}.`,
  )
}

function compensator(random: RandomInt): TestQuestion {
  const up = random(1, 6)
  const down = random(1, 6)
  const p = pick([rational(1, 2), rational(1, 3), rational(2, 3), rational(1, 4), rational(3, 4)], random)
  const drift = subtract(multiply(p, rational(up)), multiply(subtract(ONE, p), rational(down)))
  return numberQuestion(
    'Martingales & optional stopping',
    `Each step, X goes up ${up} with probability ${fraction(p)} or down ${down} otherwise. For which c is X_{n} − cn a martingale?`,
    drift,
    `Subtract the expected step: c = ${fraction(p)} · ${up} − ${fraction(subtract(ONE, p))} · ${down} = ${fraction(drift)}.`,
  )
}

function polyaUrn(random: RandomInt): TestQuestion {
  const red = random(1, 8)
  const blue = random(1, 8)
  const draws = random(10, 500)
  const answer = rational(red, red + blue)
  return numberQuestion(
    'Martingales & optional stopping',
    `An urn starts with ${red} red and ${blue} blue balls. Each draw, you put the ball back with another of its color. ` +
      `What is the expected fraction of red balls after ${draws} draws?`,
    answer,
    `In Pólya’s urn the red fraction is a martingale, so its expectation never moves from ${red}/${red + blue} = ${fraction(answer)}.`,
  )
}

function waldSum(random: RandomInt): TestQuestion {
  const sides = pick([4, 6, 8, 10, 12, 20], random)
  const answer = rational(sides * (sides + 1), 2)
  return numberQuestion(
    'Martingales & optional stopping',
    `A fair ${sides}-sided die is rolled until it shows ${sides}. What is the expected total of all the rolls, including the last?`,
    answer,
    `Wald’s identity: E[total] = E[number of rolls] · E[one roll] = ${sides} · ${fraction(rational(sides + 1, 2))} = ${fraction(answer)}.`,
  )
}

export const MARTINGALE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A process M_{n} is a martingale when',
    correct: 'E[M_{n+1} | everything up to n] = M_{n}',
    wrong: ['M_{n} never decreases', 'Its increments are independent', 'E[M_{n}] grows linearly'],
    explanation: 'A fair game: given the past, the expected next value is the current value.',
  },
  {
    prompt: 'Doubling your bet after each loss on a fair game guarantees a profit',
    correct: 'Only with unlimited money and time, which breaks optional stopping’s conditions',
    wrong: ['Always', 'Never, because the game is fair', 'Only if the first bet wins'],
    explanation: 'Optional stopping needs a bounded stopping time or bounded losses; real bankrolls cap the doubling and the expected profit is 0.',
  },
  {
    prompt: 'Under the risk-neutral measure, a stock’s discounted price is',
    correct: 'A martingale',
    wrong: ['Always increasing', 'Constant', 'A random walk with positive drift'],
    explanation: 'That’s what makes pricing work: a derivative’s price is the discounted risk-neutral expectation of its payoff.',
  },
  {
    prompt: 'A stopping time is a random time τ where',
    correct: 'Whether τ = n can be decided from information up to time n',
    wrong: ['τ is fixed in advance', 'τ is independent of the process', 'τ is the time of the maximum'],
    explanation: '“The first time S hits 10” is a stopping time; “the time S peaks” needs the future, so it isn’t.',
  },
]

export const MARTINGALE_LESSON: Lesson = {
  keyIdea: [
    String.raw`A martingale is a fair game: given everything so far, the expected next value equals the current ` +
      String.raw`one, \(E[M_{n+1} \mid \text{history}] = M_n\). Your wealth betting on fair coins is one; so is a ` +
      'discounted stock price under the risk-neutral measure.',
    String.raw`A stopping time \(\tau\) is a rule for when to stop that uses only what has happened so far, never ` +
      String.raw`the future. Optional stopping says that if the game is bounded (or ends in finite expected time ` +
      String.raw`with bounded steps), stopping can’t change the average: \(E[M_\tau] = M_0\).`,
    'That turns hard questions into one line. Find a quantity that is a martingale, write down its value when the ' +
      'game ends, and set its expectation equal to its starting value. It is also the proof that no stopping rule ' +
      'beats a fair game.',
  ],
  formulas: [
    String.raw`E[M_{n+1} \mid M_0, \ldots, M_n] = M_n`,
    String.raw`E[M_\tau] = E[M_0]`,
    String.raw`E\Big[\sum_{i=1}^{\tau} X_i\Big] = E[\tau]\,E[X]`,
  ],
  example: {
    problem:
      'A shuffled deck is turned over one card at a time. Before any card you may say “the next one is red”, once. ' +
      'You win if it is. Can any strategy, such as waiting until more red cards than black remain, win more than ' +
      'half the time?',
    steps: [
      String.raw`Let \(R_n\) be the fraction of red cards among those still face down after \(n\) cards. At the ` +
        String.raw`start \(R_0 = \tfrac{26}{52} = \tfrac{1}{2}\).`,
      String.raw`\(R_n\) is a martingale: the next card is red with probability \(R_n\), and the expected fraction ` +
        'of red among what remains after it comes out equal to the fraction before.',
      String.raw`If you call at time \(\tau\), you win with probability \(R_\tau\), the fraction of red left at that ` +
        String.raw`moment. So your chance of winning is \(E[R_\tau]\).`,
      String.raw`The game ends within 52 cards and \(R\) stays between 0 and 1, so optional stopping applies: ` +
        String.raw`\(E[R_\tau] = R_0 = \tfrac{1}{2}\).`,
      'Every strategy wins exactly half the time. Waiting for a red-heavy deck helps when it happens, but you may ' +
        'wait into a black-heavy one instead, and the two cancel.',
    ],
    answer: String.raw`No: every strategy wins with probability exactly \(\tfrac{1}{2}\)`,
  },
  trap:
    'Applying optional stopping when its conditions fail. “Bet until you are $1 ahead” stops for sure on a fair ' +
    'coin, yet its expected gain is $1, not 0, because the losses along the way are unbounded. Check that the game ' +
    'is bounded or ends in finite expected time with bounded steps.',
}

// Random walks & gambler's ruin

function biasedRuin(random: RandomInt): TestQuestion {
  const p = pick(BIASED_UPS, random)
  const ratio = divide(subtract(ONE, p), p)
  const target = random(2, 5)
  const start = random(1, target - 1)
  const answer = divide(subtract(ONE, power(ratio, start)), subtract(ONE, power(ratio, target)))
  return numberQuestion(
    'Random walks & gambler’s ruin',
    `You start with $${start} and bet $1 at a time, winning each bet with probability ${fraction(p)}, until you have $${target} or $0. ` +
      `What is the probability you reach $${target}?`,
    answer,
    `With r = q/p = ${fraction(ratio)}, r^{S} is a martingale, so P = (1 − r^{${start}})/(1 − r^{${target}}) = ` +
      `${signed(subtract(ONE, power(ratio, start)))} ÷ ${signed(subtract(ONE, power(ratio, target)))} = ${fraction(answer)}.`,
  )
}

function driftMoments(random: RandomInt): TestQuestion {
  const p = pick([...BIASED_UPS, rational(3, 5), rational(2, 5)], random)
  const steps = random(2, 30) * 4
  if (random(0, 1) === 0) {
    const answer = multiply(rational(steps), subtract(multiply(rational(2), p), ONE))
    return numberQuestion(
      'Random walks & gambler’s ruin',
      `A walk steps +1 with probability ${fraction(p)} and −1 otherwise. What is its expected position after ${steps} steps?`,
      answer,
      `Each step averages ${fraction(p)} − ${fraction(subtract(ONE, p))} = ${fraction(subtract(multiply(rational(2), p), ONE))}; ` +
        `${steps} steps give ${fraction(answer)}.`,
    )
  }
  const answer = multiply(rational(4 * steps), multiply(p, subtract(ONE, p)))
  return numberQuestion(
    'Random walks & gambler’s ruin',
    `A walk steps +1 with probability ${fraction(p)} and −1 otherwise. What is the variance of its position after ${steps} steps?`,
    answer,
    `One step has variance 1 − (2p − 1)^{2} = 4p(1 − p) = ${fraction(multiply(rational(4), multiply(p, subtract(ONE, p))))}; ` +
      `independent steps add: ${fraction(answer)}.`,
  )
}

function hittingTime(random: RandomInt): TestQuestion {
  const p = pick([rational(2, 3), rational(3, 4), rational(3, 5), rational(4, 5)], random)
  const level = random(1, 20)
  const answer = divide(rational(level), subtract(multiply(rational(2), p), ONE))
  return numberQuestion(
    'Random walks & gambler’s ruin',
    `A walk from 0 steps +1 with probability ${fraction(p)} and −1 otherwise. What is the expected time to first reach ${level}?`,
    answer,
    `It drifts up ${fraction(subtract(multiply(rational(2), p), ONE))} per step on average; by Wald, ${level} = ` +
      `${fraction(subtract(multiply(rational(2), p), ONE))} · E[τ], so E[τ] = ${fraction(answer)}.`,
  )
}

function returnToZero(random: RandomInt): TestQuestion {
  const half = random(1, 4)
  const steps = 2 * half
  const ways = choose(steps, half)
  const answer = rational(ways, 2 ** steps)
  return numberQuestion(
    'Random walks & gambler’s ruin',
    `A symmetric ±1 random walk starts at 0. What is the probability it is back at 0 after ${steps} steps?`,
    answer,
    `It needs exactly ${half} ups among ${steps} steps: (${steps} choose ${half})/2^{${steps}} = ${ways}/${2 ** steps} = ${fraction(answer)}.`,
  )
}

function ballot(random: RandomInt): TestQuestion {
  const loser = random(1, 30)
  const winner = loser + random(1, 20)
  const answer = rational(winner - loser, winner + loser)
  return numberQuestion(
    'Random walks & gambler’s ruin',
    `Candidate A gets ${winner} votes and B gets ${loser}, counted in random order. What is the probability A is strictly ahead throughout the count?`,
    answer,
    `The ballot theorem (a reflection argument): (a − b)/(a + b) = ${winner - loser}/${winner + loser} = ${fraction(answer)}.`,
  )
}

export const RANDOM_WALK_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A simple symmetric random walk returns to its start with probability 1 in',
    correct: 'One and two dimensions, but not three',
    wrong: ['Every dimension', 'Only one dimension', 'No dimension'],
    explanation: 'Pólya’s theorem: “a drunk man finds his way home, but a drunk bird may get lost forever.”',
  },
  {
    prompt: 'A gambler with finite money plays a fair game against a casino with unlimited money. Eventually the gambler',
    correct: 'Goes broke with probability 1',
    wrong: ['Breaks even on average and survives', 'Doubles their money with probability 1/2', 'Wins with probability 1/2'],
    explanation: 'Ruin probability is 1 − a/N, which goes to 1 as the opponent’s wealth N → ∞.',
  },
  {
    prompt: 'The reflection principle counts paths that touch a level by',
    correct: 'Flipping the path after its first touch, matching them with paths ending beyond the level',
    wrong: ['Reversing time', 'Multiplying by 2 for every step', 'Ignoring paths below zero'],
    explanation: 'It gives P(max S_{k} ≥ a) = 2P(S_{n} ≥ a) (adjusted at ties) and the ballot theorem.',
  },
  {
    prompt: 'For an unfavorable game you must play until rich or ruined, the best strategy is usually',
    correct: 'Bold play: bet as much as you can',
    wrong: ['Timid play: bet the minimum', 'Alternate bet sizes', 'Bet sizes don’t matter'],
    explanation: 'Fewer bets means the house edge has fewer chances to grind you down.',
  },
]

export const RANDOM_WALK_LESSON: Lesson = {
  keyIdea: [
    String.raw`A simple random walk steps +1 with probability \(p\) and −1 with probability \(q = 1 - p\). After ` +
      String.raw`\(n\) steps its mean is \(n(p - q)\) and its variance \(4npq\). A symmetric walk wanders about ` +
      String.raw`\(\sqrt{n}\) from where it started.`,
    'Gambler’s ruin asks which of two levels the walk hits first. In a fair game, starting at s and stopping at 0 or ' +
      String.raw`N, you reach N with probability s/N. In an unfair one, \((q/p)^{S}\) is a martingale, and the ` +
      'odds against you grow exponentially with the distance: a gambler in a game with a small house edge should bet ' +
      'big and play few rounds.',
    'Counting paths answers many walk questions. The reflection principle maps every path that touches a level onto ' +
      'a mirror-image path by flipping it after the first touch, so paths that touch can be counted from where paths ' +
      'end.',
  ],
  formulas: [
    String.raw`E[S_n] = n(p - q), \quad \text{Var}(S_n) = 4npq`,
    String.raw`P(\text{reach } N \text{ before } 0) = \frac{1 - (q/p)^s}{1 - (q/p)^N}`,
    String.raw`P\big(\max_{k \le n} S_k \ge a\big) = P(S_n \ge a) + P(S_n > a)`,
  ],
  example: {
    problem:
      'A fair ±1 walk starts at 0 and takes 4 steps. What is the probability it reaches +2 at some point? Count it ' +
      'directly, then check with reflection.',
    steps: [
      'There are 2⁴ = 16 equally likely paths. Count those that touch +2.',
      'Starting up, up reaches +2 at once: 4 paths (any last two steps). Starting up, down returns to 0 and then needs ' +
        'up, up: 1 path. Starting down, up likewise needs up, up: 1 path. Starting down, down can’t get back to +2.',
      String.raw`That is \(4 + 1 + 1 = 6\) paths, so the probability is \(\tfrac{6}{16} = \tfrac{3}{8}\).`,
      String.raw`Reflection: \(P(S_4 \ge 2) = P(S_4 = 2) + P(S_4 = 4) = \tfrac{4}{16} + \tfrac{1}{16}\), and ` +
        String.raw`\(P(S_4 > 2) = P(S_4 = 4) = \tfrac{1}{16}\).`,
      String.raw`Adding: \(\tfrac{5}{16} + \tfrac{1}{16} = \tfrac{6}{16} = \tfrac{3}{8}\), matching the count. Paths ` +
        'ending at +2 or above touched it; each one ending below that touched it is the mirror of one ending above.',
    ],
    answer: String.raw`\(\tfrac{3}{8}\)`,
  },
  trap:
    'Expecting a fair walk to come back toward where it started. It has no memory: after a run of +1 steps, the ' +
    'expected future position is where it is now, not 0. Only its average distance from the start grows, like the ' +
    'square root of time.',
}

// Time series

const AR_COEFFICIENTS = [rational(1, 2), rational(-1, 2), rational(1, 3), rational(2, 3), rational(3, 4), rational(-1, 4)]

function arMean(random: RandomInt): TestQuestion {
  const phi = pick(AR_COEFFICIENTS, random)
  const c = nonzero(-10, 10, random)
  const answer = divide(rational(c), subtract(ONE, phi))
  return numberQuestion(
    'Time series',
    `X_{t} = ${num(c)} + (${fraction(phi)})X_{t−1} + ε_{t}, with ε mean-zero noise. What is the long-run mean of X?`,
    answer,
    `In the long run μ = ${num(c)} + (${fraction(phi)})μ, so μ = ${num(c)}/(1 − (${fraction(phi)})) = ${fraction(answer)}.`,
  )
}

function arVariance(random: RandomInt): TestQuestion {
  const phi = pick(AR_COEFFICIENTS, random)
  const noise = random(1, 9)
  const answer = divide(rational(noise), subtract(ONE, multiply(phi, phi)))
  return numberQuestion(
    'Time series',
    `X_{t} = (${fraction(phi)})X_{t−1} + ε_{t}, where the noise has variance ${noise}. What is the stationary variance of X?`,
    answer,
    `Var(X) = φ^{2}Var(X) + ${noise}, so Var(X) = ${noise}/(1 − φ^{2}) = ${noise} ÷ ${fraction(subtract(ONE, multiply(phi, phi)))} = ${fraction(answer)}.`,
  )
}

function arAutocorrelation(random: RandomInt): TestQuestion {
  const phi = pick(AR_COEFFICIENTS, random)
  const lag = random(1, 3)
  const answer = power(phi, lag)
  return numberQuestion(
    'Time series',
    `For the stationary AR(1) X_{t} = (${fraction(phi)})X_{t−1} + ε_{t}, what is the autocorrelation at lag ${lag}?`,
    answer,
    `An AR(1)’s autocorrelation at lag k is φ^{k} = (${fraction(phi)})^{${lag}} = ${fraction(answer)}.`,
  )
}

function arForecast(random: RandomInt): TestQuestion {
  const phi = pick([rational(1, 2), rational(1, 3), rational(2, 3), rational(3, 4)], random)
  const mean = random(0, 20)
  const now = mean + random(-12, 12)
  const horizon = random(1, 3)
  const answer = add(rational(mean), multiply(power(phi, horizon), rational(now - mean)))
  return numberQuestion(
    'Time series',
    `A spread follows an AR(1) with mean ${mean} and coefficient ${fraction(phi)}. It is ${num(now)} today. What is the forecast ${horizon} ${horizon === 1 ? 'step' : 'steps'} ahead?`,
    answer,
    `The gap from the mean shrinks by φ each step: ${mean} + (${fraction(phi)})^{${horizon}} · (${num(now)} − ${mean}) = ${fraction(answer)}.`,
  )
}

function maMoments(random: RandomInt): TestQuestion {
  const theta = pick([rational(1, 2), rational(-1, 2), rational(1, 3), rational(2), rational(-2, 3)], random)
  const noise = random(1, 9)
  if (random(0, 1) === 0) {
    const answer = multiply(rational(noise), add(ONE, multiply(theta, theta)))
    return numberQuestion(
      'Time series',
      `X_{t} = ε_{t} + (${fraction(theta)})ε_{t−1}, where the noise has variance ${noise}. What is Var(X)?`,
      answer,
      `The two noise terms are independent: ${noise}(1 + θ^{2}) = ${noise} · ${fraction(add(ONE, multiply(theta, theta)))} = ${fraction(answer)}.`,
    )
  }
  const answer = divide(theta, add(ONE, multiply(theta, theta)))
  return numberQuestion(
    'Time series',
    `X_{t} = ε_{t} + (${fraction(theta)})ε_{t−1}. What is the lag-1 autocorrelation of X?`,
    answer,
    `Cov(X_{t}, X_{t−1}) = θσ^{2} and Var = (1 + θ^{2})σ^{2}, so ρ₁ = θ/(1 + θ^{2}) = ${fraction(answer)}.`,
  )
}

function unitRootVariance(random: RandomInt): TestQuestion {
  const daily = random(1, 9)
  const days = random(2, 60)
  const answer = daily * days
  return numberQuestion(
    'Time series',
    `A price follows a random walk (a unit root) with daily change variance ${daily}. What is the variance of its change over ${days} days?`,
    answer,
    `Independent daily changes add: ${days} · ${daily} = ${answer}. The variance keeps growing, so the price has no fixed level to revert to.`,
  )
}

export const TIME_SERIES_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'An AR(1) process X_{t} = φX_{t−1} + ε_{t} is stationary when',
    correct: '|φ| < 1',
    wrong: ['φ > 0', 'φ = 1', '|φ| > 1'],
    explanation: 'Shocks then fade geometrically. φ = 1 is a random walk (unit root), where shocks last forever.',
  },
  {
    prompt: 'The autocorrelation function of an MA(q) process',
    correct: 'Cuts off to zero after lag q',
    wrong: ['Decays geometrically forever', 'Is constant', 'Cuts off after lag 1 always'],
    explanation: 'Observations more than q apart share no noise terms. An AR process’s ACF decays instead.',
  },
  {
    prompt: 'An augmented Dickey–Fuller test checks for',
    correct: 'A unit root (non-stationarity)',
    wrong: ['Heteroskedasticity', 'Normality of returns', 'Seasonality only'],
    explanation: 'Its null hypothesis is a unit root; rejecting it supports mean reversion, as in pairs trading.',
  },
  {
    prompt: 'Weak stationarity means',
    correct: 'Constant mean and variance, and autocovariance depending only on the lag',
    wrong: ['The series never changes', 'Values are independent', 'The series is normally distributed'],
    explanation: 'The statistical behavior doesn’t drift over time, which is what makes past data informative.',
  },
]

export const TIME_SERIES_LESSON: Lesson = {
  keyIdea: [
    String.raw`A time series is stationary when its mean, variance, and autocorrelations stay the same over time. ` +
      String.raw`The AR(1) model \(X_t = c + \phi X_{t-1} + \varepsilon_t\) is the workhorse: with \(|\phi| < 1\) it ` +
      String.raw`is stationary, pulled toward the mean \(\mu = \dfrac{c}{1 - \phi}\) and losing a factor of \(\phi\) ` +
      'of any gap each step.',
    String.raw`At \(\phi = 1\) it is a random walk, a unit root, with no level to return to and a variance that ` +
      'grows forever. Prices usually look like this; spreads between related assets sometimes don’t, and that is ' +
      'what pairs traders hope for. The augmented Dickey–Fuller test checks for a unit root.',
    String.raw`Recognize models by their autocorrelations. An AR(1) has \(\rho_k = \phi^k\), decaying gradually. An ` +
      String.raw`MA(q) model, \(X_t = \varepsilon_t + \theta_1\varepsilon_{t-1} + \cdots\), has autocorrelation ` +
      String.raw`that cuts off to zero after lag \(q\).`,
  ],
  formulas: [
    String.raw`X_t = c + \phi X_{t-1} + \varepsilon_t, \quad \mu = \frac{c}{1 - \phi}`,
    String.raw`E[X_{t+h} \mid X_t] = \mu + \phi^h\,(X_t - \mu)`,
    String.raw`\text{half-life} = \frac{\ln \tfrac{1}{2}}{\ln \phi}`,
  ],
  example: {
    problem:
      String.raw`A pairs trader fits an AR(1) to the daily spread between two stocks and finds \(\phi = 0.9\). How ` +
      String.raw`many days until a gap from the mean is expected to halve? What if the estimate were \(\phi = 0.99\)?`,
    steps: [
      String.raw`Each day the expected gap is multiplied by \(\phi\), so after \(h\) days it is \(\phi^h\) times its ` +
        'size today.',
      String.raw`Halved when \(\phi^h = \tfrac{1}{2}\): \(h = \dfrac{\ln 0.5}{\ln 0.9} = \dfrac{-0.693}{-0.105} \approx 6.6\) days.`,
      String.raw`With \(\phi = 0.99\): \(h = \dfrac{-0.693}{-0.01005} \approx 69\) days, ten times longer.`,
      String.raw`Close to \(\phi = 1\) the half-life explodes, and an estimate of 0.99 may really be a unit root with ` +
        'no reversion at all. That is when to run a Dickey–Fuller test before trusting the trade.',
    ],
    answer: String.raw`About 6.6 days at \(\phi = 0.9\); about 69 days at \(\phi = 0.99\)`,
  },
  trap:
    'Finding a high correlation between two prices and calling it a relationship. Two independent random walks ' +
    'often show large correlations by chance. Test whether the spread between them is stationary, not whether the ' +
    'prices move together.',
}

// Volatility models

function ruleOfSixteen(random: RandomInt): TestQuestion {
  const daily = rational(random(1, 12), pick([1, 2, 4], random))
  if (random(0, 1) === 0) {
    const answer = multiply(daily, rational(16))
    return numberQuestion(
      'Volatility models',
      `A stock’s daily volatility is ${fraction(daily)}%. Using 256 trading days a year, what is its annual volatility, in percent?`,
      answer,
      `Volatility grows with √time: ${fraction(daily)}% · √256 = ${fraction(daily)} · 16 = ${fraction(answer)}%.`,
    )
  }
  const annual = multiply(daily, rational(16))
  return numberQuestion(
    'Volatility models',
    `An option implies ${fraction(annual)}% annual volatility. Using 256 trading days a year, what daily move (one standard deviation, in percent) does that imply?`,
    daily,
    `Divide by √256 = 16 (the trader’s “rule of 16”): ${fraction(annual)}/16 = ${fraction(daily)}%.`,
  )
}

/** GARCH(1,1) settings (ω in daily variance units, α, β) with α + β < 1. */
const GARCH_SETTINGS: [Rational, Rational, Rational][] = [
  [rational(1, 10), rational(1, 10), rational(4, 5)],
  [rational(1, 20), rational(1, 20), rational(9, 10)],
  [rational(1, 5), rational(1, 5), rational(7, 10)],
  [rational(3, 100), rational(1, 10), rational(17, 20)],
  [rational(1, 50), rational(3, 50), rational(9, 10)],
]

function garchLongRun(random: RandomInt): TestQuestion {
  const [omega, alpha, beta] = pick(GARCH_SETTINGS, random)
  const answer = divide(omega, subtract(ONE, add(alpha, beta)))
  return numberQuestion(
    'Volatility models',
    `A GARCH(1,1) model has ω = ${fraction(omega)}, α = ${fraction(alpha)}, β = ${fraction(beta)}. What is its long-run variance?`,
    answer,
    `In the long run σ^{2} = ω + (α + β)σ^{2}, so σ^{2} = ω/(1 − α − β) = ${fraction(omega)} ÷ ${fraction(subtract(ONE, add(alpha, beta)))} = ${fraction(answer)}.`,
  )
}

function garchNextDay(random: RandomInt): TestQuestion {
  const [omega, alpha, beta] = pick(GARCH_SETTINGS, random)
  const variance = random(1, 4)
  const shock = random(0, 4)
  const answer = add(omega, add(multiply(alpha, rational(shock * shock)), multiply(beta, rational(variance))))
  return numberQuestion(
    'Volatility models',
    `GARCH(1,1) with ω = ${fraction(omega)}, α = ${fraction(alpha)}, β = ${fraction(beta)}. Today’s variance is ${variance} and today’s return was ${shock}. ` +
      'What is tomorrow’s variance forecast?',
    answer,
    `σ^{2}_{t+1} = ω + αr^{2}_{t} + βσ^{2}_{t} = ${fraction(omega)} + ${fraction(alpha)} · ${shock * shock} + ${fraction(beta)} · ${variance} = ${fraction(answer)}.`,
  )
}

function ewma(random: RandomInt): TestQuestion {
  const lambda = pick([rational(9, 10), rational(4, 5), rational(47, 50), rational(3, 4)], random)
  const variance = random(1, 9)
  const shock = random(0, 5)
  const answer = add(multiply(lambda, rational(variance)), multiply(subtract(ONE, lambda), rational(shock * shock)))
  return numberQuestion(
    'Volatility models',
    `An exponentially weighted variance uses λ = ${fraction(lambda)}. The current estimate is ${variance}, and today’s return is ${shock}. What is the updated estimate?`,
    answer,
    `σ^{2}_{new} = λσ^{2} + (1 − λ)r^{2} = ${fraction(lambda)} · ${variance} + ${fraction(subtract(ONE, lambda))} · ${shock * shock} = ${fraction(answer)}.`,
  )
}

function archVariance(random: RandomInt): TestQuestion {
  const omega = rational(random(1, 9), 10)
  const alpha = pick([rational(1, 2), rational(1, 4), rational(1, 5), rational(3, 5)], random)
  const answer = divide(omega, subtract(ONE, alpha))
  return numberQuestion(
    'Volatility models',
    `An ARCH(1) model has σ^{2}_{t} = ${fraction(omega)} + (${fraction(alpha)})r^{2}_{t−1}. What is its unconditional variance?`,
    answer,
    `Taking expectations, v = ${fraction(omega)} + (${fraction(alpha)})v, so v = ${fraction(omega)} ÷ ${fraction(subtract(ONE, alpha))} = ${fraction(answer)}.`,
  )
}

export const VOLATILITY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Volatility clustering means',
    correct: 'Large moves tend to follow large moves, and calm follows calm',
    wrong: ['Volatility is constant', 'Returns are autocorrelated in sign', 'Volatility always rises over time'],
    explanation: 'Squared returns are autocorrelated even when returns themselves aren’t, which GARCH captures.',
  },
  {
    prompt: 'Compared with a normal distribution, daily stock returns have',
    correct: 'Fatter tails (kurtosis above 3)',
    wrong: ['Thinner tails', 'Exactly normal tails', 'No tails'],
    explanation: 'Extreme days happen far more often than a normal model predicts.',
  },
  {
    prompt: 'In GARCH(1,1), α + β close to 1 means',
    correct: 'Volatility shocks are very persistent',
    wrong: ['Volatility is constant', 'Shocks die out in a day', 'The model explodes immediately'],
    explanation: 'Persistence α + β sets how slowly variance decays back to its long-run level; it must stay below 1.',
  },
  {
    prompt: 'The leverage effect is',
    correct: 'Volatility tends to rise more after price drops than after rises',
    wrong: ['Leverage always lowers volatility', 'Volatility rises with interest rates', 'Prices rise when volatility rises'],
    explanation: 'Falling prices raise firms’ leverage and fear; asymmetric models like GJR-GARCH and EGARCH capture it.',
  },
]

/** The four Probability level 4 skills' question pools. */
export const VOLATILITY_LESSON: Lesson = {
  keyIdea: [
    'Volatility clusters: calm days follow calm days and wild days follow wild ones, even though the direction of ' +
      'returns is hard to predict. Returns also have fat tails, with big moves far more common than a normal ' +
      'distribution allows, and in stocks volatility tends to rise when prices fall (the leverage effect).',
    String.raw`Models update a variance estimate each day. An exponentially weighted average keeps a fraction ` +
      String.raw`\(\lambda\) of yesterday’s estimate and adds \(1 - \lambda\) of today’s squared return. GARCH(1,1) ` +
      String.raw`also adds a constant \(\omega\), which pulls the forecast back toward a long-run variance ` +
      String.raw`\(V = \dfrac{\omega}{1 - \alpha - \beta}\).`,
    String.raw`The persistence \(\alpha + \beta\) says how long a shock lasts: forecasts revert toward \(V\) by a ` +
      String.raw`factor of \(\alpha + \beta\) each day. Near 1, a spike in volatility fades slowly. Convert between ` +
      'daily and annual volatility with the rule of 16.',
  ],
  formulas: [
    String.raw`\sigma_{t+1}^2 = \omega + \alpha\,r_t^2 + \beta\,\sigma_t^2`,
    String.raw`V = \frac{\omega}{1 - \alpha - \beta}`,
    String.raw`E\big[\sigma_{t+k}^2\big] = V + (\alpha + \beta)^{k-1}\big(\sigma_{t+1}^2 - V\big)`,
  ],
  example: {
    problem:
      String.raw`A GARCH(1,1) model has a long-run daily variance of 1 (in squared percent) and \(\alpha + \beta = 0.95\). ` +
      'After a crash, tomorrow’s variance is forecast at 4. What variance does it forecast 10 days after tomorrow, ' +
      'and how long until half of the extra variance has faded?',
    steps: [
      'The extra variance tomorrow is 4 − 1 = 3 above the long-run level.',
      String.raw`Each day it shrinks by a factor of 0.95, so 10 days later it is \(3 \cdot 0.95^{10} \approx 3 \cdot 0.60 = 1.8\).`,
      String.raw`The forecast is \(1 + 1.8 = 2.8\): a daily volatility of \(\sqrt{2.8} \approx 1.67\%\), down from ` +
        String.raw`\(\sqrt{4} = 2\%\) and still well above the long-run 1%.`,
      String.raw`Half of the excess is gone when \(0.95^k = \tfrac{1}{2}\): \(k = \dfrac{\ln 0.5}{\ln 0.95} \approx 13.5\) days.`,
    ],
    answer: 'A variance of about 2.8 (1.67% daily volatility); the shock’s half-life is about 13.5 days',
  },
  trap:
    'Scaling one day’s volatility by the square root of time when volatility is high. The rule assumes constant ' +
    'variance, but after a shock GARCH expects variance to fall back, so a month’s risk is less than today’s daily ' +
    'volatility times √21.',
}

export const MARTINGALES_POOL: QuestionPool = {
  generated: [fairExit, fairDuration, compensator, polyaUrn, waldSum],
  written: MARTINGALE_CONCEPTS,
}

export const RANDOM_WALKS_POOL: QuestionPool = {
  generated: [biasedRuin, driftMoments, hittingTime, returnToZero, ballot],
  written: RANDOM_WALK_CONCEPTS,
}

export const TIME_SERIES_POOL: QuestionPool = {
  generated: [arMean, arVariance, arAutocorrelation, arForecast, maMoments, unitRootVariance],
  written: TIME_SERIES_CONCEPTS,
}

export const VOLATILITY_POOL: QuestionPool = {
  generated: [ruleOfSixteen, garchLongRun, garchNextDay, ewma, archVariance],
  written: VOLATILITY_CONCEPTS,
}
