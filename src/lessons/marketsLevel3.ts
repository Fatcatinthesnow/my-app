import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, nonzero, num, numberQuestion, ONE, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Markets level 3: option payoffs, binomial trees, Black–Scholes, and the Greeks. */

const HALF = rational(1, 2)
/** The trader’s ATM shortcut: N′(0) = 1/√(2π) ≈ 0.4. */
const ATM_FACTOR = rational(2, 5)

/** Expiries (in years) with whole square roots, so σ√T stays exact. */
const EXPIRIES: { years: Rational; root: Rational; name: string }[] = [
  { years: rational(1, 4), root: HALF, name: '3 months' },
  { years: rational(1), root: ONE, name: '1 year' },
  { years: rational(1, 16), root: rational(1, 4), name: '1/16 of a year (about 3 weeks)' },
  { years: rational(4), root: rational(2), name: '4 years' },
]

function positive(value: number): number {
  return Math.max(value, 0)
}

// Payoffs & put–call parity

const STRUCTURES: { name: (k: number, width: number) => string; payoff: (spot: number, k: number, width: number) => number; formula: string }[] = [
  { name: (k) => `a call with strike ${k}`, payoff: (s, k) => positive(s - k), formula: 'max(S − K, 0)' },
  { name: (k) => `a put with strike ${k}`, payoff: (s, k) => positive(k - s), formula: 'max(K − S, 0)' },
  { name: (k) => `a straddle (call + put) with strike ${k}`, payoff: (s, k) => Math.abs(s - k), formula: '|S − K|' },
  {
    name: (k, width) => `a bull call spread (long the ${k} call, short the ${k + width} call)`,
    payoff: (s, k, width) => positive(s - k) - positive(s - k - width),
    formula: 'max(S − K₁, 0) − max(S − K₂, 0)',
  },
  {
    name: (k, width) => `a bear put spread (long the ${k} put, short the ${k - width} put)`,
    payoff: (s, k, width) => positive(k - s) - positive(k - width - s),
    formula: 'max(K₁ − S, 0) − max(K₂ − S, 0)',
  },
]

function payoffAtExpiry(random: RandomInt): TestQuestion {
  const structure = pick(STRUCTURES, random)
  const strike = random(4, 12) * 10
  const width = pick([5, 10, 20], random)
  const spot = strike + random(-30, 30)
  const answer = structure.payoff(spot, strike, width)
  return numberQuestion(
    'Payoffs & put–call parity',
    `At expiry the stock is $${spot}. What is the payoff of ${structure.name(strike, width)}?`,
    answer,
    `Payoff = ${structure.formula} at S = ${spot}: ${answer}.`,
  )
}

function parityPut(random: RandomInt): TestQuestion {
  const strike = random(4, 12) * 10
  const discount = pick([ONE, rational(19, 20), rational(24, 25), rational(9, 10)], random)
  const spot = strike + random(-10, 10)
  // S − K·D ≥ −10 here, so a put of at least 11 keeps the call positive.
  const put = rational(random(11, 20))
  // C − P = S − K·D.
  const call = add(put, subtract(rational(spot), multiply(rational(strike), discount)))
  const askCall = random(0, 1) === 0
  return numberQuestion(
    'Payoffs & put–call parity',
    askCall
      ? `S = $${spot}, K = $${strike}, the discount factor to expiry is ${fraction(discount)}, and the European put costs $${fraction(put)}. What must the call cost?`
      : `S = $${spot}, K = $${strike}, the discount factor to expiry is ${fraction(discount)}, and the European call costs $${fraction(call)}. What must the put cost?`,
    askCall ? call : put,
    `Put–call parity: C − P = S − K·D = ${spot} − ${strike} · ${fraction(discount)} = ${fraction(subtract(rational(spot), multiply(rational(strike), discount)))}. ` +
      `So ${askCall ? `C = ${fraction(put)} + that = ${fraction(call)}` : `P = ${fraction(call)} − that = ${fraction(put)}`}.`,
  )
}

function straddleBreakeven(random: RandomInt): TestQuestion {
  const strike = random(4, 15) * 10
  const call = random(2, 9)
  const put = random(2, 9)
  const upper = random(0, 1) === 0
  const answer = upper ? strike + call + put : strike - call - put
  return numberQuestion(
    'Payoffs & put–call parity',
    `You buy a $${strike} straddle: the call costs $${call} and the put $${put}. What is the ${upper ? 'upper' : 'lower'} breakeven price at expiry?`,
    answer,
    `You need the stock to move by the total premium, $${call + put}: ${strike} ${upper ? '+' : '−'} ${call + put} = ${answer}.`,
  )
}

function spreadMaxProfit(random: RandomInt): TestQuestion {
  const low = random(4, 12) * 10
  const width = pick([5, 10, 20], random)
  const debit = rational(random(1, width * 2 - 1), 2)
  const askProfit = random(0, 1) === 0
  const answer = askProfit ? subtract(rational(width), debit) : debit
  return numberQuestion(
    'Payoffs & put–call parity',
    `You buy the $${low} call and sell the $${low + width} call for a net $${fraction(debit)}. What is your maximum ${askProfit ? 'profit' : 'loss'} per share?`,
    answer,
    askProfit
      ? `The spread pays at most the width, $${width}, when S ≥ ${low + width}; minus the $${fraction(debit)} paid: ${fraction(answer)}.`
      : `If S ≤ ${low} both calls expire worthless and you lose what you paid: ${fraction(answer)}.`,
  )
}

function parityArbitrage(random: RandomInt): TestQuestion {
  const strike = random(4, 10) * 10
  const spot = strike + random(-5, 5)
  // S − K ≥ −5, so a put of at least 9 keeps the fair call at 4 or more, and the quoted call positive.
  const put = random(9, 14)
  const fairCall = put + spot - strike
  const call = fairCall + nonzero(-3, 3, random)
  const answer = Math.abs(call - fairCall)
  return numberQuestion(
    'Payoffs & put–call parity',
    `Rates are zero. S = $${spot}, K = $${strike}, the put is $${put}, and the call is $${call}. What riskless profit per share does a parity trade lock in?`,
    answer,
    `Parity says C = P + S − K = ${fairCall}. The call is ${call > fairCall ? 'rich: sell it, buy the put and the stock' : 'cheap: buy it, sell the put and short the stock'}, locking in $${answer}.`,
  )
}

export const PAYOFF_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Owning the stock and selling a call on it (a covered call) has the same payoff as',
    correct: 'Selling a put (plus cash)',
    wrong: ['Buying a put', 'Buying a call', 'Owning the stock alone'],
    explanation: 'By parity, S − C = K·D − P: the covered call is a short put plus a bond.',
  },
  {
    prompt: 'A long straddle profits when',
    correct: 'The stock moves a lot in either direction',
    wrong: ['The stock stays near the strike', 'The stock only rises', 'Volatility falls'],
    explanation: 'It’s a bet on realized movement exceeding the premium paid, a long-volatility position.',
  },
  {
    prompt: 'The most a buyer of a call can lose is',
    correct: 'The premium paid',
    wrong: ['Unlimited', 'The strike price', 'The stock price'],
    explanation: 'Selling a naked call is what has unlimited loss.',
  },
  {
    prompt: 'Put–call parity holds for',
    correct: 'European options with the same strike and expiry',
    wrong: ['Any two options on the same stock', 'American options exactly', 'Only at-the-money options'],
    explanation: 'Early exercise turns it into inequalities for American options.',
  },
]

export const PAYOFF_LESSON: Lesson = {
  keyIdea: [
    String.raw`A call gives the right to buy at the strike \(K\), so at expiry it pays \(\max(S - K, 0)\); a put gives ` +
      String.raw`the right to sell and pays \(\max(K - S, 0)\). Buyers can lose at most the premium they paid. ` +
      'Sellers collect the premium and take on the risk.',
    'Draw every position as a payoff diagram at expiry and add the pieces: a straddle (call plus put) profits from a ' +
      'big move either way, a call spread caps both gain and loss, and stock plus a short call (a covered call) ' +
      'looks just like a short put.',
    String.raw`A call minus a put at the same strike and expiry pays \(S - K\) in every case, exactly like owning the ` +
      String.raw`stock and owing \(K\). So their prices must match: \(C - P = S - K e^{-rT}\). This put–call parity ` +
      'holds for European options whatever the model, and any gap is an arbitrage.',
  ],
  formulas: [
    String.raw`\text{call} = \max(S_T - K,\ 0), \quad \text{put} = \max(K - S_T,\ 0)`,
    String.raw`C - P = S - K e^{-rT}`,
    String.raw`\text{box}(K_1, K_2) \text{ pays } K_2 - K_1 \text{ always}`,
  ],
  example: {
    problem:
      'You buy the 90 call, sell the 110 call, buy the 110 put, and sell the 90 put, all with the same expiry. What ' +
      'does this pay at expiry? With zero rates, the four together cost $19.50. What should you do?',
    steps: [
      'The calls form a call spread paying between 0 and 20: nothing below 90, S − 90 in between, and 20 above 110.',
      'The puts form a put spread paying 20 below 90, 110 − S in between, and nothing above 110.',
      'Add them: below 90 it is 0 + 20; between, (S − 90) + (110 − S) = 20; above 110, 20 + 0. Always 20.',
      'A guaranteed $20 at expiry is worth $20 today with zero rates (and 20 discounted otherwise). This “box” costs ' +
        '$19.50, so buy it and lock in 50 cents.',
    ],
    answer: 'It always pays $20; buy it at $19.50 for a riskless 50 cents',
  },
  trap:
    'Forgetting the premium when finding where a trade breaks even. A straddle bought for $6 needs the stock to move ' +
    'more than $6 from the strike, in either direction, before it makes money at expiry.',
}

// Binomial trees

/** One-step tree settings: up factor, down factor, and the per-step rate, with d < 1 + r < u. */
const TREES: { up: Rational; down: Rational; rate: Rational }[] = [
  { up: rational(6, 5), down: rational(4, 5), rate: rational(0) },
  { up: rational(5, 4), down: rational(4, 5), rate: rational(0) },
  { up: rational(11, 10), down: rational(9, 10), rate: rational(0) },
  { up: rational(6, 5), down: rational(9, 10), rate: rational(1, 20) },
  { up: rational(3, 2), down: rational(1, 2), rate: rational(0) },
  { up: rational(5, 4), down: rational(9, 10), rate: rational(1, 10) },
]

function riskNeutralProbability(random: RandomInt): TestQuestion {
  const { up, down, rate } = pick(TREES, random)
  const answer = divide(subtract(add(ONE, rate), down), subtract(up, down))
  return numberQuestion(
    'Binomial trees',
    `A stock moves up by ×${fraction(up)} or down by ×${fraction(down)} each step; the rate per step is ${fraction(rate)}. What is the risk-neutral probability of an up move?`,
    answer,
    `q = (1 + r − d)/(u − d) = (${fraction(add(ONE, rate))} − ${fraction(down)})/(${fraction(up)} − ${fraction(down)}) = ${fraction(answer)}.`,
  )
}

function oneStepCall(random: RandomInt): TestQuestion {
  const { up, down, rate } = pick(TREES, random)
  const spot = pick([100, 50, 20, 200], random)
  const upPrice = multiply(rational(spot), up)
  const downPrice = multiply(rational(spot), down)
  const strike = spot
  const isPut = random(0, 1) === 0
  const payoffUp = isPut ? rational(0) : subtract(upPrice, rational(strike))
  const payoffDown = isPut ? subtract(rational(strike), downPrice) : rational(0)
  const q = divide(subtract(add(ONE, rate), down), subtract(up, down))
  const answer = divide(add(multiply(q, payoffUp), multiply(subtract(ONE, q), payoffDown)), add(ONE, rate))
  return numberQuestion(
    'Binomial trees',
    `S = ${spot}, and in one step it goes to ${fraction(upPrice)} or ${fraction(downPrice)}. The rate per step is ${fraction(rate)}. What is the price of an at-the-money (K = ${strike}) ${isPut ? 'put' : 'call'}?`,
    answer,
    `q = ${fraction(q)}. The payoffs are ${fraction(payoffUp)} (up) and ${fraction(payoffDown)} (down), so the price is ` +
      `(${fraction(q)} · ${fraction(payoffUp)} + ${fraction(subtract(ONE, q))} · ${fraction(payoffDown)})/${fraction(add(ONE, rate))} = ${fraction(answer)}.`,
  )
}

function hedgeRatio(random: RandomInt): TestQuestion {
  const { up, down } = pick(TREES, random)
  const spot = pick([100, 50, 20], random)
  const strike = spot + pick([-5, 0, 5], random)
  const upPrice = multiply(rational(spot), up)
  const downPrice = multiply(rational(spot), down)
  const payoffUp = subtract(upPrice, rational(strike))
  const payoffDownRaw = subtract(downPrice, rational(strike))
  const payoffDown = payoffDownRaw.num > 0 ? payoffDownRaw : rational(0)
  const positiveUp = payoffUp.num > 0 ? payoffUp : rational(0)
  const answer = divide(subtract(positiveUp, payoffDown), subtract(upPrice, downPrice))
  return numberQuestion(
    'Binomial trees',
    `S = ${spot} moves to ${fraction(upPrice)} or ${fraction(downPrice)}. How many shares replicate one call with strike ${strike} (its delta)?`,
    answer,
    `Δ = (C_{u} − C_{d})/(S_{u} − S_{d}) = (${fraction(positiveUp)} − ${fraction(payoffDown)})/(${fraction(upPrice)} − ${fraction(downPrice)}) = ${fraction(answer)}.`,
  )
}

function twoStepCall(random: RandomInt): TestQuestion {
  const { up, down } = pick(TREES.filter((tree) => tree.rate.num === 0), random)
  const spot = 100
  const strike = pick([90, 100, 110], random)
  const q = divide(subtract(ONE, down), subtract(up, down))
  const finals = [
    { price: multiply(rational(spot), multiply(up, up)), weight: multiply(q, q) },
    { price: multiply(rational(spot), multiply(up, down)), weight: multiply(rational(2), multiply(q, subtract(ONE, q))) },
    { price: multiply(rational(spot), multiply(down, down)), weight: multiply(subtract(ONE, q), subtract(ONE, q)) },
  ]
  const answer = finals.reduce((total, { price, weight }) => {
    const payoff = subtract(price, rational(strike))
    return payoff.num > 0 ? add(total, multiply(weight, payoff)) : total
  }, rational(0))
  return numberQuestion(
    'Binomial trees',
    `A two-step tree with zero rates: S = 100, each step ×${fraction(up)} or ×${fraction(down)}. What is a European call with strike ${strike} worth?`,
    answer,
    `q = ${fraction(q)}. Final prices ${finals.map((final) => fraction(final.price)).join(', ')} with probabilities q^{2}, 2q(1 − q), (1 − q)^{2}; ` +
      `average the call payoffs: ${fraction(answer)}.`,
  )
}

function digitalOneStep(random: RandomInt): TestQuestion {
  const { up, down, rate } = pick(TREES, random)
  const payout = pick([1, 10, 100], random)
  const q = divide(subtract(add(ONE, rate), down), subtract(up, down))
  const answer = divide(multiply(q, rational(payout)), add(ONE, rate))
  return numberQuestion(
    'Binomial trees',
    `One step: up ×${fraction(up)} or down ×${fraction(down)}, rate ${fraction(rate)}. A digital option pays $${payout} if the stock goes up. What is it worth?`,
    answer,
    `Discounted risk-neutral expectation: q · ${payout}/(1 + r) with q = ${fraction(q)}: ${fraction(answer)}.`,
  )
}

export const BINOMIAL_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The risk-neutral probability q in a binomial tree is',
    correct: 'A pricing weight that makes the stock earn the risk-free rate, not a real-world forecast',
    wrong: ['The real chance of an up move', 'Always 1/2', 'The option’s delta'],
    explanation: 'Options are priced by replication; q falls out of the no-arbitrage math, whatever investors believe.',
  },
  {
    prompt: 'A one-step tree with up factor u, down factor d, and rate r has no arbitrage only if',
    correct: 'd < 1 + r < u',
    wrong: ['u > 1 and d > 1', 'u · d = 1', 'r = 0'],
    explanation: 'Otherwise the stock always beats (or always loses to) the bond, a free lunch.',
  },
  {
    prompt: 'As the number of steps grows (with suitable u and d), the binomial price converges to',
    correct: 'The Black–Scholes price',
    wrong: ['The intrinsic value', 'Zero', 'The stock price'],
    explanation: 'The tree’s log returns approach Brownian motion (Cox–Ross–Rubinstein).',
  },
  {
    prompt: 'On a non-dividend stock, early exercise of an American call is',
    correct: 'Never optimal',
    wrong: ['Always optimal at the money', 'Optimal when rates are high', 'Required at half-life'],
    explanation: 'The call is worth at least S − K·D > S − K, so selling it beats exercising. American puts can be exercised early.',
  },
]

export const BINOMIAL_LESSON: Lesson = {
  keyIdea: [
    'In a one-step binomial tree the stock goes up to uS or down to dS. An option on it can be copied exactly with ' +
      'some shares and some cash, so its price must equal the cost of that copy. Nobody’s view of the odds of going ' +
      'up enters the price.',
    String.raw`The same answer comes from the risk-neutral probability \(q = \dfrac{1 + r - d}{u - d}\): price an ` +
      String.raw`option as its expected payoff under \(q\), discounted at the risk-free rate. No arbitrage requires ` +
      String.raw`\(d < 1 + r < u\), which keeps \(q\) between 0 and 1.`,
    'For several steps, work backward from the payoffs at expiry, one step at a time. For an American option, at ' +
      'each node take the larger of holding on and exercising now. With many small steps the tree’s price converges ' +
      'to Black–Scholes.',
  ],
  formulas: [
    String.raw`q = \frac{1 + r - d}{u - d}`,
    String.raw`V = \frac{q\,V_u + (1 - q)\,V_d}{1 + r}`,
    String.raw`\Delta = \frac{V_u - V_d}{S_u - S_d}`,
    String.raw`V_{\text{American}} = \max(\text{exercise now},\ \text{hold})`,
  ],
  example: {
    problem:
      'A stock at 100 goes to 120 or 90 in one step, and the rate is 10% per step. What is a European put with strike ' +
      '110 worth, and an American one?',
    steps: [
      String.raw`\(q = \dfrac{1.1 - 0.9}{1.2 - 0.9} = \dfrac{2}{3}\).`,
      'At expiry the put pays 0 if the stock is at 120, and 110 − 90 = 20 if it is at 90.',
      String.raw`European value: \(\dfrac{\tfrac{2}{3} \cdot 0 + \tfrac{1}{3} \cdot 20}{1.1} \approx 6.06\).`,
      'Exercising the American put now pays 110 − 100 = 10, more than the 6.06 from holding, so it is worth 10 and ' +
        'you exercise immediately.',
      'Why: exercising hands you 110 in cash now, and at a 10% rate that cash earns 11 by the end of the step, more ' +
        'than the put’s remaining insurance is worth.',
    ],
    answer: 'European about 6.06; American 10, exercised immediately',
  },
  trap:
    'Pricing with the real-world probability of going up. The option is priced by what it costs to copy, which ' +
    'gives the risk-neutral q. Your forecast of the stock affects whether you want the trade, not its fair price.',
}

// Black–Scholes & implied volatility

function atmCallApprox(random: RandomInt): TestQuestion {
  const spot = pick([50, 100, 200, 25], random)
  const vol = pick([rational(1, 5), rational(1, 4), rational(3, 10), rational(2, 5), rational(1, 2)], random)
  const expiry = pick(EXPIRIES, random)
  const answer = multiply(multiply(ATM_FACTOR, rational(spot)), multiply(vol, expiry.root))
  return numberQuestion(
    'Black–Scholes & implied vol',
    `Using C ≈ 0.4 · S · σ√T, about what is an at-the-money call worth with S = $${spot}, σ = ${fraction(vol)}, and ${expiry.name} to expiry?`,
    answer,
    `√T = ${fraction(expiry.root)}, so C ≈ 2/5 · ${spot} · ${fraction(vol)} · ${fraction(expiry.root)} = ${fraction(answer)}. (0.4 ≈ 1/√(2π).)`,
  )
}

function impliedVolApprox(random: RandomInt): TestQuestion {
  const spot = pick([50, 100, 200], random)
  const vol = pick([rational(1, 5), rational(1, 4), rational(3, 10), rational(2, 5)], random)
  const expiry = pick(EXPIRIES.slice(0, 2), random)
  const price = multiply(multiply(ATM_FACTOR, rational(spot)), multiply(vol, expiry.root))
  return numberQuestion(
    'Black–Scholes & implied vol',
    `An at-the-money call on a $${spot} stock with ${expiry.name} to expiry costs $${fraction(price)}. Using C ≈ 0.4 · S · σ√T, what volatility does it imply?`,
    vol,
    `σ ≈ C/(0.4 · S · √T) = ${fraction(price)}/(2/5 · ${spot} · ${fraction(expiry.root)}) = ${fraction(vol)}.`,
  )
}

function dTerms(random: RandomInt): TestQuestion {
  const vol = pick([rational(1, 5), rational(2, 5), rational(1, 2), rational(3, 10)], random)
  const expiry = pick(EXPIRIES, random)
  const halfSpread = multiply(HALF, multiply(vol, expiry.root))
  const askD1 = random(0, 1) === 0
  return numberQuestion(
    'Black–Scholes & implied vol',
    `With zero rates and S = K, what is ${askD1 ? 'd₁' : 'd₂'} in Black–Scholes when σ = ${fraction(vol)} and T is ${expiry.name}?`,
    askD1 ? halfSpread : multiply(halfSpread, rational(-1)),
    `ln(S/K) = 0 and r = 0, so d₁ = σ√T/2 = ${fraction(halfSpread)} and d₂ = d₁ − σ√T = ${fraction(multiply(halfSpread, rational(-1)))}.`,
  )
}

function expectedMove(random: RandomInt): TestQuestion {
  const spot = pick([50, 100, 200, 400], random)
  const vol = pick([rational(1, 5), rational(1, 4), rational(2, 5), rational(1, 2)], random)
  const expiry = pick(EXPIRIES.slice(0, 3), random)
  const answer = multiply(rational(spot), multiply(vol, expiry.root))
  return numberQuestion(
    'Black–Scholes & implied vol',
    `A $${spot} stock has implied volatility ${fraction(vol)}. What one-standard-deviation move in dollars does that imply over ${expiry.name}?`,
    answer,
    `σ scales with √T: ${spot} · ${fraction(vol)} · ${fraction(expiry.root)} = ${fraction(answer)}.`,
  )
}

function forwardVariance(random: RandomInt): TestQuestion {
  const nearVol = pick([rational(1, 5), rational(1, 4), rational(3, 10)], random)
  const farVol = pick([rational(1, 4), rational(3, 10), rational(2, 5)], random)
  const near = rational(1, 4)
  const far = rational(1)
  const forward = divide(subtract(multiply(multiply(farVol, farVol), far), multiply(multiply(nearVol, nearVol), near)), subtract(far, near))
  return numberQuestion(
    'Black–Scholes & implied vol',
    `3-month implied vol is ${fraction(nearVol)} and 1-year implied vol is ${fraction(farVol)}. Total variances add over time. What is the implied variance (σ^{2}) for the period from 3 months to 1 year?`,
    forward,
    `σ_{fwd}^{2} = (σ₂^{2}T₂ − σ₁^{2}T₁)/(T₂ − T₁) = (${fraction(multiply(farVol, farVol))} · 1 − ${fraction(multiply(nearVol, nearVol))} · 1/4)/(3/4) = ${fraction(forward)}.`,
  )
}

export const BLACK_SCHOLES_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Which is NOT a Black–Scholes assumption?',
    correct: 'Volatility changes with the strike',
    wrong: ['Constant volatility', 'Lognormal stock prices', 'Continuous, frictionless hedging'],
    explanation: 'The model has one constant σ; the smile seen in markets is evidence the assumption fails.',
  },
  {
    prompt: 'Implied volatility is',
    correct: 'The σ that makes the Black–Scholes price equal the market price',
    wrong: ['The historical standard deviation of returns', 'A forecast set by the exchange', 'The option’s delta in percent'],
    explanation: 'Traders quote options in vol rather than dollars, since vol compares across strikes and expiries.',
  },
  {
    prompt: 'In Black–Scholes, N(d₂) is',
    correct: 'The risk-neutral probability the call finishes in the money',
    wrong: ['The call’s delta', 'The real-world probability of profit', 'The option’s vega'],
    explanation: 'The call’s delta is N(d₁); C = S·N(d₁) − K·e^{−rT}·N(d₂).',
  },
  {
    prompt: 'Raising volatility (all else equal) makes both calls and puts',
    correct: 'More expensive',
    wrong: ['Cheaper', 'Unchanged', 'Calls dearer and puts cheaper'],
    explanation: 'Options have convex payoffs: more spread in outcomes raises the upside more than the capped downside costs.',
  },
]

export const BLACK_SCHOLES_LESSON: Lesson = {
  keyIdea: [
    String.raw`Black–Scholes prices a European option from five inputs: stock price \(S\), strike \(K\), time ` +
      String.raw`\(T\), rate \(r\), and volatility \(\sigma\). It assumes the stock follows geometric Brownian motion ` +
      'with constant volatility and that you can trade continuously without costs.',
    String.raw`Every input is visible in the market except \(\sigma\). So traders run the formula backward: implied ` +
      'volatility is the σ that makes the model price match the market price. Options are quoted and compared in ' +
      'vol, which makes options with different strikes and expiries comparable.',
    String.raw`Two shortcuts carry a lot of interviews. An at-the-money call is worth about \(0.4\,S\sigma\sqrt{T}\), ` +
      String.raw`so an at-the-money straddle is about \(0.8\,S\sigma\sqrt{T}\). And volatility grows with the square ` +
      String.raw`root of time: a yearly vol \(\sigma\) means a one-day move of about \(\sigma/16\).`,
  ],
  formulas: [
    String.raw`C = S\,N(d_1) - K e^{-rT} N(d_2)`,
    String.raw`d_{1,2} = \frac{\ln(S/K) + (r \pm \tfrac{1}{2}\sigma^2)\,T}{\sigma\sqrt{T}}`,
    String.raw`C_{\text{ATM}} \approx 0.4\,S\,\sigma\sqrt{T}, \quad \text{straddle} \approx 0.8\,S\,\sigma\sqrt{T}`,
  ],
  example: {
    problem:
      'A $200 stock reports earnings tomorrow. The at-the-money straddle expiring in a week costs $8. What move is ' +
      'the market pricing in? Over the last eight reports the stock moved 6% on average. Would you buy the straddle ' +
      'or sell it?',
    steps: [
      'A straddle pays |S − K|, so its price is roughly the expected size of the move: $8 / $200 = 4%.',
      String.raw`As a standard deviation that is \(4\% / 0.8 = 5\%\), since the average size of a normal move is ` +
        String.raw`about 0.8 standard deviations.`,
      String.raw`Annualized, \(5\% \times \sqrt{52} \approx 36\%\) implied vol, but almost all of that move is the ` +
        'single earnings day.',
      'The stock has moved 6% on average, more than the 4% priced in. If that history is a fair guide, the straddle ' +
        'is cheap: buy it.',
    ],
    answer: 'About a 4% move (5% standard deviation); history says 6%, so buy the straddle',
  },
  trap:
    'Treating implied volatility as a forecast you must believe. It is just the market price written in vol units. ' +
    'Trading options is betting that realized volatility will differ from implied, as in the earnings example.',
}

// The Greeks

function deltaHedge(random: RandomInt): TestQuestion {
  const contracts = random(1, 20)
  const delta = pick([rational(1, 2), rational(1, 4), rational(3, 5), rational(-2, 5), rational(-1, 2), rational(7, 10)], random)
  const exposure = multiply(rational(contracts * 100), delta)
  const shares = rational(Math.abs(exposure.num), exposure.den)
  return numberQuestion(
    'The Greeks',
    `You are long ${contracts} option ${contracts === 1 ? 'contract' : 'contracts'} (100 shares each) with delta ${fraction(delta)}. How many shares do you ${delta.num > 0 ? 'sell' : 'buy'} to be delta-neutral?`,
    shares,
    `Position delta = ${contracts} × 100 × ${fraction(delta)} = ${fraction(exposure)} shares, so ${delta.num > 0 ? 'sell' : 'buy'} ${fraction(shares)}.`,
  )
}

function deltaGamma(random: RandomInt): TestQuestion {
  const delta = pick([rational(1, 2), rational(2, 5), rational(3, 5), rational(-1, 2)], random)
  const gamma = pick([rational(1, 20), rational(1, 10), rational(1, 50), rational(1, 25)], random)
  const move = nonzero(-6, 6, random)
  const answer = add(multiply(delta, rational(move)), multiply(HALF, multiply(gamma, rational(move * move))))
  return numberQuestion(
    'The Greeks',
    `An option has Δ = ${fraction(delta)} and Γ = ${fraction(gamma)}. The stock moves ${num(move)}. Using ΔV ≈ Δ·dS + ½Γ·dS^{2}, about how much does the option’s value change?`,
    answer,
    `${fraction(delta)} · ${num(move)} + ½ · ${fraction(gamma)} · ${move * move} = ${fraction(answer)}.`,
  )
}

function thetaVega(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const theta = pick([rational(-1, 20), rational(-1, 10), rational(-3, 100), rational(-1, 5)], random)
    const days = random(1, 10)
    const answer = multiply(theta, rational(days))
    return numberQuestion(
      'The Greeks',
      `An option’s theta is ${fraction(theta)} dollars per day. With nothing else changing, how much does its value change over ${days} ${days === 1 ? 'day' : 'days'}?`,
      answer,
      `${days} × ${fraction(theta)} = ${fraction(answer)}: long options lose time value every day.`,
    )
  }
  const vega = pick([rational(1, 10), rational(1, 5), rational(1, 4), rational(1, 2)], random)
  const change = nonzero(-5, 5, random)
  const contracts = random(1, 10)
  const answer = multiply(multiply(vega, rational(change)), rational(contracts * 100))
  return numberQuestion(
    'The Greeks',
    `You own ${contracts} option ${contracts === 1 ? 'contract' : 'contracts'} (100 shares each) with vega $${fraction(vega)} per share per vol point. Implied vol moves ${num(change)} points. What is your P&L in dollars?`,
    answer,
    `${contracts} × 100 × ${fraction(vega)} × ${num(change)} = ${fraction(answer)}.`,
  )
}

function portfolioDelta(random: RandomInt): TestQuestion {
  const callDelta = pick([rational(1, 2), rational(3, 5), rational(3, 10), rational(4, 5)], random)
  const callCount = random(1, 10)
  const putCount = random(1, 10)
  const shares = random(-5, 5) * 10
  const putDelta = subtract(callDelta, ONE)
  const stockText = shares === 0 ? 'hold no stock' : shares > 0 ? `are long ${shares} shares` : `are short ${-shares} shares`
  const answer = add(add(multiply(rational(callCount * 100), callDelta), multiply(rational(-putCount * 100), putDelta)), rational(shares))
  return numberQuestion(
    'The Greeks',
    `You are long ${callCount} ${callCount === 1 ? 'call' : 'calls'} and short ${putCount} ${putCount === 1 ? 'put' : 'puts'} (same strike and expiry, 100 shares each), and ${stockText}. The call’s delta is ${fraction(callDelta)}. What is your total delta, in shares?`,
    answer,
    `Parity gives Δ_{put} = Δ_{call} − 1 = ${fraction(putDelta)}. Total = ${callCount * 100} · ${fraction(callDelta)} − ${putCount * 100} · (${fraction(putDelta)}) ${shares < 0 ? '−' : '+'} ${Math.abs(shares)} = ${fraction(answer)}.`,
  )
}

function gammaScalp(random: RandomInt): TestQuestion {
  const gamma = pick([rational(1, 10), rational(1, 20), rational(1, 5)], random)
  const move = random(1, 6)
  const theta = pick([rational(1, 10), rational(1, 5), rational(1, 2), rational(1, 4)], random)
  const answer = subtract(multiply(HALF, multiply(gamma, rational(move * move))), theta)
  return numberQuestion(
    'The Greeks',
    `A delta-hedged long option has Γ = ${fraction(gamma)} and loses ${fraction(theta)} a day to theta. The stock moves ${move} today. About what is the day’s P&L?`,
    answer,
    `Hedged P&L ≈ ½Γ(dS)^{2} − θ = ½ · ${fraction(gamma)} · ${move * move} − ${fraction(theta)} = ${fraction(answer)}. You win when realized moves beat implied.`,
  )
}

export const GREEKS_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Gamma is largest for options that are',
    correct: 'At the money and close to expiry',
    wrong: ['Deep in the money and long-dated', 'Deep out of the money', 'Exactly one year from expiry'],
    explanation: 'Near expiry, delta flips from 0 to 1 over a narrow price range around the strike.',
  },
  {
    prompt: 'A long option position is',
    correct: 'Long gamma and short theta',
    wrong: ['Short gamma and long theta', 'Long gamma and long theta', 'Short gamma and short theta'],
    explanation: 'You pay time decay for the convexity that profits from big moves.',
  },
  {
    prompt: 'A deep in-the-money call’s delta is close to',
    correct: '1',
    wrong: ['0', '1/2', '−1'],
    explanation: 'It behaves almost like owning the stock (minus the strike).',
  },
  {
    prompt: 'Vega is largest for options that are',
    correct: 'At the money with a long time to expiry',
    wrong: ['Deep out of the money and expiring tomorrow', 'Deep in the money and short-dated', 'The same for all options'],
    explanation: 'Volatility matters most when there’s a lot of time for it to act on an uncertain outcome.',
  },
]

/** The four Markets level 3 skills' question pools. */
export const GREEKS_LESSON: Lesson = {
  keyIdea: [
    'The Greeks measure how an option’s price responds to each input. Delta is the change per $1 move in the stock, ' +
      'like a share count; gamma is how fast delta changes; theta is the value lost per day; vega is the change per ' +
      'vol point.',
    'Long options are long gamma and vega and short theta: you pay time decay for convexity and for exposure to ' +
      'volatility. Gamma and vega are largest for at-the-money options; a deep in-the-money call has a delta near 1 ' +
      'and acts like the stock.',
    'Hedge in the right order. Stock has a delta of 1 and no gamma or vega, so it can only fix delta. To change ' +
      'gamma or vega you need other options, and those bring their own delta, so hedge gamma first and then clean ' +
      'up delta with stock.',
  ],
  formulas: [
    String.raw`\Delta V \approx \Delta\,dS + \tfrac{1}{2}\Gamma\,dS^2 + \Theta\,dt + \nu\,d\sigma`,
    String.raw`\Delta_{\text{put}} = \Delta_{\text{call}} - 1`,
    String.raw`\text{position Greek} = \text{contracts} \times 100 \times \text{Greek per share}`,
  ],
  example: {
    problem:
      'You are short 10 call contracts (100 shares each) with delta 0.5 and gamma 0.05. Another option on the same ' +
      'stock has delta 0.3 and gamma 0.04. Make the book gamma-neutral and delta-neutral.',
    steps: [
      'Your gamma is −10 × 100 × 0.05 = −50. Each contract of the other option adds 100 × 0.04 = 4.',
      'Buy 50 / 4 = 12.5 contracts of it (round to 12 or 13 in practice). Gamma is now about 0.',
      'Delta: the short calls give −10 × 100 × 0.5 = −500, and the new options +12.5 × 100 × 0.3 = +375, so the ' +
        'book is at −125.',
      'Buy 125 shares. Stock adds delta but no gamma, so the gamma hedge stays intact.',
    ],
    answer: 'Buy 12.5 contracts of the second option, then 125 shares',
  },
  trap:
    'Hedging delta first and then adding options to fix gamma. The new options bring their own delta and undo the ' +
    'stock hedge. Fix gamma and vega with options first, and finish with stock.',
}

export const PAYOFFS_POOL: QuestionPool = {
  generated: [payoffAtExpiry, parityPut, straddleBreakeven, spreadMaxProfit, parityArbitrage],
  written: PAYOFF_CONCEPTS,
}

export const BINOMIAL_POOL: QuestionPool = {
  generated: [riskNeutralProbability, oneStepCall, hedgeRatio, twoStepCall, digitalOneStep],
  written: BINOMIAL_CONCEPTS,
}

export const BLACK_SCHOLES_POOL: QuestionPool = {
  generated: [atmCallApprox, impliedVolApprox, dTerms, expectedMove, forwardVariance],
  written: BLACK_SCHOLES_CONCEPTS,
}

export const GREEKS_POOL: QuestionPool = {
  generated: [deltaHedge, deltaGamma, thetaVega, portfolioDelta, gammaScalp],
  written: GREEKS_CONCEPTS,
}
