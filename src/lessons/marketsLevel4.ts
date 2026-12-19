import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, nonzero, num, numberQuestion, pick, sum } from './questionHelpers'
import type { Lesson } from './lesson'
import { shuffle, type QuestionPool, type TestQuestion, type WrittenChoice } from './tests'

/** Markets level 4: volatility trading, portfolio theory, risk measures, and market microstructure. */

/** Pythagorean triples, so √(a² + b²) is a whole number. */
const TRIPLES: [number, number, number][] = [
  [3, 4, 5],
  [6, 8, 10],
  [5, 12, 13],
  [8, 15, 17],
  [9, 12, 15],
]

/** "5%" from a fraction like 1/20. */
function percent(value: Rational): string {
  return `${fraction(multiply(value, rational(100)))}%`
}

// Volatility trading

function straddlePnl(random: RandomInt): TestQuestion {
  const strike = pick([50, 100, 200], random)
  const premium = random(2, 15)
  const move = random(-25, 25)
  const answer = Math.abs(move) - premium
  return numberQuestion(
    'Volatility trading',
    `You buy an at-the-money $${strike} straddle for $${premium}. At expiry the stock is $${strike + move}. What is your P&L per share?`,
    answer,
    `The straddle pays |S − K| = ${Math.abs(move)}; minus the $${premium} premium: ${num(answer)}. It profits only if the move beats what you paid.`,
  )
}

function varianceSwap(random: RandomInt): TestQuestion {
  const strike = random(15, 30)
  const realized = strike + nonzero(-8, 8, random)
  const notional = pick([10, 50, 100], random)
  const answer = notional * (realized * realized - strike * strike)
  return numberQuestion(
    'Volatility trading',
    `You are long a variance swap with strike ${strike} vol points and $${notional} per variance point. Realized vol comes in at ${realized}. What is your payoff in dollars?`,
    answer,
    `Payoff = notional × (σ_{realized}^{2} − σ_{strike}^{2}) = ${notional} × (${realized * realized} − ${strike * strike}) = ${num(answer)}.`,
  )
}

function skewMeasures(random: RandomInt): TestQuestion {
  const atm = random(15, 30)
  const put = atm + random(1, 8)
  const call = atm + random(-3, 3)
  if (random(0, 1) === 0) {
    const answer = call - put
    return numberQuestion(
      'Volatility trading',
      `25-delta put vol is ${put}, at-the-money vol ${atm}, and 25-delta call vol ${call}. What is the 25-delta risk reversal (call vol − put vol)?`,
      answer,
      `${call} − ${put} = ${num(answer)}. Negative means downside puts are richer, the usual equity skew.`,
    )
  }
  const answer = subtract(rational(call + put, 2), rational(atm))
  return numberQuestion(
    'Volatility trading',
    `25-delta put vol is ${put}, at-the-money vol ${atm}, and 25-delta call vol ${call}. What is the 25-delta butterfly ((call vol + put vol)/2 − ATM vol)?`,
    answer,
    `(${call} + ${put})/2 − ${atm} = ${fraction(answer)}. It measures the smile’s curvature (how fat the tails are priced).`,
  )
}

function realizedVol(random: RandomInt): TestQuestion {
  const size = random(1, 3)
  const days = 2 * random(2, 5)
  const returns = shuffle([...Array.from({ length: days / 2 }, () => size), ...Array.from({ length: days / 2 }, () => -size)], random)
  const answer = 16 * size
  return numberQuestion(
    'Volatility trading',
    `Daily returns (in %) were ${returns.map(num).join(', ')}. Treating the mean as 0 and using 256 trading days a year, what is the annualized realized volatility, in %?`,
    answer,
    `Every return is ±${size}%, so the daily standard deviation is ${size}%. Annualize with √256 = 16: ${answer}%.`,
  )
}

function straddleVega(random: RandomInt): TestQuestion {
  const contracts = random(1, 20)
  const vega = pick([rational(1, 10), rational(1, 5), rational(1, 4), rational(2, 5)], random)
  const change = nonzero(-4, 4, random)
  const answer = multiply(multiply(rational(contracts * 100 * 2), vega), rational(change))
  return numberQuestion(
    'Volatility trading',
    `You own ${contracts} ${contracts === 1 ? 'straddle' : 'straddles'} (one call + one put, 100 shares each). Each option has vega $${fraction(vega)} per share per vol point. Implied vol moves ${num(change)} points. What is your P&L in dollars?`,
    answer,
    `Two options per straddle: ${contracts} × 2 × 100 × ${fraction(vega)} × ${num(change)} = ${fraction(answer)}.`,
  )
}

export const VOLATILITY_TRADING_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'In equity index options, the volatility skew usually shows',
    correct: 'Downside puts with higher implied vol than upside calls',
    wrong: ['Calls always richer than puts', 'A flat line', 'Higher vol only for long expiries'],
    explanation: 'Crash fear and demand for portfolio protection make downside strikes expensive.',
  },
  {
    prompt: 'The variance risk premium refers to',
    correct: 'Implied volatility tending to exceed later realized volatility',
    wrong: ['Realized vol always exceeding implied', 'The cost of trading VIX futures', 'The bid–ask spread on options'],
    explanation: 'Option sellers are paid for bearing crash risk, so selling vol earns on average but suffers in crises.',
  },
  {
    prompt: 'A delta-hedged long straddle makes money when',
    correct: 'Realized volatility beats the implied volatility paid',
    wrong: ['The stock rises', 'Implied volatility falls', 'Nothing happens'],
    explanation: 'Gamma scalping earns ½Γ(dS)^{2}; theta costs what implied vol charged.',
  },
  {
    prompt: 'The VIX index measures',
    correct: '30-day implied volatility of S&P 500 options',
    wrong: ['Last month’s realized volatility', 'The S&P 500’s price', 'Trading volume'],
    explanation: 'It’s computed from a strip of out-of-the-money options, the market’s forecast of near-term volatility.',
  },
]

export const VOLATILITY_TRADING_LESSON: Lesson = {
  keyIdea: [
    'A volatility trader bets on how much a price will move, not which way. Buy options and delta-hedge them, and ' +
      'you profit if the stock moves more than the implied volatility you paid for (realized above implied); sell ' +
      'them and you profit if it moves less.',
    String.raw`Compare the two in the same units with the rule of 16: there are about 256 trading days a year and ` +
      String.raw`\(\sqrt{256} = 16\), so a yearly vol of 32% means a typical daily move of 2%. Realized vol comes ` +
      'from actual daily returns, annualized the same way.',
    'Implied vol differs by strike and expiry. In equity indexes downside puts trade at higher vol than upside calls ' +
      '(skew), because investors pay for crash protection. Implied also tends to sit above later realized vol, the ' +
      'variance risk premium that option sellers collect for bearing crash risk.',
  ],
  formulas: [
    String.raw`\sigma_{\text{daily}} \approx \frac{\sigma_{\text{annual}}}{16}`,
    String.raw`\sigma_{\text{realized}} = 16\,\sqrt{\frac{1}{n}\sum_{i=1}^{n} r_i^2}`,
    String.raw`\text{risk reversal} = \sigma_{25\Delta\,\text{call}} - \sigma_{25\Delta\,\text{put}}`,
  ],
  example: {
    problem:
      'A stock’s options trade at 32% implied vol. Over the last five days it moved +1%, −3%, +2%, −1%, and +3%. What ' +
      'daily move does the implied vol price in, what was realized, and who did better: an option buyer who ' +
      'delta-hedged, or a seller?',
    steps: [
      String.raw`Implied: \(32\% / 16 = 2\%\) a day.`,
      String.raw`Realized: the squared moves are 1, 9, 4, 1, and 9, averaging \(24/5 = 4.8\), so the typical daily ` +
        String.raw`move is \(\sqrt{4.8} \approx 2.19\%\).`,
      String.raw`Annualized, \(2.19\% \times 16 \approx 35\%\), above the 32% implied.`,
      'The stock moved more than the options priced in, so a delta-hedged option buyer made money from gamma and the ' +
        'seller lost.',
    ],
    answer: '2% a day implied versus about 2.2% (35% annualized) realized; the hedged buyer won',
  },
  trap:
    'Buying options because you expect a big move without checking what is priced in. If implied vol already ' +
    'expects that move, you pay for it in premium and theta. The trade is realized against implied, not big against ' +
    'small.',
}

// Portfolio theory

function sharpeRatio(random: RandomInt): TestQuestion {
  const riskFree = pick([0, 2, 3, 4, 5], random)
  const vol = pick([5, 8, 10, 12, 15, 20], random)
  const excess = random(1, 20)
  const answer = rational(excess, vol)
  return numberQuestion(
    'Portfolio theory',
    `A strategy returns ${riskFree + excess}% a year with ${vol}% volatility; the risk-free rate is ${riskFree}%. What is its Sharpe ratio?`,
    answer,
    `(return − risk-free)/volatility = (${riskFree + excess} − ${riskFree})/${vol} = ${fraction(answer)}.`,
  )
}

function capmReturn(random: RandomInt): TestQuestion {
  const riskFree = random(1, 5)
  const market = riskFree + random(3, 8)
  const beta = pick([rational(1, 2), rational(1), rational(3, 2), rational(6, 5), rational(4, 5), rational(2)], random)
  const answer = add(rational(riskFree), multiply(beta, rational(market - riskFree)))
  return numberQuestion(
    'Portfolio theory',
    `The risk-free rate is ${riskFree}% and the market is expected to return ${market}%. Under CAPM, what return (in %) should a stock with beta ${fraction(beta)} earn?`,
    answer,
    `E[R] = r_{f} + β(E[R_{m}] − r_{f}) = ${riskFree} + ${fraction(beta)} · ${market - riskFree} = ${fraction(answer)}%.`,
  )
}

function portfolioBetaReturn(random: RandomInt): TestQuestion {
  const weights = pick(
    [
      [rational(1, 2), rational(1, 2)],
      [rational(1, 4), rational(3, 4)],
      [rational(3, 5), rational(2, 5)],
      [rational(1, 3), rational(2, 3)],
    ],
    random,
  )
  const values = [pick([rational(1, 2), rational(4, 5), rational(1), rational(6, 5)], random), pick([rational(3, 2), rational(1), rational(2), rational(1, 4)], random)]
  const answer = sum(weights.map((weight, index) => multiply(weight, values[index])))
  return numberQuestion(
    'Portfolio theory',
    `A portfolio puts ${fraction(weights[0])} in stock A (beta ${fraction(values[0])}) and ${fraction(weights[1])} in stock B (beta ${fraction(values[1])}). What is the portfolio’s beta?`,
    answer,
    `Betas average with the weights: ${fraction(weights[0])} · ${fraction(values[0])} + ${fraction(weights[1])} · ${fraction(values[1])} = ${fraction(answer)}.`,
  )
}

function twoAssetVol(random: RandomInt): TestQuestion {
  const [a, b, c] = pick(TRIPLES, random)
  const scale = random(1, 3)
  const perfect = random(0, 2) === 0
  // Half in each asset with vols 2a·scale and 2b·scale.
  const volA = 2 * a * scale
  const volB = 2 * b * scale
  const answer = perfect ? (volA + volB) / 2 : c * scale
  return numberQuestion(
    'Portfolio theory',
    `Half your money is in asset A (volatility ${volA}%) and half in asset B (volatility ${volB}%). Their correlation is ${perfect ? '1' : '0'}. What is the portfolio’s volatility, in %?`,
    answer,
    perfect
      ? `With correlation 1 there’s no diversification: vols average, (${volA} + ${volB})/2 = ${answer}%.`
      : `Uncorrelated: σ = √((½ · ${volA})^{2} + (½ · ${volB})^{2}) = √(${(volA / 2) ** 2} + ${(volB / 2) ** 2}) = ${answer}%, less than the ${(volA + volB) / 2}% average.`,
  )
}

function alpha(random: RandomInt): TestQuestion {
  const riskFree = random(1, 4)
  const market = riskFree + random(4, 8)
  const beta = pick([rational(1, 2), rational(1), rational(3, 2), rational(6, 5)], random)
  const expected = add(rational(riskFree), multiply(beta, rational(market - riskFree)))
  const actual = add(expected, rational(nonzero(-4, 4, random)))
  const answer = subtract(actual, expected)
  return numberQuestion(
    'Portfolio theory',
    `A fund with beta ${fraction(beta)} returned ${fraction(actual)}%. The risk-free rate was ${riskFree}% and the market returned ${market}%. What was its alpha (in %) versus CAPM?`,
    answer,
    `CAPM expected ${riskFree} + ${fraction(beta)} · ${market - riskFree} = ${fraction(expected)}%; alpha = ${fraction(actual)} − ${fraction(expected)} = ${fraction(answer)}%.`,
  )
}

function targetLeverage(random: RandomInt): TestQuestion {
  const vol = pick([4, 5, 8, 10, 20], random)
  const target = pick([5, 10, 15, 20], random)
  const sharpe = pick([rational(1, 2), rational(1), rational(3, 4)], random)
  const answer = rational(target, vol)
  return numberQuestion(
    'Portfolio theory',
    `A strategy has ${vol}% volatility and a Sharpe ratio of ${fraction(sharpe)}. What leverage makes its volatility ${target}%?`,
    answer,
    `Volatility scales with leverage: ${target}/${vol} = ${fraction(answer)}×. The Sharpe ratio stays ${fraction(sharpe)}, since return and risk scale together.`,
  )
}

export const PORTFOLIO_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Leveraging a portfolio 2× (borrowing at the risk-free rate) changes its Sharpe ratio by',
    correct: 'Nothing: excess return and volatility both double',
    wrong: ['Doubling it', 'Halving it', 'Squaring it'],
    explanation: 'That’s why investors pick the highest-Sharpe portfolio and then lever it to their risk taste.',
  },
  {
    prompt: 'Diversification can eliminate',
    correct: 'Idiosyncratic (stock-specific) risk, but not market risk',
    wrong: ['All risk', 'Market risk, but not stock-specific risk', 'No risk at all'],
    explanation: 'Systematic risk is shared by everything; CAPM says only it earns a premium.',
  },
  {
    prompt: 'The efficient frontier is',
    correct: 'The portfolios with the highest expected return for each level of risk',
    wrong: ['All possible portfolios', 'Portfolios with zero risk', 'The single best stock'],
    explanation: 'Mean–variance optimization traces it; adding a risk-free asset makes the best choice a line through the tangency portfolio.',
  },
  {
    prompt: 'A stock with beta 0 under CAPM should earn',
    correct: 'The risk-free rate',
    wrong: ['Zero', 'The market return', 'Nothing can be said'],
    explanation: 'Its risk is all diversifiable, so investors aren’t paid extra to hold it.',
  },
]

export const PORTFOLIO_LESSON: Lesson = {
  keyIdea: [
    'Judge a strategy by return per unit of risk. The Sharpe ratio divides excess return (over the risk-free rate) ' +
      'by volatility. Leverage scales return and risk together, so it changes neither the Sharpe ratio nor which ' +
      'strategy is better, only how much risk you run.',
    'Diversification is the one free lunch. Mixing assets that aren’t perfectly correlated cuts volatility more than ' +
      'it cuts return, which can only remove idiosyncratic risk; exposure to the market as a whole remains. The ' +
      'efficient frontier is the set of portfolios with the highest return for each level of risk.',
    String.raw`CAPM prices that market exposure. A stock’s beta, \(\beta = \dfrac{\text{Cov}(R, R_m)}{\text{Var}(R_m)}\), ` +
      'measures it, and expected return is the risk-free rate plus beta times the market premium. Return beyond ' +
      'that is alpha.',
  ],
  formulas: [
    String.raw`\text{Sharpe} = \frac{E[R] - r_f}{\sigma}`,
    String.raw`E[R] = r_f + \beta\,\big(E[R_m] - r_f\big)`,
    String.raw`\text{Sharpe of } n \text{ uncorrelated, equal-Sharpe strategies} = \sqrt{n} \times \text{Sharpe}`,
  ],
  example: {
    problem:
      'Two strategies each earn 10% excess return a year with 10% volatility (Sharpe 1), and their correlation is ' +
      '0.5. You split your money evenly between them. What is the combined Sharpe, and what excess return do you ' +
      'get if you lever the mix back up to 10% volatility?',
    steps: [
      'Excess return: half of 10% plus half of 10% = 10%. Mixing never lowers the average return.',
      String.raw`Variance: \(0.5^2 \cdot 0.01 + 0.5^2 \cdot 0.01 + 2 \cdot 0.5 \cdot 0.5 \cdot 0.5 \cdot 0.01 = 0.0075\), ` +
        String.raw`so the volatility is \(\sqrt{0.0075} \approx 8.66\%\).`,
      String.raw`Sharpe: \(10 / 8.66 \approx 1.15\), better than either strategy alone even though they are fairly ` +
        'correlated.',
      String.raw`Lever by \(10 / 8.66 \approx 1.15\) to get back to 10% vol, and the excess return becomes about ` +
        String.raw`11.5%. Uncorrelated strategies would do better still: \(\sqrt{2} \approx 1.41\).`,
    ],
    answer: 'Sharpe about 1.15; about 11.5% excess return at 10% volatility',
  },
  trap:
    'Comparing strategies by raw return. A 30% return at 40% volatility (Sharpe 0.75) is worse than 10% at 5% ' +
    '(Sharpe 2), because the second can be levered to beat the first at the same risk.',
}

// Risk: VaR & CVaR

function parametricVar(random: RandomInt): TestQuestion {
  const value = random(1, 10) * 100000
  const vol = pick([rational(1, 100), rational(1, 50), rational(3, 200), rational(1, 40)], random)
  const z = pick([rational(2), rational(33, 20), rational(233, 100)], random)
  const zName = { 2: 'about 97.5%', 33: '95%', 233: '99%' }[z.num]
  const answer = multiply(multiply(rational(value), vol), z)
  return numberQuestion(
    'Risk: VaR & CVaR',
    `A $${value.toLocaleString('en-US')} position has daily volatility ${percent(vol)}. Using normal returns and z = ${fraction(z)}, what is its 1-day VaR (${zName}) in dollars?`,
    answer,
    `VaR = z · σ · value = ${fraction(z)} × ${fraction(vol)} × ${value} = ${fraction(answer)}.`,
  )
}

function varScaling(random: RandomInt): TestQuestion {
  const daily = random(1, 15) * 1000
  const days = pick([4, 9, 16, 25], random)
  const answer = daily * Math.sqrt(days)
  return numberQuestion(
    'Risk: VaR & CVaR',
    `1-day VaR is $${daily.toLocaleString('en-US')}. Assuming independent, identically distributed returns, what is the ${days}-day VaR?`,
    answer,
    `VaR scales with √time: ${daily} × √${days} = ${daily} × ${Math.sqrt(days)} = ${answer}.`,
  )
}

function expectedShortfall(random: RandomInt): TestQuestion {
  const losses = Array.from({ length: 20 }, () => random(-20, 30)).sort((a, b) => b - a)
  const worst = random(2, 3)
  const tail = losses.slice(0, worst)
  const answer = rational(
    tail.reduce((total, loss) => total + loss, 0),
    worst,
  )
  return numberQuestion(
    'Risk: VaR & CVaR',
    `20 equally likely scenarios give losses (largest first, in $k): ${losses.map(num).join(', ')}. What is the expected shortfall over the worst ${worst} scenarios (${(worst / 20) * 100}% tail)?`,
    answer,
    `Average the ${worst} largest losses: (${tail.map(num).join(' + ')})/${worst} = ${fraction(answer)}. VaR at that level would be just the ${worst === 2 ? '2nd' : '3rd'}-largest, ${num(losses[worst - 1])}.`,
  )
}

function discreteVar(random: RandomInt): TestQuestion {
  const small = random(5, 20)
  const large = small + random(20, 80)
  const largeChance = pick([rational(1, 50), rational(3, 100), rational(1, 25)], random)
  const smallChance = rational(6, 100)
  // 95% level: the worst 5% of outcomes.
  const tail = rational(1, 20)
  const fromSmall = subtract(tail, largeChance)
  const answer = divide(add(multiply(largeChance, rational(large)), multiply(fromSmall, rational(small))), tail)
  return numberQuestion(
    'Risk: VaR & CVaR',
    `A position loses $${large} with probability ${fraction(largeChance)}, $${small} with probability ${fraction(smallChance)}, and nothing otherwise. What is its 95% expected shortfall (average loss in the worst 5% of outcomes)?`,
    answer,
    `The worst 5% is the $${large} loss (${fraction(largeChance)}) plus ${fraction(fromSmall)} of the $${small} loss. ES = (${fraction(largeChance)} · ${large} + ${fraction(fromSmall)} · ${small})/(1/20) = ${fraction(answer)}. VaR(95%) is just $${small}.`,
  )
}

function combinedVar(random: RandomInt): TestQuestion {
  const [a, b, c] = pick(TRIPLES, random)
  const scale = pick([100, 1000], random)
  const perfect = random(0, 2) === 0
  const answer = perfect ? (a + b) * scale : c * scale
  return numberQuestion(
    'Risk: VaR & CVaR',
    `Desk A has VaR $${(a * scale).toLocaleString('en-US')} and desk B has VaR $${(b * scale).toLocaleString('en-US')} (normal returns). If their P&Ls are ${perfect ? 'perfectly correlated' : 'uncorrelated'}, what is the combined VaR?`,
    answer,
    perfect
      ? `With correlation 1, VaRs add: ${a * scale} + ${b * scale} = ${answer}.`
      : `Uncorrelated normal VaRs combine like volatilities: √(${a * scale}^{2} + ${b * scale}^{2}) = ${answer}.`,
  )
}

export const RISK_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A 99% one-day VaR of $1 million means',
    correct: 'On 99% of days the loss should not exceed $1 million',
    wrong: ['The worst possible loss is $1 million', 'You lose $1 million on 1% of days exactly', 'Average daily loss is $1 million'],
    explanation: 'VaR is a threshold, silent about how bad the remaining 1% gets; expected shortfall averages that tail.',
  },
  {
    prompt: 'Expected shortfall is preferred to VaR by regulators because it',
    correct: 'Accounts for the size of tail losses and rewards diversification (it’s subadditive)',
    wrong: ['Is always smaller', 'Ignores the tail', 'Needs no data'],
    explanation: 'VaR of a combined book can exceed the sum of parts; ES never does.',
  },
  {
    prompt: 'Using a normal distribution for daily stock returns tends to',
    correct: 'Underestimate the chance of extreme losses',
    wrong: ['Overestimate extreme losses', 'Get the tails exactly right', 'Make VaR impossible to compute'],
    explanation: 'Real returns have fat tails: “25-sigma” days happen far more often than a normal allows.',
  },
  {
    prompt: 'Backtesting a 95% daily VaR over 250 days, you expect about how many exceedances?',
    correct: '12 or 13',
    wrong: ['0', '5', '50'],
    explanation: '5% of 250 is 12.5; far more suggests the model understates risk.',
  },
]

export const RISK_LESSON: Lesson = {
  keyIdea: [
    'Value at Risk answers “how bad is a bad day?”: a 99% one-day VaR of $1 million means you expect to lose more ' +
      'than $1 million on only 1 day in 100. For normal returns it is a z-score times the volatility times the ' +
      'position, and it grows with the square root of the horizon.',
    'VaR says nothing about how bad the worst days are, only where they start. Expected shortfall (CVaR) averages ' +
      'the losses beyond the VaR line. Regulators prefer it because it sees the tail and it never punishes ' +
      'diversification.',
    'Real returns have fat tails: big moves happen far more often than a normal distribution says, so normal VaR ' +
      'understates risk. Check a VaR model by backtesting: a 95% VaR should be exceeded on about 5% of days.',
  ],
  formulas: [
    String.raw`\text{VaR}_\alpha = z_\alpha\,\sigma\,V`,
    String.raw`\text{VaR}_{T \text{ days}} = \text{VaR}_{1\text{ day}} \times \sqrt{T}`,
    String.raw`\text{ES}_\alpha = E\big[\text{loss} \mid \text{loss} \ge \text{VaR}_\alpha\big]`,
  ],
  example: {
    problem:
      'Two bonds each lose $100 with probability 4%, independently, and otherwise lose nothing. Find the 95% VaR of ' +
      'each bond alone and of both together. What goes wrong, and what does expected shortfall say?',
    steps: [
      'One bond: it loses money only 4% of the time, less than 5%, so the 95% VaR is $0.',
      String.raw`Both: at least one defaults with probability \(1 - 0.96^2 = 7.84\%\), more than 5%, so the 95% VaR ` +
        'is $100.',
      'VaR says holding both is riskier than the sum of the parts, $100 against $0 + $0, as if diversifying added ' +
        'risk.',
      String.raw`Expected shortfall: for one bond, the worst 5% is 4% at $100 and 1% at $0, averaging ` +
        String.raw`\(\dfrac{0.04 \cdot 100}{0.05} = \$80\). Together: \(\dfrac{0.0016 \cdot 200 + 0.0484 \cdot 100}{0.05} ` +
        String.raw`\approx \$103\), below \(\$80 + \$80\). Diversification helps, as it should.`,
    ],
    answer: 'VaR is $0 each but $100 together; expected shortfall is $80 each and about $103 together',
  },
  trap:
    'Reading VaR as the most you can lose. It is the loss you exceed only rarely, and when you do exceed it the loss ' +
    'can be many times larger. Look at expected shortfall or stress tests for how bad the tail gets.',
}

// Market microstructure

function kyleImpact(random: RandomInt): TestQuestion {
  const lambda = pick([rational(1, 100), rational(1, 1000), rational(1, 500), rational(1, 200)], random)
  const flow = nonzero(-10, 10, random) * 1000
  const answer = multiply(lambda, rational(flow))
  return numberQuestion(
    'Market microstructure',
    `In Kyle’s model the price moves λ per share of net order flow, with λ = ${fraction(lambda)} dollars. Net flow is ${num(flow)} shares. How much does the price move?`,
    answer,
    `ΔP = λ × Q = ${fraction(lambda)} × ${num(flow)} = ${fraction(answer)}. A higher λ means a less liquid market.`,
  )
}

function squareRootImpact(random: RandomInt): TestQuestion {
  const share = pick([rational(1, 4), rational(1, 16), rational(1, 100), rational(1, 25), rational(1, 9)], random)
  const root = { 4: rational(1, 2), 16: rational(1, 4), 100: rational(1, 10), 25: rational(1, 5), 9: rational(1, 3) }[share.den]!
  const dailyVol = random(1, 4) * 100
  const answer = multiply(rational(dailyVol), root)
  return numberQuestion(
    'Market microstructure',
    `Using the square-root impact rule, cost ≈ σ_{daily} × √(Q/V). The stock’s daily volatility is ${dailyVol} bps, and your order is ${fraction(share)} of daily volume. About what impact cost do you expect, in bps?`,
    answer,
    `√(${fraction(share)}) = ${fraction(root)}, so ${dailyVol} × ${fraction(root)} = ${fraction(answer)} bps. Quadrupling size only doubles the cost.`,
  )
}

function effectiveSpread(random: RandomInt): TestQuestion {
  const mid = random(2000, 4000)
  const offset = random(1, 5)
  const buy = random(0, 1) === 0
  const price = buy ? mid + offset : mid - offset
  const answer = 2 * offset
  return numberQuestion(
    'Market microstructure',
    `The mid is ${mid} cents and you ${buy ? 'buy' : 'sell'} at ${price} cents. What is the effective spread you paid, in cents?`,
    answer,
    `Effective spread = 2 × |price − mid| = 2 × ${offset} = ${answer}. It counts price improvement and walking the book, unlike the quoted spread.`,
  )
}

function orderImbalance(random: RandomInt): TestQuestion {
  const bid = random(1, 20) * 100
  const ask = random(1, 20) * 100
  const answer = rational(bid - ask, bid + ask)
  return numberQuestion(
    'Market microstructure',
    `The best bid shows ${bid} shares and the best ask ${ask}. What is the order book imbalance (bid − ask)/(bid + ask)?`,
    answer,
    `(${bid} − ${ask})/(${bid} + ${ask}) = ${fraction(answer)}. Positive imbalance tends to predict the next move up.`,
  )
}

function rollSpread(random: RandomInt): TestQuestion {
  const half = random(1, 6)
  const covariance = -(half * half)
  const answer = 2 * half
  return numberQuestion(
    'Market microstructure',
    `Consecutive trade-price changes have covariance ${num(covariance)} (cents^{2}). Using Roll’s model, spread = 2√(−cov), what is the implied bid–ask spread in cents?`,
    answer,
    `Trades bounce between bid and ask, making changes negatively correlated: 2√${-covariance} = 2 × ${half} = ${answer}.`,
  )
}

export const MICROSTRUCTURE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'In Kyle’s model, the informed trader',
    correct: 'Trades gradually, hiding among noise traders',
    wrong: ['Trades everything at once', 'Never trades', 'Posts limit orders only'],
    explanation: 'Splitting trades limits price impact, so information enters prices slowly.',
  },
  {
    prompt: 'Empirically, market impact grows with order size roughly like',
    correct: 'The square root of size',
    wrong: ['Linearly forever', 'Exponentially', 'Not at all'],
    explanation: 'The square-root law holds across markets, which is why large orders are worked over time.',
  },
  {
    prompt: 'Maker–taker pricing means exchanges typically',
    correct: 'Pay a rebate for adding liquidity and charge a fee for taking it',
    wrong: ['Charge everyone the same', 'Pay takers and charge makers', 'Ban limit orders'],
    explanation: 'Rebates attract resting orders, tightening displayed spreads.',
  },
  {
    prompt: 'A dark pool is',
    correct: 'A venue where orders aren’t displayed before they trade',
    wrong: ['An illegal market', 'A pool of failed orders', 'The after-hours session'],
    explanation: 'Large investors use them to avoid signaling their orders, at the risk of trading with informed flow.',
  },
]

/** The four Markets level 4 skills' question pools. */
export const MICROSTRUCTURE_LESSON: Lesson = {
  keyIdea: [
    'Market microstructure studies how prices form trade by trade. Every trade moves the price a little, and more ' +
      String.raw`so when the market is thin. In Kyle’s model the price moves \(\lambda\) per share of net order flow, ` +
      'and empirically impact grows like the square root of order size, so large orders are split into small ' +
      'pieces over time.',
    'The quoted spread is not what you really pay. The effective spread compares your fill with the mid at the ' +
      'moment you traded; it captures price improvement and walking the book. Signals such as order book imbalance ' +
      'predict the next tick.',
    'For a market maker, the key measure is the markout: where the mid goes in the seconds after your fill. Earning ' +
      'the spread but watching the mid run through your price is adverse selection showing up in the data.',
  ],
  formulas: [
    String.raw`\Delta P = \lambda\,Q`,
    String.raw`\text{impact} \approx \sigma_{\text{daily}}\sqrt{\frac{Q}{V}}`,
    String.raw`\text{half-spread earned} = \text{markout} + \text{adverse move}`,
  ],
  example: {
    problem:
      'Your resting bid at 99.98 buys 100 shares while the mid is 100.00. Five seconds later the mid is 99.95. How ' +
      'much spread did you earn, what is your markout, and what does it say about the flow?',
    steps: [
      'At the fill you bought 2 cents below the mid: you earned a 2-cent half-spread.',
      'Five seconds later the shares are worth the new mid, 99.95, which is 3 cents below what you paid: a markout of ' +
        '−3 cents a share, −$3 on the fill.',
      'Split it: the 2 cents earned minus a 5-cent move against you (from 100.00 to 99.95) gives the −3 cents.',
      'If fills like this one keep marking out negative, the people selling to you know something. Widen, shade your ' +
        'bid, or step back from that flow.',
    ],
    answer: 'You earned 2 cents but marked out at −3 cents a share: likely informed flow',
  },
  trap:
    'Judging fills by the spread captured at the moment of trading. A maker can earn the spread on every fill and ' +
    'still lose money if the price keeps moving against them right after. Markouts show it; the fill price doesn’t.',
}

export const VOLATILITY_TRADING_POOL: QuestionPool = {
  generated: [straddlePnl, varianceSwap, skewMeasures, realizedVol, straddleVega],
  written: VOLATILITY_TRADING_CONCEPTS,
}

export const PORTFOLIO_POOL: QuestionPool = {
  generated: [sharpeRatio, capmReturn, portfolioBetaReturn, twoAssetVol, alpha, targetLeverage],
  written: PORTFOLIO_CONCEPTS,
}

export const RISK_POOL: QuestionPool = {
  generated: [parametricVar, varScaling, expectedShortfall, discreteVar, combinedVar],
  written: RISK_CONCEPTS,
}

export const MICROSTRUCTURE_POOL: QuestionPool = {
  generated: [kyleImpact, squareRootImpact, effectiveSpread, orderImbalance, rollSpread],
  written: MICROSTRUCTURE_CONCEPTS,
}

