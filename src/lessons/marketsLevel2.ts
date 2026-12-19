import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, nonzero, num, numberQuestion, ONE, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Markets level 2: making markets, adverse selection, Kelly sizing, and arbitrage. */

const HALF = rational(1, 2)

/** Things an interviewer asks you to make a market on, with their fair values. */
const FAIR_VALUES: { thing: string; value: Rational; why: string }[] = [
  { thing: 'the sum of two dice', value: rational(7), why: 'Each die averages 7/2.' },
  { thing: 'the product of two dice', value: rational(49, 4), why: 'Independent, so E[XY] = E[X]E[Y] = (7/2)^{2}.' },
  { thing: 'the larger of two dice', value: rational(161, 36), why: 'P(max ≤ k) = k^{2}/36; summing P(max ≥ k) gives 161/36.' },
  { thing: 'the sum of three dice', value: rational(21, 2), why: 'Three times 7/2.' },
  { thing: 'the number of heads in 10 coin flips', value: rational(5), why: 'Ten flips at 1/2 each.' },
  { thing: 'the number of aces in a 5-card hand', value: rational(5, 13), why: 'Each card is an ace with probability 4/52 = 1/13.' },
  { thing: 'the number of rolls to get a six', value: rational(6), why: 'A geometric wait with p = 1/6.' },
  { thing: 'the smaller of two dice', value: rational(91, 36), why: 'min + max = sum, so 7 − 161/36 = 91/36.' },
]

// Making markets

function quoteAroundFair(random: RandomInt): TestQuestion {
  const { thing, value, why } = pick(FAIR_VALUES, random)
  const width = pick([rational(1), rational(1, 2), rational(2), rational(1, 4)], random)
  const isBid = random(0, 1) === 0
  const answer = isBid ? subtract(value, divide(width, rational(2))) : add(value, divide(width, rational(2)))
  return numberQuestion(
    'Making markets',
    `Make a market on ${thing}, centered on fair value and ${fraction(width)} wide. What is your ${isBid ? 'bid' : 'ask'}?`,
    answer,
    `Fair value is ${fraction(value)}. ${why} The ${isBid ? 'bid is half the width below' : 'ask is half the width above'}: ${fraction(answer)}.`,
  )
}

function edgeOnFill(random: RandomInt): TestQuestion {
  const { thing, value } = pick(FAIR_VALUES.slice(0, 5), random)
  const halfWidth = pick([rational(1, 2), rational(1), rational(1, 4)], random)
  const size = random(1, 10) * 10
  const lifted = random(0, 1) === 0
  const price = lifted ? add(value, halfWidth) : subtract(value, halfWidth)
  const answer = multiply(halfWidth, rational(size))
  return numberQuestion(
    'Making markets',
    `You quote ${thing} (fair value ${fraction(value)}) and someone ${lifted ? 'buys' : 'sells'} ${size} at your ${lifted ? 'ask' : 'bid'} of ${fraction(price)}. What is your expected profit, assuming they know nothing extra?`,
    answer,
    `You ${lifted ? 'sold' : 'bought'} ${fraction(halfWidth)} ${lifted ? 'above' : 'below'} fair value on each of ${size}: ${fraction(answer)}.`,
  )
}

function uninformedFlow(random: RandomInt): TestQuestion {
  const trades = random(10, 500)
  const halfSpread = pick([rational(1, 100), rational(1, 50), rational(1, 20), rational(1, 10)], random)
  const size = random(1, 5) * 100
  const answer = multiply(multiply(rational(trades), halfSpread), rational(size))
  return numberQuestion(
    'Making markets',
    `You trade ${trades} times a day with uninformed customers, ${size} shares each time, earning half the spread (${fraction(halfSpread)} dollars a share). What is your expected daily profit in dollars?`,
    answer,
    `${trades} × ${size} × ${fraction(halfSpread)} = ${fraction(answer)}. It only works if the flow really is uninformed.`,
  )
}

function fairValueOf(random: RandomInt): TestQuestion {
  const { thing, value, why } = pick(FAIR_VALUES, random)
  return numberQuestion(
    'Making markets',
    `Before quoting, find the fair value: what is the expected value of ${thing}?`,
    value,
    `${why} So ${fraction(value)}.`,
  )
}

export const MARKET_MAKING_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A market maker mainly profits from',
    correct: 'Earning the spread on many trades while staying roughly flat',
    wrong: ['Predicting the direction of prices', 'Charging commissions', 'Holding large positions overnight'],
    explanation: 'Buy at the bid, sell at the ask, many times; direction is a risk to manage, not the business.',
  },
  {
    prompt: 'Asked to make a market on something you’re unsure about, you should quote',
    correct: 'A wider market',
    wrong: ['A tighter market', 'Only a bid', 'At exactly your guess with no width'],
    explanation: 'Width protects you from your own uncertainty and from better-informed counterparties.',
  },
  {
    prompt: '“You got lifted” means',
    correct: 'Someone bought from you at your ask',
    wrong: ['Someone sold to you at your bid', 'Your quote was cancelled', 'You made a profit'],
    explanation: '“Hit” is the opposite: someone sold to your bid.',
  },
  {
    prompt: 'After getting lifted several times in a row, a market maker typically',
    correct: 'Raises both bid and ask',
    wrong: ['Lowers both bid and ask', 'Keeps the same quotes', 'Stops quoting forever'],
    explanation: 'Repeated buying is information that fair value may be higher, and it leaves you short.',
  },
]

export const MARKET_MAKING_LESSON: Lesson = {
  keyIdea: [
    'To make a market is to quote a bid and an ask at the same time, without knowing whether the other side will ' +
      'buy or sell. Center the quote on your fair value, the expected value of the thing, and earn half the spread ' +
      'each time someone trades with you.',
    'Width is your protection. Quote wider when you are less sure of fair value, when the thing is volatile, or ' +
      'when the person asking may know more than you. Quote tighter when you are confident and the flow is ' +
      'uninformed, since a tight market trades more often.',
    'Then update. Each trade is information: getting lifted (someone buys at your ask) hints that fair value is ' +
      'higher, so move both quotes up; getting hit (someone sells at your bid) hints lower. Interviewers watch for ' +
      'that update more than for the first number.',
  ],
  formulas: [
    String.raw`\text{bid} = \text{fair} - \tfrac{1}{2}\,\text{width}, \quad \text{ask} = \text{fair} + \tfrac{1}{2}\,\text{width}`,
    String.raw`\text{edge per trade} = |\text{trade price} - \text{fair value}|`,
    String.raw`\text{lifted} \Rightarrow \text{fair value} \uparrow, \quad \text{hit} \Rightarrow \text{fair value} \downarrow`,
  ],
  example: {
    problem:
      'Make a market, 2 wide, on how many cards you deal from a shuffled deck until the first ace (counting the ' +
      'ace). Then the interviewer buys from you twice. What do you do?',
    steps: [
      'Fair value: the 4 aces split the 48 other cards into 5 gaps, by symmetry averaging 48/5 = 9.6 cards each. ' +
        'The first ace comes after the first gap: 9.6 + 1 = 10.6.',
      'Center a 2-wide market on it: bid 9.6, ask 11.6. Rounding to 9.5 at 11.5 is fine; say so out loud.',
      'You are lifted twice at 11.5: you are now short 2 contracts sold 0.9 above fair value. If the buyer is ' +
        'uninformed, that is profit.',
      'But two buys in a row are a signal. Move both quotes up, say to 10.5 at 12.5, and widen if you start to ' +
        'suspect they know something, such as where the aces are.',
    ],
    answer: '9.5 at 11.5 around a fair value of 10.6; after two lifts, shade up to about 10.5 at 12.5',
  },
  trap:
    'Quoting only one side, or moving only the side that traded. A market maker must stand ready to buy and sell, ' +
    'and new information moves fair value, so both the bid and the ask should move together.',
}

// Adverse selection & inventory

function breakEvenSpread(random: RandomInt): TestQuestion {
  const informed = pick([rational(1, 10), rational(1, 5), rational(1, 4), rational(1, 20), rational(1, 3)], random)
  const loss = random(1, 10)
  const answer = multiply(informed, rational(loss))
  return numberQuestion(
    'Adverse selection & inventory',
    `A fraction ${fraction(informed)} of your counterparties are informed; each trade with them moves ${loss} ${loss === 1 ? 'dollar' : 'dollars'} against you (before the spread). What half-spread breaks even?`,
    answer,
    `With half-spread h, you earn h from everyone and lose ${loss} to the informed: h − ${fraction(informed)} · ${loss} = 0, so h = ${fraction(answer)}.`,
  )
}

function glostenMilgrom(random: RandomInt): TestQuestion {
  const low = random(80, 100)
  const high = low + random(2, 20)
  const informed = pick([rational(1, 2), rational(1, 4), rational(1, 5), rational(1, 3), rational(1, 10)], random)
  const isAsk = random(0, 1) === 0
  // Prior 1/2 each; informed traders buy only when the value is high, uninformed traders buy or sell at random.
  const highWeight = multiply(HALF, add(ONE, isAsk ? informed : multiply(informed, rational(-1))))
  const answer = add(multiply(highWeight, rational(high)), multiply(subtract(ONE, highWeight), rational(low)))
  return numberQuestion(
    'Adverse selection & inventory',
    `A stock is worth ${high} or ${low}, equally likely. A fraction ${fraction(informed)} of traders know which; the rest buy or sell at random. Quoting at E[value | the trade], what is your ${isAsk ? 'ask' : 'bid'}?`,
    answer,
    `A ${isAsk ? 'buy' : 'sell'} makes the ${isAsk ? 'high' : 'low'} value more likely: P(${high} | ${isAsk ? 'buy' : 'sell'}) = (1 ${isAsk ? '+' : '−'} ${fraction(informed)})/2 = ${fraction(highWeight)}. ` +
      `So the ${isAsk ? 'ask' : 'bid'} is ${fraction(highWeight)} · ${high} + ${fraction(subtract(ONE, highWeight))} · ${low} = ${fraction(answer)} (Glosten–Milgrom).`,
  )
}

function inventorySkew(random: RandomInt): TestQuestion {
  const fair = random(50, 150)
  const skew = pick([rational(1, 100), rational(1, 50), rational(1, 20), rational(1, 200)], random)
  const inventory = nonzero(-10, 10, random) * 100
  const answer = subtract(rational(fair), multiply(skew, rational(inventory)))
  return numberQuestion(
    'Adverse selection & inventory',
    `Fair value is ${fair}. You center quotes at fair − k × inventory with k = ${fraction(skew)} per share. You are ${inventory > 0 ? 'long' : 'short'} ${Math.abs(inventory)} shares. Where do you center your quotes?`,
    answer,
    `${fair} − ${fraction(skew)} × ${num(inventory)} = ${fraction(answer)}. ${inventory > 0 ? 'Long, so you shade down to attract buyers and shed inventory.' : 'Short, so you shade up to attract sellers.'}`,
  )
}

function expectedTradePnl(random: RandomInt): TestQuestion {
  const informed = pick([rational(1, 10), rational(1, 5), rational(1, 4)], random)
  const halfSpread = pick([rational(1, 2), rational(1), rational(3, 2), rational(2)], random)
  const loss = random(2, 10)
  const answer = subtract(halfSpread, multiply(informed, rational(loss)))
  return numberQuestion(
    'Adverse selection & inventory',
    `Your half-spread is ${fraction(halfSpread)}. ${fraction(informed)} of trades are informed and move ${loss} against you. What is your expected P&L per trade?`,
    answer,
    `You earn ${fraction(halfSpread)} on every trade and lose ${loss} on the informed fraction: ${fraction(halfSpread)} − ${fraction(informed)} · ${loss} = ${fraction(answer)}.`,
  )
}

function inventoryRisk(random: RandomInt): TestQuestion {
  const shares = random(1, 20) * 100
  const sigma = pick([rational(1, 10), rational(1, 4), rational(1, 2), rational(1, 5)], random)
  const answer = multiply(rational(shares), sigma)
  return numberQuestion(
    'Adverse selection & inventory',
    `You hold ${shares} shares of inventory. The price moves with a standard deviation of $${fraction(sigma)} per minute. What is the standard deviation of your inventory P&L over a minute, in dollars?`,
    answer,
    `P&L = shares × price change, so its SD is ${shares} × ${fraction(sigma)} = ${fraction(answer)}. It grows with inventory, which is why makers stay small.`,
  )
}

export const ADVERSE_SELECTION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Adverse selection for a market maker means',
    correct: 'The trades you get are disproportionately the ones where you’re wrong',
    wrong: ['Choosing bad stocks to trade', 'Being slower than competitors', 'Paying exchange fees'],
    explanation: 'Informed traders trade when your quote is stale or mispriced, so fills carry bad news.',
  },
  {
    prompt: 'Spreads usually widen just before scheduled news (like earnings) because',
    correct: 'The chance of trading against someone better informed rises',
    wrong: ['Exchanges require it', 'Volume always drops to zero', 'Prices can’t move during news'],
    explanation: 'Uncertainty and informed flow both jump, so makers ask for more compensation.',
  },
  {
    prompt: 'A market maker long too much inventory will typically',
    correct: 'Lower both quotes to sell more and buy less',
    wrong: ['Raise both quotes', 'Widen only the bid', 'Stop quoting the ask'],
    explanation: 'Skewing quotes rebalances inventory without paying the spread to hedge.',
  },
  {
    prompt: 'The “winner’s curse” in auctions and trading is that',
    correct: 'Winning often means you overestimated the value',
    wrong: ['Winners always profit', 'Only the second bidder pays', 'Prices rise after every auction'],
    explanation: 'If you bid highest, you were likely the most optimistic, so shade bids down.',
  },
]

export const ADVERSE_SELECTION_LESSON: Lesson = {
  keyIdea: [
    'Some of the people who trade with you know more than you do. They buy when the price is about to rise and sell ' +
      'before it falls, so your fills are worst exactly when you trade with them. That is adverse selection, and ' +
      'the spread must be wide enough that what you earn from uninformed traders covers what you lose to informed ' +
      'ones.',
    'In the Glosten–Milgrom model, each trade is a clue. A buy makes the high value more likely, so the ask is the ' +
      'expected value given that someone buys, and the bid the expected value given a sale. Spreads widen when more ' +
      'traders are informed, as before earnings.',
    'Inventory is a second risk: every share you hold moves with the price. Market makers shade quotes to unload it, ' +
      'lowering both bid and ask when long so buyers come to them, and raising them when short.',
  ],
  formulas: [
    String.raw`\text{ask} = E[V \mid \text{buy}], \quad \text{bid} = E[V \mid \text{sell}]`,
    String.raw`\frac{P(\text{high} \mid \text{buy})}{P(\text{low} \mid \text{buy})} = \frac{P(\text{high})}{P(\text{low})} \cdot \frac{P(\text{buy} \mid \text{high})}{P(\text{buy} \mid \text{low})}`,
    String.raw`\text{quote center} = \text{fair} - k \cdot \text{inventory}`,
  ],
  example: {
    problem:
      'A stock is worth 90 or 110, equally likely. 20% of traders know which; the rest buy or sell at random. Two ' +
      'buy orders arrive in a row. What is the stock worth to you now?',
    steps: [
      'If the value is high, informed traders always buy and the rest buy half the time: ' +
        String.raw`\(P(\text{buy} \mid \text{high}) = 0.2 + 0.8 \cdot 0.5 = 0.6\). If it is low, only random traders ` +
        String.raw`buy: \(P(\text{buy} \mid \text{low}) = 0.4\).`,
      'So each buy multiplies the odds of “high” by 0.6/0.4 = 1.5. They start at 1 to 1.',
      String.raw`After two buys the odds are \(1.5^2 = 2.25\) to 1, so \(P(\text{high}) = \dfrac{2.25}{3.25} \approx 0.69\).`,
      String.raw`The value is \(90 + 20 \cdot 0.69 \approx 103.8\), up from 100. A sell would have multiplied the odds ` +
        'by 1/1.5 and pulled it back down.',
    ],
    answer: 'About 103.8: each buy multiplies the odds of the high value by 1.5',
  },
  trap:
    'Treating every fill as a win. If the price keeps moving against you right after you trade, the flow is ' +
    'informed, and earning half the spread on each fill can still lose money overall. Measure where the price goes ' +
    'after your fills, not just the spread you captured.',
}

// Bet sizing & Kelly

function evenMoneyKelly(random: RandomInt): TestQuestion {
  const p = pick([rational(11, 20), rational(3, 5), rational(13, 20), rational(51, 100), rational(7, 10), rational(3, 4)], random)
  const answer = subtract(multiply(rational(2), p), ONE)
  return numberQuestion(
    'Bet sizing & Kelly',
    `A bet pays even money (win what you stake) and wins with probability ${fraction(p)}. What fraction of your bankroll does Kelly say to bet?`,
    answer,
    `For even money, f* = p − q = 2p − 1 = ${fraction(answer)}.`,
  )
}

function oddsKelly(random: RandomInt): TestQuestion {
  const odds = random(2, 5)
  // Only chances with a real edge: p(b + 1) > 1.
  const chances = [rational(1, 3), rational(2, 5), rational(1, 4), rational(3, 10), rational(1, 2)].filter(
    (chance) => chance.num * (odds + 1) > chance.den,
  )
  const p = pick(chances, random)
  const edge = subtract(multiply(rational(odds), p), subtract(ONE, p))
  const answer = divide(edge, rational(odds))
  return numberQuestion(
    'Bet sizing & Kelly',
    `A bet pays ${odds} to 1 and wins with probability ${fraction(p)}. What is the Kelly fraction?`,
    answer,
    `f* = (bp − q)/b = (${odds} · ${fraction(p)} − ${fraction(subtract(ONE, p))})/${odds} = ${fraction(answer)}.`,
  )
}

function continuousKelly(random: RandomInt): TestQuestion {
  const excess = pick([rational(1, 20), rational(1, 25), rational(3, 50), rational(1, 10)], random)
  const vol = pick([rational(1, 5), rational(1, 4), rational(3, 10), rational(2, 5)], random)
  const answer = divide(excess, multiply(vol, vol))
  return numberQuestion(
    'Bet sizing & Kelly',
    `A strategy has excess return ${fraction(excess)} a year and volatility ${fraction(vol)}. What is its Kelly leverage μ/σ^{2}?`,
    answer,
    `f* = μ/σ^{2} = ${fraction(excess)}/(${fraction(vol)})^{2} = ${fraction(answer)}. Most traders run half of that or less.`,
  )
}

function wealthPath(random: RandomInt): TestQuestion {
  // Three bets at simple fractions keep the result a fraction you can work out by hand.
  const betFraction = pick([rational(1, 5), rational(1, 4), rational(1, 2)], random)
  const wins = random(1, 2)
  const losses = 3 - wins
  const start = 100
  const answer = multiply(
    rational(start),
    multiply(
      rational((betFraction.den + betFraction.num) ** wins, betFraction.den ** wins),
      rational((betFraction.den - betFraction.num) ** losses, betFraction.den ** losses),
    ),
  )
  return numberQuestion(
    'Bet sizing & Kelly',
    `You start with $${start} and bet ${fraction(betFraction)} of your current bankroll on each even-money bet. You win ${wins} and lose ${losses}, in any order. How much do you have?`,
    answer,
    `Each win multiplies by ${fraction(add(ONE, betFraction))}, each loss by ${fraction(subtract(ONE, betFraction))}, and order doesn’t matter: ` +
      `${start} · (${fraction(add(ONE, betFraction))})^{${wins}} · (${fraction(subtract(ONE, betFraction))})^{${losses}} = ${fraction(answer)}.`,
  )
}

function halfKelly(random: RandomInt): TestQuestion {
  const p = pick([rational(3, 5), rational(13, 20), rational(7, 10), rational(11, 20)], random)
  const full = subtract(multiply(rational(2), p), ONE)
  const answer = divide(full, rational(2))
  return numberQuestion(
    'Bet sizing & Kelly',
    `An even-money bet wins with probability ${fraction(p)}. You bet half Kelly. What fraction of your bankroll is that?`,
    answer,
    `Full Kelly is 2p − 1 = ${fraction(full)}; half is ${fraction(answer)}. It keeps about 3/4 of the growth rate with far smaller swings.`,
  )
}

export const KELLY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The Kelly criterion chooses the bet size that maximizes',
    correct: 'The expected logarithm of wealth (long-run growth rate)',
    wrong: ['Expected wealth after one bet', 'The chance of winning the next bet', 'The bet’s Sharpe ratio'],
    explanation: 'Maximizing expected wealth would mean betting everything on any edge, which eventually ruins you.',
  },
  {
    prompt: 'Betting twice the Kelly fraction typically gives a long-run growth rate of about',
    correct: 'Zero',
    wrong: ['Twice Kelly’s', 'The same as Kelly', 'Half of Kelly’s'],
    explanation: 'Growth is a parabola in bet size: it peaks at Kelly and falls back to 0 at double.',
  },
  {
    prompt: 'Why do traders often bet only half Kelly?',
    correct: 'Edges are estimated with error, and overbetting is far costlier than underbetting',
    wrong: ['Kelly is illegal', 'Half Kelly grows faster', 'Kelly ignores the edge'],
    explanation: 'If your estimated edge is too high, full Kelly overbets; half Kelly is a buffer.',
  },
  {
    prompt: 'With a negative edge, Kelly says to bet',
    correct: 'Nothing',
    wrong: ['A small amount', 'Everything to win it back', 'The same as with a positive edge'],
    explanation: 'The optimal fraction is negative, meaning take the other side if you can, or don’t play.',
  },
]

export const KELLY_LESSON: Lesson = {
  keyIdea: [
    'With a repeatable edge, how much should you bet each time? Bet too little and your bankroll grows slowly; bet ' +
      'too much and losses compound until you are ruined. The Kelly criterion picks the fraction of your bankroll ' +
      'that makes it grow fastest in the long run, by maximizing the expected log of wealth.',
    String.raw`For a bet that pays \(b\) to 1 and wins with probability \(p\), Kelly bets \(f^* = \dfrac{bp - q}{b}\), ` +
      String.raw`which is \(p - q\) at even money. For a strategy with excess return \(\mu\) and volatility ` +
      String.raw`\(\sigma\) it is \(\mu/\sigma^2\). With no edge, Kelly bets nothing.`,
    'Traders usually bet a half Kelly or less. Your edge is an estimate, and overestimating it pushes you past the ' +
      'peak, where growth falls fast. Half Kelly keeps about three quarters of the growth with much smaller swings.',
  ],
  formulas: [
    String.raw`f^* = \frac{bp - q}{b}`,
    String.raw`g(f) = p\ln(1 + bf) + q\ln(1 - f)`,
    String.raw`f^* = \frac{\mu}{\sigma^2}`,
  ],
  example: {
    problem:
      'An even-money bet wins 60% of the time. Compare the long-run growth per bet from betting the Kelly fraction ' +
      'and from betting half of it. What does each do to $1 over 100 bets?',
    steps: [
      'Kelly at even money: f = p − q = 0.6 − 0.4 = 0.2, a fifth of the bankroll.',
      String.raw`Growth per bet: \(g(0.2) = 0.6\ln 1.2 + 0.4\ln 0.8 \approx 0.109 - 0.089 = 0.020\).`,
      String.raw`Half Kelly: \(g(0.1) = 0.6\ln 1.1 + 0.4\ln 0.9 \approx 0.057 - 0.042 = 0.015\), three quarters as much.`,
      String.raw`Over 100 bets a typical bankroll grows by \(e^{100g}\): about \(e^{2.0} \approx 7.5\) times at full ` +
        String.raw`Kelly, and \(e^{1.5} \approx 4.5\) times at half Kelly, with much milder drawdowns along the way.`,
    ],
    answer: 'Growth of about 0.020 a bet (×7.5 over 100) at Kelly, and 0.015 (×4.5) at half Kelly',
  },
  trap:
    'Maximizing the expected profit of each bet. That says to bet everything whenever you have an edge, and one loss ' +
    'wipes you out. Kelly maximizes the typical growth of the bankroll instead, which is why it bets only a fraction.',
}

// Arbitrage

function crossVenue(random: RandomInt): TestQuestion {
  const askA = random(1000, 3000)
  const bidB = askA + random(1, 6)
  const shares = random(1, 10) * 100
  const answer = rational((bidB - askA) * shares, 100)
  return numberQuestion(
    'Arbitrage',
    `Exchange A offers the stock at $${(askA / 100).toFixed(2)}; exchange B bids $${(bidB / 100).toFixed(2)}. You buy ${shares} on A and sell them on B at once. What is your profit in dollars (no fees)?`,
    answer,
    `${bidB - askA} cents a share × ${shares} shares = ${fraction(answer)} dollars, risk-free, until others take it.`,
  )
}

/** Decimal odds pairs (payout per $1 including stake) whose implied probabilities add to less than 1. */
const ODDS_PAIRS: [Rational, Rational][] = [
  [rational(5, 2), rational(2)],
  [rational(3), rational(8, 5)],
  [rational(11, 5), rational(11, 5)],
  [rational(21, 10), rational(21, 10)],
  [rational(4), rational(3, 2)],
  [rational(5, 2), rational(9, 5)],
]

function sureBet(random: RandomInt): TestQuestion {
  const [first, second] = pick(ODDS_PAIRS, random)
  const implied = add(divide(ONE, first), divide(ONE, second))
  const answer = subtract(divide(ONE, implied), ONE)
  return numberQuestion(
    'Arbitrage',
    `Two bookmakers offer decimal odds ${fraction(first)} on team X and ${fraction(second)} on team Y (one must win). Staking to guarantee the same payout either way, what is your profit per $1 staked in total?`,
    answer,
    `Implied probabilities add to 1/(${fraction(first)}) + 1/(${fraction(second)}) = ${fraction(implied)} < 1. Stake in proportion to them; each $1 returns 1 ÷ ${fraction(implied)}, a profit of ${fraction(answer)}.`,
  )
}

function etfBasket(random: RandomInt): TestQuestion {
  const prices = Array.from({ length: 3 }, () => random(10, 60))
  const nav = prices.reduce((sum, price) => sum + price, 0)
  const etf = nav + nonzero(-3, 3, random)
  const answer = Math.abs(etf - nav)
  return numberQuestion(
    'Arbitrage',
    `An ETF holds one share each of three stocks priced $${prices.join(', $')}. The ETF trades at $${etf}. What riskless profit per ETF share can you lock in (ignoring costs)?`,
    answer,
    `The basket (NAV) is worth $${nav}. ${etf > nav ? 'Sell the ETF and buy the stocks' : 'Buy the ETF and sell the stocks'}: $${answer} per share. Creation and redemption close the gap.`,
  )
}

function cashAndCarry(random: RandomInt): TestQuestion {
  const spot = random(1, 10) * 40
  const rate = pick([rational(1, 20), rational(1, 10)], random)
  const fair = multiply(rational(spot), add(ONE, multiply(rate, HALF)))
  const futures = add(fair, rational(nonzero(-4, 4, random)))
  const answer = subtract(futures, fair)
  const action = answer.num > 0 ? 'Sell the future, borrow to buy the stock' : 'Buy the future, short the stock and lend the cash'
  return numberQuestion(
    'Arbitrage',
    `A stock is $${spot}, the 6-month rate is ${fraction(multiply(rate, rational(100)))}% a year (simple), and the 6-month future is $${fraction(futures)}. What profit per share does the arbitrage lock in at expiry? (Answer the size as a positive number.)`,
    rational(Math.abs(answer.num), answer.den),
    `Fair futures price = ${spot} · (1 + ${fraction(rate)}/2) = ${fraction(fair)}. ${action}: ${fraction(rational(Math.abs(answer.num), answer.den))} per share.`,
  )
}

function dutchBook(random: RandomInt): TestQuestion {
  const outcomes = random(3, 4)
  const prices = Array.from({ length: outcomes }, () => random(15, 45))
  const total = prices.reduce((sum, price) => sum + price, 0)
  if (total === 100) prices[0] += 1
  const sum = prices.reduce((all, price) => all + price, 0)
  const answer = Math.abs(sum - 100)
  return numberQuestion(
    'Arbitrage',
    `Contracts pay $100 if their outcome happens; exactly one of ${outcomes} outcomes will. They trade at $${prices.join(', $')}. What riskless profit can one set of trades lock in?`,
    answer,
    `The prices add to $${sum}, but exactly one contract pays $100. ${sum > 100 ? 'Sell one of each' : 'Buy one of each'} for $${answer} risk-free.`,
  )
}

export const ARBITRAGE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A true arbitrage is',
    correct: 'A riskless profit needing no net investment',
    wrong: ['Any trade with positive expected value', 'Buying low and hoping to sell high', 'A strategy with a high Sharpe ratio'],
    explanation: 'Statistical arbitrage has risk; real arbitrage can’t lose.',
  },
  {
    prompt: 'Arbitrage opportunities usually disappear quickly because',
    correct: 'Many traders compete to take them, pushing prices back into line',
    wrong: ['Regulators ban them', 'Exchanges cancel the trades', 'They never existed'],
    explanation: 'That competition is what enforces the law of one price, and why speed matters.',
  },
  {
    prompt: 'Limits to arbitrage mean mispricings can persist because',
    correct: 'Exploiting them needs capital and can lose money before they close',
    wrong: ['Arbitrage is always riskless in practice', 'Markets are perfectly efficient', 'Prices never diverge'],
    explanation: 'A gap can widen first; traders with limited capital may be forced out (as LTCM was).',
  },
  {
    prompt: 'The law of one price says',
    correct: 'Identical assets (or payoffs) must have the same price',
    wrong: ['All stocks cost the same', 'Prices never change within a day', 'Bid and ask must be equal'],
    explanation: 'If two things pay the same in every state, any price gap is an arbitrage.',
  },
]

/** The four Markets level 2 skills' question pools. */
export const ARBITRAGE_LESSON: Lesson = {
  keyIdea: [
    'An arbitrage is a set of trades that costs nothing (or makes money) today and can never lose later. It rests on ' +
      'the law of one price: two things with the same future payoffs must cost the same now, or you buy the cheap ' +
      'one and sell the dear one.',
    'Spot it by building the same payoff two ways: the same stock on two exchanges, an ETF and its basket of ' +
      'stocks, a future and the stock bought now and carried, or a full set of outcome contracts that together ' +
      'always pay $100.',
    'Real arbitrage is rarely free. Fees, the bid–ask spread, financing, settlement delays, and the risk of one leg ' +
      'filling before the other all eat into it, and fast firms close gaps within microseconds. Limits to arbitrage ' +
      'explain why some mispricings persist.',
  ],
  formulas: [
    String.raw`\text{same payoffs} \Rightarrow \text{same price}`,
    String.raw`F = S\,(1 + r\,T)`,
    String.raw`\text{profit} = (\text{sell price} - \text{buy price}) - \text{costs}`,
  ],
  example: {
    problem:
      'A company’s shares trade at $50.00 in New York and at £40.00 in London (one share each, interchangeable). The ' +
      'pound is worth $1.24. Is there an arbitrage, and what eats into it?',
    steps: [
      'Put both prices in one currency: £40.00 × 1.24 = $49.60 in London, against $50.00 in New York.',
      'Buy in London and sell in New York for 40 cents a share, about 0.8%, before costs.',
      'You also buy pounds to pay for the London shares, so lock in the exchange rate at the same moment; otherwise ' +
        'a move in the pound can erase the gap before you settle.',
      'Costs: fees on both trades and the currency spread, a few basis points each, perhaps 4 cents a share in all. ' +
        'Roughly 36 cents a share is left, if both legs fill at those prices.',
    ],
    answer: 'Yes: about 40 cents a share before costs, roughly 36 after, if you hedge the currency',
  },
  trap:
    'Ignoring legging risk. An arbitrage is only riskless if all the legs trade together. Fill one side and miss the ' +
    'other, and you are holding an ordinary, unhedged position.',
}

export const MARKET_MAKING_POOL: QuestionPool = {
  generated: [quoteAroundFair, edgeOnFill, uninformedFlow, fairValueOf],
  written: MARKET_MAKING_CONCEPTS,
}

export const ADVERSE_SELECTION_POOL: QuestionPool = {
  generated: [breakEvenSpread, glostenMilgrom, inventorySkew, expectedTradePnl, inventoryRisk],
  written: ADVERSE_SELECTION_CONCEPTS,
}

export const KELLY_POOL: QuestionPool = {
  generated: [evenMoneyKelly, oddsKelly, continuousKelly, wealthPath, halfKelly],
  written: KELLY_CONCEPTS,
}

export const ARBITRAGE_POOL: QuestionPool = {
  generated: [crossVenue, sureBet, etfBasket, cashAndCarry, dutchBook],
  written: ARBITRAGE_CONCEPTS,
}
