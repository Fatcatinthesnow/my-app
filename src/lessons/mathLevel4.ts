import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, nonzero, num, numberQuestion, paren, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Math level 4: Brownian motion, Itô's lemma, SDEs, and the Black–Scholes PDE. */

const HALF = rational(1, 2)

/** Rates and volatilities as simple fractions, e.g. 1/20 for 5%. */
const RATES = [rational(1, 20), rational(1, 25), rational(1, 10), rational(3, 100), rational(2, 25)]
const VOLATILITIES = [rational(1, 5), rational(1, 10), rational(3, 10), rational(2, 5), rational(1, 4)]

/** A fraction in parentheses when it's negative or has a denominator, for multiplying: "(1/5)". */
function factorText(value: Rational): string {
  return value.num < 0 || value.den !== 1 ? `(${fraction(value)})` : fraction(value)
}

/** "dW" or "3 dW": a positive coefficient, left out when it's 1. */
function scaled(coefficient: number, term: string): string {
  return coefficient === 1 ? term : `${coefficient} ${term}`
}

// Brownian motion

function incrementVariance(random: RandomInt): TestQuestion {
  const s = random(1, 6)
  const t = s + random(1, 6)
  const a = nonzero(-3, 3, random)
  const b = nonzero(-3, 3, random)
  const answer = a * a * t + b * b * s + 2 * a * b * s
  return numberQuestion(
    'Brownian motion',
    `W is a standard Brownian motion. What is Var(${a === 1 ? '' : a === -1 ? '−' : num(a)}W_{${t}} ${b < 0 ? '−' : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}W_{${s}})?`,
    answer,
    `Var(W_{t}) = t and Cov(W_{s}, W_{t}) = min(s, t) = ${s}, so it’s a^{2} · ${t} + b^{2} · ${s} + 2ab · ${s} = ` +
      `${a * a * t} + ${b * b * s} + ${paren(2 * a * b * s)} = ${num(answer)}.`,
  )
}

function brownianMoments(random: RandomInt): TestQuestion {
  const t = random(1, 9)
  const kind = random(0, 2)
  if (kind === 0) {
    const s = random(1, 9)
    const answer = Math.min(s, t)
    return numberQuestion(
      'Brownian motion',
      `What is E[W_{${s}}W_{${t}}] for a standard Brownian motion W?`,
      answer,
      `E[W_{s}W_{t}] = min(s, t): the later value is the earlier one plus an independent increment. Here min(${s}, ${t}) = ${answer}.`,
    )
  }
  if (kind === 1) {
    const answer = 3 * t * t
    return numberQuestion(
      'Brownian motion',
      `What is E[W_{${t}}^{4}] for a standard Brownian motion W?`,
      answer,
      `W_{${t}} ~ N(0, ${t}), and a normal’s fourth moment is 3σ^{4} = 3 · ${t}^{2} = ${answer}.`,
    )
  }
  const s = random(1, 6)
  const later = s + t
  const value = random(-4, 4)
  const answer = value * value + t
  return numberQuestion(
    'Brownian motion',
    `W is a standard Brownian motion with W_{${s}} = ${num(value)}. What is E[W_{${later}}^{2} | W_{${s}} = ${num(value)}]?`,
    answer,
    `W_{${later}} = W_{${s}} + an independent N(0, ${t}) increment, so E[W^{2}] = ${paren(value)}^{2} + ${t} = ${answer}.`,
  )
}

function quadraticVariation(random: RandomInt): TestQuestion {
  const sigma = nonzero(-5, 5, random)
  const horizon = random(1, 12)
  const answer = sigma * sigma * horizon
  return numberQuestion(
    'Brownian motion',
    `X_{t} = ${num(sigma)}W_{t}. What is the quadratic variation of X over [0, ${horizon}]?`,
    answer,
    `(dX)^{2} = ${sigma * sigma}(dW)^{2} = ${sigma * sigma} dt, so ⟨X⟩_{${horizon}} = ${sigma * sigma} · ${horizon} = ${answer}.`,
  )
}

function reflection(random: RandomInt): TestQuestion {
  const tail = pick([rational(1, 10), rational(1, 20), rational(3, 20), rational(1, 5), rational(1, 40)], random)
  const level = random(1, 5)
  const horizon = random(1, 9)
  const answer = multiply(rational(2), tail)
  return numberQuestion(
    'Brownian motion',
    `For a standard Brownian motion, P(W_{${horizon}} ≥ ${level}) = ${fraction(tail)}. What is the probability W reaches ${level} at some time in [0, ${horizon}]?`,
    answer,
    `Reflection principle: a path that touches ${level} is as likely to end above it as below, so P(max ≥ ${level}) = 2P(W_{${horizon}} ≥ ${level}) = ${fraction(answer)}.`,
  )
}

function scaling(random: RandomInt): TestQuestion {
  const factor = pick([4, 9, 16, 25], random)
  const answer = rational(1, Math.sqrt(factor))
  return numberQuestion(
    'Brownian motion',
    `W is a standard Brownian motion. For which c > 0 is B_{t} = cW_{${factor}t} also a standard Brownian motion?`,
    answer,
    `Var(cW_{${factor}t}) = c^{2} · ${factor}t must equal t, so c = 1/√${factor} = ${fraction(answer)}.`,
  )
}

export const BROWNIAN_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Brownian motion paths are',
    correct: 'Continuous everywhere but differentiable nowhere',
    wrong: ['Smooth', 'Piecewise linear', 'Discontinuous jumps'],
    explanation: 'Increments over dt are about √dt in size, so (W_{t+dt} − W_{t})/dt blows up.',
  },
  {
    prompt: 'In stochastic calculus, (dW)^{2} equals',
    correct: 'dt',
    wrong: ['0', 'dW', '(dt)^{2}'],
    explanation: 'Quadratic variation: the squared increments add up to the elapsed time, unlike for smooth paths.',
  },
  {
    prompt: 'Which process is a martingale?',
    correct: 'W_{t}^{2} − t',
    wrong: ['W_{t}^{2}', 'W_{t} + t', 'exp(W_{t})'],
    explanation: 'E[W_{t}^{2}] grows like t, so subtracting t removes the drift. exp(W_{t}) needs a correction: exp(W_{t} − t/2).',
  },
  {
    prompt: 'For s < t, W_{t} − W_{s} is',
    correct: 'Normal with mean 0 and variance t − s, independent of the path up to s',
    wrong: ['Normal with variance t + s', 'Uniform on [s, t]', 'Determined by W_{s}'],
    explanation: 'Independent, stationary, normal increments are the definition of Brownian motion.',
  },
]

export const BROWNIAN_LESSON: Lesson = {
  keyIdea: [
    String.raw`A standard Brownian motion \(W_t\) starts at 0, moves continuously, and has independent normal ` +
      String.raw`increments: for \(s < t\), \(W_t - W_s \sim N(0,\ t - s)\), whatever happened before \(s\). Its ` +
      String.raw`variance grows like \(t\), so its typical size grows like \(\sqrt{t}\).`,
    String.raw`Two values on the same path share their history, so \(\text{Cov}(W_s, W_t) = \min(s, t)\). The trick ` +
      'behind almost every calculation: write the later value as the earlier one plus an independent increment.',
    String.raw`Paths are continuous but nowhere differentiable, and they wiggle so much that their squared changes ` +
      String.raw`add up to the time elapsed: \((dW)^2 = dt\). Brownian motion is a martingale, and the reflection ` +
      'principle says a path that touches a level is as likely to finish above it as below.',
  ],
  formulas: [
    String.raw`W_t - W_s \sim N(0,\ t - s)`,
    String.raw`\text{Cov}(W_s, W_t) = \min(s, t)`,
    String.raw`(dW_t)^2 = dt`,
    String.raw`P\Big(\max_{s \le t} W_s \ge a\Big) = 2\,P(W_t \ge a)`,
  ],
  example: {
    problem: String.raw`What is the probability that \(W_1 > 0\) and \(W_2 > 0\)?`,
    steps: [
      String.raw`They aren’t independent: \(W_2 = W_1 + (W_2 - W_1)\), and only the increment is a fresh, ` +
        String.raw`independent \(N(0, 1)\).`,
      String.raw`Their correlation is \(\dfrac{\min(1, 2)}{\sqrt{1 \cdot 2}} = \dfrac{1}{\sqrt{2}}\).`,
      String.raw`For two standard normals with correlation \(\rho\), ` +
        String.raw`\(P(\text{both} > 0) = \dfrac{1}{4} + \dfrac{\arcsin \rho}{2\pi}\). The \(\tfrac{1}{4}\) is the ` +
        'independent case, and correlation adds the rest.',
      String.raw`Here \(\arcsin \tfrac{1}{\sqrt{2}} = \tfrac{\pi}{4}\), so the probability is ` +
        String.raw`\(\dfrac{1}{4} + \dfrac{1}{8} = \dfrac{3}{8}\).`,
      String.raw`Sanity check: it lies between \(\tfrac{1}{4}\) (independent) and \(\tfrac{1}{2}\) (identical).`,
    ],
    answer: String.raw`\(\tfrac{3}{8}\)`,
  },
  trap:
    String.raw`Treating \(W_s\) and \(W_t\) as independent. Values on the same path are correlated; only ` +
    'increments over non-overlapping intervals are independent. Break every expression into disjoint increments ' +
    'before squaring or multiplying.',
}

// Itô's lemma

function powerDrift(random: RandomInt): TestQuestion {
  const n = random(2, 4)
  const w = random(-3, 3)
  const answer = rational((n * (n - 1)) / 2 * w ** (n - 2))
  return numberQuestion(
    'Itô’s lemma',
    `By Itô’s lemma, d(W_{t}^{${n}}) = ${n}W_{t}^{${n - 1}} dW_{t} + (drift) dt. What is the drift when W_{t} = ${num(w)}?`,
    answer,
    `The extra term is ½f″(W) = ½ · ${n * (n - 1)}W^{${n - 2}}, which at W = ${num(w)} is ${fraction(answer)}.`,
  )
}

function exponentialMartingale(random: RandomInt): TestQuestion {
  const a = nonzero(-4, 4, random)
  const answer = rational(a * a, 2)
  return numberQuestion(
    'Itô’s lemma',
    `For which b is exp(${a === 1 ? '' : a === -1 ? '−' : num(a)}W_{t} − bt) a martingale?`,
    answer,
    `Itô gives drift (a^{2}/2 − b) times the process, with a = ${num(a)}. It vanishes when b = a^{2}/2 = ${fraction(answer)}.`,
  )
}

function squareOfDiffusion(random: RandomInt): TestQuestion {
  const mu = nonzero(-4, 4, random)
  const sigma = random(1, 4)
  const x = random(-5, 5)
  const answer = 2 * mu * x + sigma * sigma
  return numberQuestion(
    'Itô’s lemma',
    `dX_{t} = ${num(mu)} dt + ${scaled(sigma, 'dW_{t}')}. What is the drift of d(X_{t}^{2}) when X_{t} = ${num(x)}?`,
    answer,
    `f = x^{2}: f′ = 2x and f″ = 2, so the drift is 2xμ + ½ · 2σ^{2} = 2 · ${paren(x)} · ${paren(mu)} + ${sigma * sigma} = ${num(answer)}.`,
  )
}

function logDrift(random: RandomInt): TestQuestion {
  const mu = pick(RATES, random)
  const sigma = pick(VOLATILITIES, random)
  const answer = subtract(mu, divide(multiply(sigma, sigma), rational(2)))
  return numberQuestion(
    'Itô’s lemma',
    `S follows dS = ${fraction(mu)}S dt + ${fraction(sigma)}S dW. What is the drift of d(ln S)?`,
    answer,
    `f = ln S: f′ = 1/S, f″ = −1/S^{2}, so d(ln S) = (μ − σ^{2}/2) dt + σ dW = ${fraction(mu)} − ${factorText(sigma)}^{2}/2 = ${fraction(answer)}.`,
  )
}

function itoIntegral(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const horizon = random(1, 9)
    const w = random(-4, 4)
    const answer = rational(w * w - horizon, 2)
    return numberQuestion(
      'Itô’s lemma',
      `If W_{${horizon}} = ${num(w)}, what is the Itô integral ∫₀^{${horizon}} W_{s} dW_{s}?`,
      answer,
      `Itô on W^{2} gives d(W^{2}) = 2W dW + dt, so ∫W dW = (W_{T}^{2} − T)/2 = (${w * w} − ${horizon})/2 = ${fraction(answer)}.`,
    )
  }
  const k = random(0, 2)
  const horizon = random(1, 3)
  const answer = rational(horizon ** (2 * k + 1), 2 * k + 1)
  const integrand = k === 0 ? '1' : k === 1 ? 's' : 's^{2}'
  return numberQuestion(
    'Itô’s lemma',
    `What is the variance of ∫₀^{${horizon}} ${integrand} dW_{s}?`,
    answer,
    `The Itô isometry: Var = ∫₀^{${horizon}} (${integrand})^{2} ds = ${horizon}^{${2 * k + 1}}/${2 * k + 1} = ${fraction(answer)}.`,
  )
}

export const ITO_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Itô’s lemma differs from the ordinary chain rule by the term',
    correct: '½f″(X)σ^{2} dt',
    wrong: ['f′(X) dX', '½f′(X)^{2} dt', 'f″(X) dW'],
    explanation: 'Because (dX)^{2} = σ^{2} dt isn’t negligible, the second-order Taylor term survives.',
  },
  {
    prompt: 'In Itô calculus, dt · dW equals',
    correct: '0',
    wrong: ['dt', 'dW', '(dW)^{2}'],
    explanation: 'It’s of order dt^{3/2}, which vanishes in the limit; only (dW)^{2} = dt survives.',
  },
  {
    prompt: 'An Itô integral ∫₀^{t} H_{s} dW_{s} (with H adapted and square-integrable) is',
    correct: 'A martingale with mean 0',
    wrong: ['Always positive', 'Equal to H_{t}W_{t}', 'Deterministic'],
    explanation: 'Each piece H_{s}ΔW uses H before the increment, so the increments have mean 0 given the past.',
  },
  {
    prompt: 'For GBM S, the expected log return E[ln(S_{T}/S_{0})] is below μT because of',
    correct: 'The −σ^{2}/2 Itô correction (volatility drag)',
    wrong: ['Transaction costs', 'Discounting', 'The reflection principle'],
    explanation: 'Jensen’s inequality in continuous time: the average log return trails the average return by σ^{2}/2.',
  },
]

export const ITO_LESSON: Lesson = {
  keyIdea: [
    String.raw`For a smooth function of Brownian motion the ordinary chain rule falls short. Expand ` +
      String.raw`\(f(W + dW)\) to second order: the \(\tfrac{1}{2}f''\,(dW)^2\) term doesn’t vanish, because ` +
      String.raw`\((dW)^2 = dt\). That extra drift is Itô’s lemma.`,
    String.raw`For a process \(dX = \mu\,dt + \sigma\,dW\), multiply out with the table \((dW)^2 = dt\), ` +
      String.raw`\(dt \cdot dW = 0\), \((dt)^2 = 0\). Then the drift of \(df(X)\) picks up ` +
      String.raw`\(\tfrac{1}{2}\sigma^2 f''\) on top of \(\mu f'\).`,
    String.raw`An Itô integral \(\int H\,dW\) has mean 0 (it is a martingale), and its variance is ` +
      String.raw`\(\int E[H^2]\,dt\), the Itô isometry. A process is a martingale exactly when its \(dt\) term is ` +
      'zero, which makes Itô’s lemma the tool for spotting them.',
  ],
  formulas: [
    String.raw`df(W_t) = f'(W_t)\,dW_t + \tfrac{1}{2}f''(W_t)\,dt`,
    String.raw`df(X_t) = \Big(\mu f' + \tfrac{1}{2}\sigma^2 f''\Big)\,dt + \sigma f'\,dW_t`,
    String.raw`(dW)^2 = dt, \quad dt\,dW = 0`,
    String.raw`\text{Var}\Big(\int_0^t H_s\,dW_s\Big) = \int_0^t E\big[H_s^2\big]\,ds`,
  ],
  example: {
    problem: String.raw`Use Itô’s lemma to evaluate \(\int_0^t W_s\,dW_s\).`,
    steps: [
      String.raw`Ordinary calculus would say \(\tfrac{1}{2}W_t^2\). Test that guess by applying Itô to ` +
        String.raw`\(f(W) = W^2\).`,
      String.raw`Here \(f' = 2W\) and \(f'' = 2\), so \(d(W_t^2) = 2W_t\,dW_t + \tfrac{1}{2} \cdot 2\,dt\), which ` +
        String.raw`is \(2W_t\,dW_t + dt\).`,
      String.raw`Integrate from 0 to \(t\), with \(W_0 = 0\): \(W_t^2 = 2\int_0^t W_s\,dW_s + t\).`,
      String.raw`Solve: \(\int_0^t W_s\,dW_s = \dfrac{W_t^2 - t}{2}\).`,
      String.raw`Check: an Itô integral has mean 0, and since \(E[W_t^2] = t\), the right side does too. The ` +
        String.raw`ordinary-calculus guess averages \(\tfrac{t}{2}\), so it can’t be right.`,
    ],
    answer: String.raw`\(\dfrac{W_t^2 - t}{2}\)`,
  },
  trap:
    String.raw`Dropping the second-order term out of habit. In ordinary calculus \((dx)^2\) is negligible, but ` +
    String.raw`\((dW)^2 = dt\) is as big as the drift. Whenever \(f\) curves (\(f'' \neq 0\)), Itô adds ` +
    String.raw`\(\tfrac{1}{2}\sigma^2 f''\,dt\).`,
}

// SDEs & geometric Brownian motion

function gbmLogMoments(random: RandomInt): TestQuestion {
  const mu = pick(RATES, random)
  const sigma = pick(VOLATILITIES, random)
  const horizon = random(1, 10)
  if (random(0, 1) === 0) {
    const answer = multiply(subtract(mu, divide(multiply(sigma, sigma), rational(2))), rational(horizon))
    return numberQuestion(
      'SDEs & geometric Brownian motion',
      `A stock follows GBM with drift μ = ${fraction(mu)} and volatility σ = ${fraction(sigma)}. What is E[ln(S_{${horizon}}/S_{0})]?`,
      answer,
      `ln S_{T} − ln S_{0} = (μ − σ^{2}/2)T + σW_{T}, so its mean is (${fraction(mu)} − ${factorText(sigma)}^{2}/2) · ${horizon} = ${fraction(answer)}.`,
    )
  }
  const answer = multiply(multiply(sigma, sigma), rational(horizon))
  return numberQuestion(
    'SDEs & geometric Brownian motion',
    `A stock follows GBM with drift μ = ${fraction(mu)} and volatility σ = ${fraction(sigma)}. What is Var(ln(S_{${horizon}}/S_{0}))?`,
    answer,
    `The log return is normal with variance σ^{2}T = ${factorText(sigma)}^{2} · ${horizon} = ${fraction(answer)}; μ doesn’t matter.`,
  )
}

function ouVariance(random: RandomInt): TestQuestion {
  const theta = pick([rational(1, 2), rational(1), rational(2), rational(3), rational(1, 4)], random)
  const sigma = random(1, 4)
  const mean = random(-5, 5)
  if (random(0, 1) === 0) {
    const answer = divide(rational(sigma * sigma), multiply(rational(2), theta))
    return numberQuestion(
      'SDEs & geometric Brownian motion',
      `The Ornstein–Uhlenbeck process dX = ${factorText(theta)}(${num(mean)} − X) dt + ${scaled(sigma, 'dW')} mean-reverts. What is its long-run variance?`,
      answer,
      `The stationary variance of an OU process is σ^{2}/(2θ) = ${sigma * sigma}/(2 · ${fraction(theta)}) = ${fraction(answer)}.`,
    )
  }
  return numberQuestion(
    'SDEs & geometric Brownian motion',
    `The Ornstein–Uhlenbeck process dX = ${factorText(theta)}(${num(mean)} − X) dt + ${scaled(sigma, 'dW')} mean-reverts. What is its long-run mean?`,
    mean,
    `The drift pulls X toward the level where θ(μ − X) = 0, which is ${num(mean)}.`,
  )
}

function arithmeticBrownian(random: RandomInt): TestQuestion {
  const start = random(-10, 10)
  const drift = nonzero(-5, 5, random)
  const volatility = random(1, 4)
  const horizon = random(1, 9)
  if (random(0, 1) === 0) {
    const answer = start + drift * horizon
    return numberQuestion(
      'SDEs & geometric Brownian motion',
      `dX = ${num(drift)} dt + ${scaled(volatility, 'dW')} with X₀ = ${num(start)}. What is E[X_{${horizon}}]?`,
      answer,
      `X_{t} = X₀ + (${num(drift)})t + ${volatility}W_{t}, and E[W_{t}] = 0: ${num(start)} + ${paren(drift)} · ${horizon} = ${num(answer)}.`,
    )
  }
  const answer = volatility * volatility * horizon
  return numberQuestion(
    'SDEs & geometric Brownian motion',
    `dX = ${num(drift)} dt + ${scaled(volatility, 'dW')} with X₀ = ${num(start)}. What is Var(X_{${horizon}})?`,
    answer,
    `Only the ${volatility}W_{t} term is random: Var = ${volatility}^{2} · ${horizon} = ${answer}.`,
  )
}

function gbmSquareDrift(random: RandomInt): TestQuestion {
  const mu = pick(RATES, random)
  const sigma = pick(VOLATILITIES, random)
  const answer = add(multiply(rational(2), mu), multiply(sigma, sigma))
  return numberQuestion(
    'SDEs & geometric Brownian motion',
    `S follows dS = ${fraction(mu)}S dt + ${fraction(sigma)}S dW. Then d(S^{2}) = (k)S^{2} dt + 2σS^{2} dW. What is k?`,
    answer,
    `Itô with f = S^{2}: f′ = 2S and f″ = 2, so the drift is 2S · μS + ½ · 2 · σ^{2}S^{2} = (2μ + σ^{2})S^{2}. k = ${fraction(answer)}.`,
  )
}

export const SDE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Under geometric Brownian motion, a stock price',
    correct: 'Stays positive and is lognormally distributed',
    wrong: ['Can go negative', 'Is normally distributed', 'Mean-reverts to a fixed level'],
    explanation: 'S_{T} = S₀ exp((μ − σ^{2}/2)T + σW_{T}): the exponent is normal, so S_{T} is lognormal.',
  },
  {
    prompt: 'For GBM, compared with its mean, the median of S_{T} is',
    correct: 'Lower',
    wrong: ['Higher', 'Equal', 'Unrelated'],
    explanation: 'The median is S₀ exp((μ − σ^{2}/2)T) and the mean is S₀e^{μT}; the lognormal is skewed right.',
  },
  {
    prompt: 'The Euler–Maruyama method steps an SDE dX = a dt + b dW forward by',
    correct: 'X + aΔt + b√Δt · Z, with Z standard normal',
    wrong: ['X + aΔt + bΔt · Z', 'X + a√Δt + bZ', 'X · e^{aΔt}'],
    explanation: 'A Brownian increment over Δt has standard deviation √Δt, not Δt.',
  },
  {
    prompt: 'In risk-neutral pricing, a GBM stock’s drift μ is replaced by',
    correct: 'The risk-free rate r',
    wrong: ['0', 'σ^{2}/2', 'μ − r'],
    explanation: 'Under the risk-neutral measure every asset earns r on average, which is why option prices don’t depend on μ.',
  },
]

export const SDE_LESSON: Lesson = {
  keyIdea: [
    String.raw`A stochastic differential equation \(dX = a\,dt + b\,dW\) adds random kicks to a steady drift. With ` +
      String.raw`constant \(a\) and \(b\), \(X\) is a straight line plus scaled Brownian motion: normal, with ` +
      String.raw`variance \(b^2 t\). The Ornstein–Uhlenbeck process \(dX = \theta(\mu - X)\,dt + \sigma\,dW\) ` +
      String.raw`instead pulls back toward \(\mu\), a model for spreads and interest rates.`,
    String.raw`Stocks use geometric Brownian motion, \(dS = \mu S\,dt + \sigma S\,dW\), where returns rather than ` +
      String.raw`dollar moves are random. Itô’s lemma on \(\ln S\) turns the log price into a Brownian motion with ` +
      String.raw`drift \(\mu - \tfrac{1}{2}\sigma^2\), so \(S_T\) is lognormal and never negative.`,
    String.raw`That \(-\tfrac{1}{2}\sigma^2\) splits the mean from the median. The mean grows at \(\mu\), lifted by ` +
      String.raw`rare big winners, while the median grows only at \(\mu - \tfrac{1}{2}\sigma^2\). For pricing, ` +
      String.raw`the risk-neutral drift replaces \(\mu\) with \(r\). On a computer, Euler–Maruyama steps \(X\) ` +
      String.raw`forward by \(a\,\Delta t + b\sqrt{\Delta t}\,Z\) with \(Z\) standard normal.`,
  ],
  formulas: [
    String.raw`dS = \mu S\,dt + \sigma S\,dW`,
    String.raw`S_T = S_0 \exp\Big(\big(\mu - \tfrac{1}{2}\sigma^2\big)T + \sigma W_T\Big)`,
    String.raw`\ln\frac{S_T}{S_0} \sim N\Big(\big(\mu - \tfrac{1}{2}\sigma^2\big)T,\ \sigma^2 T\Big)`,
    String.raw`E[S_T] = S_0\,e^{\mu T}`,
  ],
  example: {
    problem:
      String.raw`A stock follows GBM with \(\mu = 8\%\) and \(\sigma = 40\%\) a year, starting at $100. After one ` +
      'year, what is its expected price, and what is the chance it finishes above $100?',
    steps: [
      String.raw`The expected price grows at \(\mu\): \(E[S_1] = 100\,e^{0.08} \approx 108.33\) dollars.`,
      String.raw`The log return is normal with mean \(\mu - \tfrac{1}{2}\sigma^2 = 0.08 - 0.08 = 0\) and standard ` +
        String.raw`deviation \(\sigma\sqrt{T} = 0.4\).`,
      'Finishing above $100 means a positive log return. Its distribution is centered at exactly 0, so the chance ' +
        'is 50%.',
      String.raw`So the median price is \(100\,e^{0} = 100\) dollars while the mean is about 108: a few big winners ` +
        'lift the average, but the typical path goes nowhere.',
    ],
    answer: 'About $108.33 expected, but only a 50% chance of finishing above $100',
  },
  trap:
    String.raw`Using \(\mu\) as the growth rate of the log price. Itô’s lemma takes \(\tfrac{1}{2}\sigma^2\) off, ` +
    String.raw`so \(E[\ln S_T]\) grows at \(\mu - \tfrac{1}{2}\sigma^2\). For volatile assets the gap is big: at ` +
    '40% volatility it is 8% a year.',
}

// Black–Scholes PDE

function thetaFromPde(random: RandomInt): TestQuestion {
  const rate = pick(RATES, random)
  const sigma = pick(VOLATILITIES, random)
  // Small prices keep S²Γ a small whole number, so Θ stays workable by hand.
  const spot = pick([10, 20], random)
  const value = random(2, 20)
  const delta = pick([rational(1, 2), rational(1, 4), rational(3, 4), rational(3, 5)], random)
  const gamma = pick([rational(1, 100), rational(1, 50), rational(1, 20)], random)
  const diffusion = multiply(multiply(HALF, multiply(sigma, sigma)), multiply(rational(spot * spot), gamma))
  const answer = subtract(subtract(multiply(rate, rational(value)), multiply(multiply(rate, rational(spot)), delta)), diffusion)
  return numberQuestion(
    'Black–Scholes PDE',
    `An option has V = ${value}, Δ = ${fraction(delta)}, Γ = ${fraction(gamma)} at S = ${spot}, with r = ${fraction(rate)} and σ = ${fraction(sigma)}. ` +
      'What is Θ = ∂V/∂t, from the Black–Scholes PDE?',
    answer,
    `Θ + ½σ^{2}S^{2}Γ + rSΔ − rV = 0, so Θ = rV − rSΔ − ½σ^{2}S^{2}Γ = ${fraction(multiply(rate, rational(value)))} − ` +
      `${fraction(multiply(multiply(rate, rational(spot)), delta))} − ${fraction(diffusion)} = ${fraction(answer)}.`,
  )
}

function finiteDifference(random: RandomInt): TestQuestion {
  const step = pick([1, 2, 5], random)
  const spot = random(5, 20) * step
  const values = [random(1, 10), 0, 0]
  values[1] = values[0] + random(1, 6)
  values[2] = values[1] + random(values[1] - values[0], values[1] - values[0] + 4)
  const askGamma = random(0, 1) === 0
  const [down, middle, up] = values
  if (askGamma) {
    const answer = rational(up - 2 * middle + down, step * step)
    return numberQuestion(
      'Black–Scholes PDE',
      `On a grid with step ${step}, an option is worth ${down}, ${middle}, and ${up} at S = ${spot - step}, ${spot}, and ${spot + step}. ` +
        `What is the central-difference estimate of Γ at S = ${spot}?`,
      answer,
      `Γ ≈ (V(S + h) − 2V(S) + V(S − h))/h^{2} = (${up} − ${2 * middle} + ${down})/${step * step} = ${fraction(answer)}.`,
    )
  }
  const answer = rational(up - down, 2 * step)
  return numberQuestion(
    'Black–Scholes PDE',
    `On a grid with step ${step}, an option is worth ${down}, ${middle}, and ${up} at S = ${spot - step}, ${spot}, and ${spot + step}. ` +
      `What is the central-difference estimate of Δ at S = ${spot}?`,
    answer,
    `Δ ≈ (V(S + h) − V(S − h))/(2h) = (${up} − ${down})/${2 * step} = ${fraction(answer)}.`,
  )
}

function explicitStability(random: RandomInt): TestQuestion {
  const dx = pick([rational(1, 10), rational(1, 5), rational(1, 20), rational(1, 4)], random)
  const diffusion = pick([rational(1), rational(1, 2), rational(2)], random)
  const answer = divide(multiply(dx, dx), multiply(rational(2), diffusion))
  return numberQuestion(
    'Black–Scholes PDE',
    `The explicit finite-difference scheme for u_{t} = ${diffusion.num === 1 && diffusion.den === 1 ? '' : factorText(diffusion)}u_{xx} is stable when κΔt/Δx^{2} ≤ 1/2 (κ the diffusion coefficient). With Δx = ${fraction(dx)}, what is the largest stable Δt?`,
    answer,
    `Δt ≤ Δx^{2}/(2κ) = ${factorText(dx)}^{2}/(2 · ${fraction(diffusion)}) = ${fraction(answer)}. Halving Δx forces Δt to drop by 4.`,
  )
}

function hedgeRatio(random: RandomInt): TestQuestion {
  const contracts = random(1, 20) * 100
  const delta = pick([rational(1, 2), rational(1, 4), rational(3, 4), rational(2, 5), rational(3, 5), rational(-1, 2)], random)
  const exposure = multiply(rational(contracts), delta)
  // Calls (positive delta) are hedged by shorting shares; puts (negative delta) by buying them.
  const action = delta.num > 0 ? 'short' : 'buy'
  const shares = rational(Math.abs(exposure.num), exposure.den)
  return numberQuestion(
    'Black–Scholes PDE',
    `You own options on ${contracts} shares, each with delta ${fraction(delta)}. To be delta-neutral (the Black–Scholes hedge), how many shares do you ${action}?`,
    shares,
    `Π = V − ΔS removes the dW risk. Your delta is ${contracts} · ${factorText(delta)} = ${fraction(exposure)}, so ${action} ${fraction(shares)} shares.`,
  )
}

export const BLACK_SCHOLES_PDE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The Black–Scholes PDE does not contain',
    correct: 'The stock’s expected return μ',
    wrong: ['The volatility σ', 'The risk-free rate r', 'The option’s gamma'],
    explanation: 'Delta hedging cancels the dW term, and with it any dependence on μ.',
  },
  {
    prompt: 'With a change of variables, the Black–Scholes PDE becomes',
    correct: 'The heat equation',
    wrong: ['The wave equation', 'Laplace’s equation', 'A linear ODE in t only'],
    explanation: 'Log price and time-to-expiry turn it into u_{τ} = u_{xx}, whose solution with a step payoff gives N(d₂).',
  },
  {
    prompt: 'A European call’s Black–Scholes PDE is solved backward from',
    correct: 'The payoff max(S − K, 0) at expiry',
    wrong: ['Today’s price', 'S = K at time 0', 'V = 0 everywhere at expiry'],
    explanation: 'The terminal condition is the payoff; boundary conditions are V = 0 at S = 0 and V ≈ S − Ke^{−r(T−t)} for large S.',
  },
  {
    prompt: 'Which function solves the Black–Scholes PDE?',
    correct: 'V = S (just holding the stock)',
    wrong: ['V = S^{2}', 'V = e^{t}', 'V = constant ≠ 0'],
    explanation: 'For V = S: Θ = 0, Γ = 0, Δ = 1, and rS · 1 − rS = 0. A constant would need to grow at rate r.',
  },
]

/** The four Math level 4 skills' question pools. */
export const BLACK_SCHOLES_PDE_LESSON: Lesson = {
  keyIdea: [
    String.raw`Hold an option and short \(\Delta = \dfrac{\partial V}{\partial S}\) shares. Over an instant the ` +
      String.raw`\(dW\) terms cancel, so the position is riskless and must earn the risk-free rate. Writing that out ` +
      String.raw`with Itô’s lemma gives the Black–Scholes PDE. The stock’s drift \(\mu\) drops out: only \(\sigma\) ` +
      String.raw`and \(r\) remain.`,
    String.raw`Read the PDE as a budget. With rates near zero, \(\Theta \approx -\tfrac{1}{2}\sigma^2S^2\Gamma\): a ` +
      String.raw`delta-hedged long option earns \(\tfrac{1}{2}\Gamma(\Delta S)^2\) from moves and pays theta for ` +
      'time. You profit if the stock moves more than its implied volatility predicts, and lose if it moves less.',
    String.raw`It is solved backward in time from the payoff at expiry, \(\max(S - K, 0)\) for a call. A change of ` +
      String.raw`variables turns it into the heat equation. Numerically, finite differences on a grid of \(S\) and ` +
      String.raw`\(t\) estimate \(\Delta\) and \(\Gamma\) from neighboring values.`,
  ],
  formulas: [
    String.raw`\Theta + \tfrac{1}{2}\sigma^2S^2\,\Gamma + rS\,\Delta - rV = 0`,
    String.raw`\Pi = V - \Delta S`,
    String.raw`\text{hedged P\&L} \approx \tfrac{1}{2}\Gamma\,(\Delta S)^2 + \Theta\,\Delta t`,
  ],
  example: {
    problem:
      String.raw`You are long a delta-hedged option on a $100 stock, with \(\Gamma = 0.05\) per dollar and theta of ` +
      '−$0.08 a day, and rates near zero. How big a daily stock move do you need to break even, and what implied ' +
      'volatility does that correspond to?',
    steps: [
      String.raw`Over a day the hedged position earns \(\tfrac{1}{2}\Gamma(\Delta S)^2\) from the move and loses ` +
        '$0.08 to time.',
      String.raw`Break even when \(\tfrac{1}{2} \cdot 0.05\,(\Delta S)^2 = 0.08\), so \((\Delta S)^2 = 3.2\) and ` +
        String.raw`\(\Delta S \approx 1.79\) dollars.`,
      String.raw`With \(r = 0\) the PDE says \(\Theta = -\tfrac{1}{2}\sigma^2S^2\Gamma\), so the break-even move is ` +
        String.raw`\(\sigma S\sqrt{\Delta t}\) for one day: exactly the move implied volatility prices in.`,
      String.raw`A trading day is \(\Delta t = \tfrac{1}{256}\) of a year, so \(\sqrt{\Delta t} = \tfrac{1}{16}\) and ` +
        String.raw`\(\sigma = \dfrac{16 \cdot 1.79}{100} \approx 28.6\%\). Days with bigger moves pay you; smaller ones ` +
        'cost you.',
    ],
    answer: 'About $1.79 a day, which is about 28.6% implied volatility',
  },
  trap:
    'Thinking the option’s value depends on the stock’s expected return. The hedge removes all exposure to ' +
    String.raw`direction, so \(\mu\) never enters the PDE: two traders who disagree about \(\mu\) still agree on the ` +
    String.raw`price if they agree on \(\sigma\).`,
}

export const BROWNIAN_POOL: QuestionPool = {
  generated: [incrementVariance, brownianMoments, quadraticVariation, reflection, scaling],
  written: BROWNIAN_CONCEPTS,
}

export const ITO_POOL: QuestionPool = {
  generated: [powerDrift, exponentialMartingale, squareOfDiffusion, logDrift, itoIntegral],
  written: ITO_CONCEPTS,
}

export const SDE_POOL: QuestionPool = {
  generated: [gbmLogMoments, ouVariance, arithmeticBrownian, gbmSquareDrift],
  written: SDE_CONCEPTS,
}

export const BLACK_SCHOLES_PDE_POOL: QuestionPool = {
  generated: [thetaFromPde, finiteDifference, explicitStability, hedgeRatio],
  written: BLACK_SCHOLES_PDE_CONCEPTS,
}
