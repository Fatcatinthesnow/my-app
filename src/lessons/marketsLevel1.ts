import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, nonzero, num, numberQuestion, ONE, pick, sum } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Markets level 1: the order book, positions and P&L, time value of money, and basic instruments. */

/** "$20.05" from a whole number of cents. */
function dollars(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

/** "$1,250" for whole dollars, with a minus sign for losses. */
function money(amount: number): string {
  return `${amount < 0 ? '−' : ''}$${Math.abs(amount).toLocaleString('en-US')}`
}

function power(base: Rational, exponent: number): Rational {
  return rational(base.num ** exponent, base.den ** exponent)
}

const RATES = [rational(1, 10), rational(1, 20), rational(1, 4), rational(1, 5)]

// Order book & spread

function spreadAndMid(random: RandomInt): TestQuestion {
  const bid = random(1000, 2400)
  const ask = bid + random(1, 10)
  if (random(0, 1) === 0) {
    const answer = rational(bid + ask, 200)
    return numberQuestion(
      'Order book & spread',
      `The best bid is ${dollars(bid)} and the best ask is ${dollars(ask)}. What is the mid price, in dollars?`,
      answer,
      `Mid = (bid + ask)/2 = (${dollars(bid)} + ${dollars(ask)})/2 = $${(answer.num / answer.den).toFixed(3).replace(/0$/, '')} = ${fraction(answer)}.`,
    )
  }
  return numberQuestion(
    'Order book & spread',
    `The best bid is ${dollars(bid)} and the best ask is ${dollars(ask)}. What is the spread, in cents?`,
    ask - bid,
    `Spread = ask − bid = ${ask - bid} cents. It’s what you pay to trade immediately in both directions.`,
  )
}

function spreadInBps(random: RandomInt): TestQuestion {
  const mid = pick([2000, 2500, 4000, 5000, 10000], random)
  const spread = pick([2, 4, 5, 10, 20], random)
  const answer = rational(spread * 10000, mid)
  return numberQuestion(
    'Order book & spread',
    `A stock’s mid is ${dollars(mid)} and its spread is ${spread} cents. What is the spread in basis points of the mid?`,
    answer,
    `${spread}/${mid} of the price (both in cents) × 10,000 = ${fraction(answer)} bps.`,
  )
}

function roundTripCost(random: RandomInt): TestQuestion {
  const spread = random(1, 10)
  const shares = random(1, 40) * 100
  const answer = rational(spread * shares, 100)
  return numberQuestion(
    'Order book & spread',
    `You buy ${shares.toLocaleString('en-US')} shares at the ask and immediately sell them at the bid. The spread is ${spread} ${spread === 1 ? 'cent' : 'cents'}. How many dollars do you lose (ignoring fees)?`,
    answer,
    `You pay the full spread on every share: ${shares} × ${spread}¢ = ${spread * shares}¢ = ${fraction(answer)} dollars.`,
  )
}

function marketSellAverage(random: RandomInt): TestQuestion {
  const best = random(1500, 3000)
  const levels = Array.from({ length: 3 }, (_, index) => ({ cents: best - index, size: random(1, 4) * 100 }))
  const total = levels.reduce((sum, level) => sum + level.size, 0)
  const quantity = random(1, total / 100) * 100
  let remaining = quantity
  let centsBelow = 0
  for (const [index, level] of levels.entries()) {
    const filled = Math.min(remaining, level.size)
    centsBelow += filled * index
    remaining -= filled
  }
  const answer = rational(centsBelow, quantity)
  return numberQuestion(
    'Order book & spread',
    `The bids are ${levels.map((level) => `${level.size} @ ${dollars(level.cents)}`).join(', ')}. A market sell for ${quantity} shares arrives. On average, how many cents below the best bid does it sell?`,
    answer,
    `It fills down the book from the best bid; each level lower costs one more cent: ${centsBelow} cents in total over ${quantity} shares = ${fraction(answer)} cents a share.`,
  )
}

function depthWithin(random: RandomInt): TestQuestion {
  const best = random(1000, 3000)
  const levels = Array.from({ length: 4 }, (_, index) => ({ cents: best + index, size: random(1, 9) * 100 }))
  const ticks = random(0, 2)
  const answer = levels.slice(0, ticks + 1).reduce((sum, level) => sum + level.size, 0)
  return numberQuestion(
    'Order book & spread',
    `The asks are ${levels.map((level) => `${level.size} @ ${dollars(level.cents)}`).join(', ')}. How many shares can you buy at ${dollars(best + ticks)} or better?`,
    answer,
    `Add the sizes from ${dollars(best)} up to ${dollars(best + ticks)}: ${answer}.`,
  )
}

export const ORDER_BOOK_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A limit buy order priced below the best ask',
    correct: 'Rests on the book as a bid until someone sells to it',
    wrong: ['Fills immediately at the ask', 'Is rejected', 'Fills at the mid'],
    explanation: 'Only orders that cross the spread trade right away; the rest provide liquidity.',
  },
  {
    prompt: 'A market order guarantees',
    correct: 'Execution, but not the price',
    wrong: ['The price, but not execution', 'Both price and execution', 'The mid price'],
    explanation: 'It takes whatever liquidity is there; in a thin book it can walk several levels.',
  },
  {
    prompt: 'The bid–ask spread mainly compensates market makers for',
    correct: 'Providing immediacy and the risk of trading with better-informed traders',
    wrong: ['Exchange fees only', 'Government taxes', 'The time value of money'],
    explanation: 'Wider spreads appear in volatile or illiquid names, where that risk is larger.',
  },
  {
    prompt: 'Can you trade at the mid price?',
    correct: 'Not directly: it’s a reference point between the bid and ask',
    wrong: ['Yes, it’s the main trading price', 'Only with market orders', 'Only at the open'],
    explanation: 'Buyers pay the ask and sellers get the bid; the mid is a fair-value estimate.',
  },
]

export const ORDER_BOOK_LESSON: Lesson = {
  keyIdea: [
    'The order book lists resting limit orders: bids from buyers and asks from sellers. The best bid is the most ' +
      'anyone will pay right now; the best ask is the least anyone will sell for. The spread is the gap between ' +
      'them, and the mid is halfway.',
    'A limit order names a price and waits if it can’t trade there. A market order trades immediately against the ' +
      'book at whatever prices it reaches. A large market order “walks the book”: once the best level is used up, it ' +
      'fills at the next, worse one.',
    'Buying at the ask and selling at the bid loses the spread on every share. That is how market makers are paid ' +
      'for standing ready to trade. Spreads are often quoted in basis points of the mid, where 1 basis point is 0.01%.',
  ],
  formulas: [
    String.raw`\text{mid} = \frac{\text{bid} + \text{ask}}{2}`,
    String.raw`\text{spread} = \text{ask} - \text{bid}`,
    String.raw`\text{spread in bp} = \frac{\text{spread}}{\text{mid}} \times 10{,}000`,
  ],
  example: {
    problem:
      'The asks are 300 @ $50.02, 500 @ $50.03, and 1,000 @ $50.05, and the best bid is $49.98. You send a market ' +
      'buy for 1,000 shares. What is your average price, and how much more than the mid do you pay in total?',
    steps: [
      'Walk the book: 300 shares fill at $50.02, leaving 700; 500 fill at $50.03, leaving 200; the last 200 fill at ' +
        '$50.05.',
      String.raw`Count in cents above $50 to keep it simple: \(300 \times 2 + 500 \times 3 + 200 \times 5 = 600 + 1500 ` +
        String.raw`+ 1000 = 3100\) cents.`,
      String.raw`Average price: $50 plus \(\dfrac{3100}{1000} = 3.1\) cents, so $50.031 a share.`,
      String.raw`The mid is \(\dfrac{49.98 + 50.02}{2} = 50.00\), so you paid 3.1 cents a share over it: $31 in all.`,
      'Sanity check: a tiny order would have paid half the spread, 2 cents over the mid. Walking deeper cost the ' +
        'extra 1.1 cents a share.',
    ],
    answer: '$50.031 a share, $31 more than the mid in total',
  },
  trap:
    'Expecting a market order to get the price on your screen. The best ask only covers the size shown there; a ' +
    'bigger order fills deeper in the book at worse prices, and in a fast market the book can move before your ' +
    'order arrives. A limit order caps your price, but it might not fill.',
}

// Positions & P&L

function averageCostRealized(random: RandomInt): TestQuestion {
  const firstPrice = random(10, 40)
  const secondPrice = firstPrice + random(-5, 5)
  const lot = random(1, 5) * 100
  const sold = lot * random(1, 2) - (random(0, 1) === 0 ? 0 : lot / 2)
  const salePrice = Math.max(firstPrice, secondPrice) + random(-3, 6)
  const averageCost = rational(firstPrice + secondPrice, 2)
  const answer = multiply(rational(sold), subtract(rational(salePrice), averageCost))
  return numberQuestion(
    'Positions & P&L',
    `You buy ${lot} shares at $${firstPrice}, then ${lot} more at $${secondPrice}, then sell ${sold} at $${salePrice}. Using average cost, what is your realized P&L in dollars?`,
    answer,
    `Average cost = ($${firstPrice} + $${secondPrice})/2 = $${((firstPrice + secondPrice) / 2).toFixed(2)}. Realized = ${sold} × ($${salePrice} − $${((firstPrice + secondPrice) / 2).toFixed(2)}) = ${fraction(answer)} dollars.`,
  )
}

function shortPnl(random: RandomInt): TestQuestion {
  const shares = random(1, 10) * 100
  const entry = random(20, 80)
  const exit = entry + random(-10, 10)
  const answer = shares * (entry - exit)
  return numberQuestion(
    'Positions & P&L',
    `You short ${shares} shares at $${entry} and buy them back at $${exit}. What is your P&L in dollars?`,
    answer,
    `A short profits when the price falls: ${shares} × ($${entry} − $${exit}) = ${num(answer)} dollars.`,
  )
}

function finalPosition(random: RandomInt): TestQuestion {
  const trades = Array.from({ length: random(4, 6) }, () => ({ side: random(0, 1) === 0 ? 'buy' : 'sell', size: random(1, 9) * 100 }))
  const answer = trades.reduce((position, trade) => position + (trade.side === 'buy' ? trade.size : -trade.size), 0)
  return numberQuestion(
    'Positions & P&L',
    `Starting flat, you ${trades.map((trade) => `${trade.side} ${trade.size}`).join(', then ')}. What is your position? (Short is negative.)`,
    answer,
    `Add buys and subtract sells: ${num(answer)} shares${answer < 0 ? ' (short)' : answer > 0 ? ' (long)' : ' (flat)'}.`,
  )
}

function markToMarket(random: RandomInt): TestQuestion {
  const shares = random(1, 9) * 100
  const cost = random(20, 60)
  const sellShares = random(1, shares / 100 - (shares === 100 ? 0 : 1)) * 100
  const remainingShares = shares - sellShares
  const salePrice = cost + random(-5, 8)
  const mark = cost + random(-6, 10)
  const realized = sellShares * (salePrice - cost)
  const unrealized = remainingShares * (mark - cost)
  const answer = realized + unrealized
  return numberQuestion(
    'Positions & P&L',
    `You buy ${shares} shares at $${cost}, sell ${sellShares} at $${salePrice}, and the stock now trades at $${mark}. What is your total P&L (realized + unrealized), in dollars?`,
    answer,
    `Realized: ${sellShares} × ($${salePrice} − $${cost}) = ${money(realized)}. Unrealized: ${remainingShares} × ($${mark} − $${cost}) = ${money(unrealized)}. Total ${num(answer)} dollars.`,
  )
}

function positionReturn(random: RandomInt): TestQuestion {
  const entry = pick([20, 25, 40, 50, 80, 100], random)
  const exit = entry + random(-10, 15)
  const answer = rational((exit - entry) * 100, entry)
  return numberQuestion(
    'Positions & P&L',
    `You buy at $${entry} and sell at $${exit}. What is your return, in percent?`,
    answer,
    `(${exit} − ${entry})/${entry} × 100 = ${fraction(answer)}%.`,
  )
}

export const PNL_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Compared with a long stock position, a short position’s potential loss is',
    correct: 'Unlimited, since the price can keep rising',
    wrong: ['Limited to the sale price', 'Always smaller', 'Zero if you have margin'],
    explanation: 'A long can lose at most what was paid; a short’s loss grows with every dollar the price rises.',
  },
  {
    prompt: 'Unrealized P&L is',
    correct: 'The gain or loss on positions still held, marked to the current price',
    wrong: ['Profit already taken in cash', 'Only losses, never gains', 'P&L from options only'],
    explanation: 'It becomes realized when the position is closed; desks mark everything to market daily.',
  },
  {
    prompt: 'A stock falls 50% and then rises 50%. Overall it is',
    correct: 'Down 25%',
    wrong: ['Back to even', 'Up 25%', 'Down 50%'],
    explanation: '0.5 × 1.5 = 0.75. Percentage moves compound, so losses need bigger gains to recover.',
  },
  {
    prompt: 'You hold 100 shares and sell 300. Your position is',
    correct: 'Short 200',
    wrong: ['Flat', 'Long 200', 'Short 300'],
    explanation: 'Selling more than you own leaves you owing shares: 100 − 300 = −200.',
  },
]

export const PNL_LESSON: Lesson = {
  keyIdea: [
    'Your position is your net number of shares: buys add, sells subtract, and below zero you are short. Shorting ' +
      'means selling borrowed shares now and buying them back later, so you profit when the price falls.',
    'Realized P&L is locked in when you close shares. Unrealized P&L is the paper gain on shares you still hold, ' +
      'marked at today’s price. With average cost, every share you hold cost the weighted average of your buys.',
    'Return compares P&L with what you paid. Percentage moves compound instead of adding, so think in growth ' +
      'factors: a 10% rise is × 1.10 and a 10% fall is × 0.90.',
  ],
  formulas: [
    String.raw`\text{Long P\&L} = (\text{exit} - \text{entry}) \times \text{shares}`,
    String.raw`\text{Short P\&L} = (\text{entry} - \text{exit}) \times \text{shares}`,
    String.raw`\text{Average cost} = \frac{\text{total paid}}{\text{shares bought}}`,
    String.raw`\text{Return} = \frac{\text{exit} - \text{entry}}{\text{entry}}`,
  ],
  example: {
    problem:
      'You buy 200 shares at $40, then 300 at $45, then sell 400 at $48. The stock now trades at $46. Using average ' +
      'cost, what are your realized, unrealized, and total P&L?',
    steps: [
      String.raw`Average cost: \(\dfrac{200 \times 40 + 300 \times 45}{500} = \dfrac{8000 + 13500}{500} = 43\) dollars.`,
      String.raw`Realized, on the 400 sold: \((48 - 43) \times 400 = 2000\) dollars.`,
      String.raw`You still hold 100 shares. Unrealized: \((46 - 43) \times 100 = 300\) dollars.`,
      String.raw`Total: \(2000 + 300 = 2300\) dollars.`,
      String.raw`Check with cash: you paid \(21{,}500\), got back \(400 \times 48 = 19{,}200\), and hold shares worth ` +
        String.raw`\(100 \times 46 = 4{,}600\). \(19{,}200 + 4{,}600 - 21{,}500 = 2{,}300\).`,
    ],
    answer: '$2,000 realized, $300 unrealized, $2,300 in total',
  },
  trap:
    'Adding percentage returns. Up 10% then down 10% isn’t break-even: ' +
    String.raw`\(1.10 \times 0.90 = 0.99\), a 1% loss. Multiply growth factors instead (or add log returns, which do ` +
    'add up).',
}

// Time value of money

function futureValue(random: RandomInt): TestQuestion {
  const rate = pick(RATES, random)
  const years = random(1, 2)
  // A multiple of (1 + r)'s denominator to the power n, so the future value is whole dollars.
  const principal = add(ONE, rate).den ** years * random(1, 5)
  const answer = multiply(rational(principal), power(add(ONE, rate), years))
  return numberQuestion(
    'Time value of money',
    `$${principal.toLocaleString('en-US')} earns ${fraction(multiply(rate, rational(100)))}% a year, compounded annually. What is it worth after ${years} ${years === 1 ? 'year' : 'years'}?`,
    answer,
    `FV = P(1 + r)^{n} = ${principal} · (${fraction(add(ONE, rate))})^{${years}} = ${fraction(answer)}.`,
  )
}

function presentValue(random: RandomInt): TestQuestion {
  const rate = pick(RATES, random)
  const years = random(1, 2)
  const growth = power(add(ONE, rate), years)
  const payment = growth.num * random(1, 3)
  const answer = divide(rational(payment), growth)
  return numberQuestion(
    'Time value of money',
    `What is the present value of $${payment.toLocaleString('en-US')} paid in ${years} ${years === 1 ? 'year' : 'years'}, discounting at ${fraction(multiply(rate, rational(100)))}% a year?`,
    answer,
    `PV = F/(1 + r)^{n} = ${payment}/(${fraction(add(ONE, rate))})^{${years}} = ${fraction(answer)}.`,
  )
}

function perpetuity(random: RandomInt): TestQuestion {
  const payment = random(1, 10) * 10
  const rate = pick([rational(1, 20), rational(1, 10), rational(2, 25), rational(1, 25)], random)
  if (random(0, 1) === 0) {
    const answer = divide(rational(payment), rate)
    return numberQuestion(
      'Time value of money',
      `A perpetuity pays $${payment} a year forever, starting in one year. At ${fraction(multiply(rate, rational(100)))}% a year, what is it worth today?`,
      answer,
      `PV = C/r = ${payment}/${fraction(rate)} = ${fraction(answer)}.`,
    )
  }
  const growth = pick([rational(1, 50), rational(1, 100)], random)
  const growingPayment = random(1, 4) * 10
  const growingRate = pick([rational(1, 10), rational(2, 25)], random)
  const answer = divide(rational(growingPayment), subtract(growingRate, growth))
  return numberQuestion(
    'Time value of money',
    `A payment of $${growingPayment} next year grows ${fraction(multiply(growth, rational(100)))}% a year forever. At ${fraction(multiply(growingRate, rational(100)))}% a year, what is it worth today?`,
    answer,
    `Growing perpetuity: PV = C/(r − g) = ${growingPayment}/(${fraction(growingRate)} − ${fraction(growth)}) = ${fraction(answer)}.`,
  )
}

function effectiveRate(random: RandomInt): TestQuestion {
  const nominal = pick([rational(1, 10), rational(1, 5), rational(2, 25), rational(3, 25)], random)
  const half = divide(nominal, rational(2))
  const answer = multiply(subtract(power(add(ONE, half), 2), ONE), rational(100))
  return numberQuestion(
    'Time value of money',
    `A ${fraction(multiply(nominal, rational(100)))}% annual rate is compounded twice a year. What is the effective annual rate, in percent?`,
    answer,
    `(1 + r/2)^{2} − 1 = (${fraction(add(ONE, half))})^{2} − 1, which is ${fraction(answer)}%: a bit more than ${fraction(multiply(nominal, rational(100)))}% because interest earns interest.`,
  )
}

function annuity(random: RandomInt): TestQuestion {
  const rate = pick([rational(1, 10), rational(1, 4), rational(1, 5)], random)
  const years = random(2, 3)
  const payment = power(add(ONE, rate), years).num * random(1, 2)
  const answer = sum(Array.from({ length: years }, (_, index) => divide(rational(payment), power(add(ONE, rate), index + 1))))
  return numberQuestion(
    'Time value of money',
    `An annuity pays $${payment.toLocaleString('en-US')} at the end of each of the next ${years} years. At ${fraction(multiply(rate, rational(100)))}% a year, what is it worth today?`,
    answer,
    `Discount each payment: ${Array.from({ length: years }, (_, index) => `${payment}/(${fraction(add(ONE, rate))})^{${index + 1}}`).join(' + ')} = ${fraction(answer)}.`,
  )
}

export const TIME_VALUE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: '$1 compounded continuously at rate r for T years grows to',
    correct: 'e^{rT}',
    wrong: ['1 + rT', '(1 + r)^{T}', 'rT'],
    explanation: 'The limit of (1 + r/m)^{mT} as m → ∞; derivatives pricing uses it throughout.',
  },
  {
    prompt: 'A project’s net present value is positive. That means',
    correct: 'Its discounted cash flows are worth more than its cost',
    wrong: ['It pays back within a year', 'Its cash flows add up to more than its cost, undiscounted', 'Its interest rate is positive'],
    explanation: 'NPV compares like with like by discounting everything to today.',
  },
  {
    prompt: 'At about 8% a year, money doubles in roughly',
    correct: '9 years',
    wrong: ['8 years', '12 years', '25 years'],
    explanation: 'Rule of 72: 72/8 = 9.',
  },
  {
    prompt: 'If interest rates rise, the present value of a fixed future payment',
    correct: 'Falls',
    wrong: ['Rises', 'Stays the same', 'Becomes negative'],
    explanation: 'Higher discount rates shrink PV = F/(1 + r)^{n}; that’s why bond prices fall when yields rise.',
  },
]

export const TIME_VALUE_LESSON: Lesson = {
  keyIdea: [
    'A dollar today is worth more than a dollar later, because today’s dollar can earn interest in the meantime. ' +
      'Compounding grows money forward; discounting runs the same thing backward, turning a future payment into its ' +
      'present value.',
    'Value a stream of payments by discounting each one to today and adding them up. Two shortcuts: a perpetuity ' +
      String.raw`paying \(C\) a year forever is worth \(\dfrac{C}{r}\), and if the payment grows at \(g\) a year it ` +
      String.raw`is worth \(\dfrac{C}{r - g}\) (only when \(g < r\)).`,
    'Compounding more often earns interest on interest sooner: 12% a year compounded monthly is 1% a month, ' +
      String.raw`an effective \(1.01^{12} - 1 \approx 12.68\%\) a year. Compounded continuously, $1 grows to ` +
      String.raw`\(e^{rT}\). Rule of 72: money doubles in about 72 ÷ (rate in percent) years.`,
  ],
  formulas: [
    String.raw`FV = PV\,(1 + r)^T`,
    String.raw`PV = \frac{FV}{(1 + r)^T}`,
    String.raw`\text{Perpetuity: } \frac{C}{r}, \qquad \text{growing: } \frac{C}{r - g}`,
    String.raw`\text{Annuity: } C \cdot \frac{1 - (1 + r)^{-T}}{r}`,
  ],
  example: {
    problem:
      'Would you rather have $1,000 now, or $600 in one year and $600 in two years, if you can earn 10% a year?',
    steps: [
      'Put both choices on the same date, today. $1,000 now is already a present value.',
      String.raw`The first $600 is a year away: \(\dfrac{600}{1.1} \approx 545.45\).`,
      String.raw`The second is two years away: \(\dfrac{600}{1.1^2} = \dfrac{600}{1.21} \approx 495.87\).`,
      String.raw`Add: \(545.45 + 495.87 = 1041.32\), which beats $1,000 by about $41.`,
      'Check by going forward: invest the $1,000 at 10% and you have $1,100 after a year. Take out $600, leaving ' +
        '$500, which grows to $550 by year two: $50 short of the second $600. That $50 is worth ' +
        String.raw`\(\dfrac{50}{1.21} \approx 41.32\) today.`,
    ],
    answer: 'Take the two payments: they’re worth about $1,041 today',
  },
  trap:
    'Adding money from different dates as if it were the same. The two payments total $1,200, but at 10% they’re ' +
    'worth $1,041 today, and at 15% only ' +
    String.raw`\(\dfrac{600}{1.15} + \dfrac{600}{1.15^2} \approx 975\), less than $1,000. Always discount to one date ` +
    'before comparing.',
}

// Stocks, bonds & futures

function zeroCouponPrice(random: RandomInt): TestQuestion {
  const rate = pick([rational(1, 20), rational(1, 10), rational(1, 4), rational(1, 5)], random)
  // Two-year prices at small yields have huge denominators (like 40000/441), so those are one-year bonds.
  const years = rate.den <= 5 ? random(1, 2) : 1
  const answer = divide(rational(100), power(add(ONE, rate), years))
  return numberQuestion(
    'Stocks, bonds & futures',
    `A zero-coupon bond pays $100 in ${years} ${years === 1 ? 'year' : 'years'}. Its yield is ${fraction(multiply(rate, rational(100)))}% a year. What is its price?`,
    answer,
    `Price = 100/(1 + y)^{n} = 100/(${fraction(add(ONE, rate))})^{${years}} = ${fraction(answer)}.`,
  )
}

function couponBondPrice(random: RandomInt): TestQuestion {
  // Yields of 20% and 25% keep the two-year price a fraction you can work out by hand.
  const rate = pick([rational(1, 4), rational(1, 5)], random)
  const coupon = random(2, 30)
  const growth = add(ONE, rate)
  const answer = add(divide(rational(coupon), growth), divide(rational(100 + coupon), power(growth, 2)))
  return numberQuestion(
    'Stocks, bonds & futures',
    `A 2-year bond pays a $${coupon} coupon each year and $100 at maturity. Its yield is ${fraction(multiply(rate, rational(100)))}%. What is its price?`,
    answer,
    `${coupon}/${fraction(growth)} + ${100 + coupon}/(${fraction(growth)})^{2} = ${fraction(answer)}. ` +
      (coupon * rate.den > 100 * rate.num ? 'Coupon above yield: it trades above par.' : coupon * rate.den < 100 * rate.num ? 'Coupon below yield: it trades below par.' : 'Coupon equals yield: it trades at par.'),
  )
}

function durationMove(random: RandomInt): TestQuestion {
  const duration = random(2, 15)
  const change = pick([10, 25, 50, 100, -25, -50], random)
  const answer = rational(-duration * change, 100)
  return numberQuestion(
    'Stocks, bonds & futures',
    `A bond has modified duration ${duration}. Yields ${change > 0 ? 'rise' : 'fall'} ${Math.abs(change)} basis points. About what percent does its price change? (Falls are negative.)`,
    answer,
    `%ΔP ≈ −D × Δy = −${duration} × ${num(change)} bp = ${fraction(answer)}%.`,
  )
}

function costOfCarry(random: RandomInt): TestQuestion {
  // Multiples of $40 make S · rT whole for these rates and terms.
  const spot = random(1, 10) * 40
  const rate = pick([rational(1, 20), rational(1, 10)], random)
  const months = pick([6, 12], random)
  const time = rational(months, 12)
  const dividend = random(0, 1) === 0 ? 0 : random(1, 3)
  const answer = subtract(multiply(rational(spot), add(ONE, multiply(rate, time))), rational(dividend))
  return numberQuestion(
    'Stocks, bonds & futures',
    `A stock trades at $${spot}. Interest is ${fraction(multiply(rate, rational(100)))}% a year (simple)${dividend > 0 ? `, and it pays a $${dividend} dividend before delivery` : ''}. What is the fair ${months}-month futures price?`,
    answer,
    `Buying now and carrying costs interest: F = S(1 + rT)${dividend > 0 ? ' − dividends' : ''} = ${spot} · (1 + ${fraction(rate)} · ${fraction(time)})${dividend > 0 ? ` − ${dividend}` : ''} = ${fraction(answer)}.`,
  )
}

function futuresPnl(random: RandomInt): TestQuestion {
  const contracts = random(1, 5)
  const multiplier = pick([50, 20, 5], random)
  const move = nonzero(-20, 20, random)
  const answer = contracts * multiplier * move
  const name = { 50: 'E-mini S&P 500', 20: 'E-mini Nasdaq-100', 5: 'Micro E-mini S&P 500' }[multiplier]
  return numberQuestion(
    'Stocks, bonds & futures',
    `You are long ${contracts} ${name} ${contracts === 1 ? 'future' : 'futures'} ($${multiplier} per index point). The index moves ${num(move)} points. What is your P&L in dollars?`,
    answer,
    `${contracts} × $${multiplier} × ${num(move)} = ${num(answer)} dollars.`,
  )
}

function leverage(random: RandomInt): TestQuestion {
  const notional = random(2, 20) * 10000
  const marginPercent = pick([5, 10, 20, 25, 50], random)
  const answer = 100 / marginPercent
  return numberQuestion(
    'Stocks, bonds & futures',
    `A $${notional.toLocaleString('en-US')} futures position needs ${marginPercent}% initial margin. What leverage is that (notional ÷ margin)?`,
    answer,
    `Margin = ${marginPercent}% of $${notional.toLocaleString('en-US')} = $${((notional * marginPercent) / 100).toLocaleString('en-US')}; leverage = 100/${marginPercent} = ${answer}×.`,
  )
}

export const INSTRUMENT_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'When interest rates rise, existing bond prices',
    correct: 'Fall',
    wrong: ['Rise', 'Don’t change', 'Rise for long bonds only'],
    explanation: 'New bonds pay more, so old ones must get cheaper to compete; longer bonds move more (higher duration).',
  },
  {
    prompt: 'Futures differ from forwards mainly in that futures',
    correct: 'Trade on exchanges and are marked to market daily',
    wrong: ['Never require margin', 'Can’t be closed early', 'Always settle in cash'],
    explanation: 'Daily settlement through a clearinghouse removes most counterparty risk.',
  },
  {
    prompt: 'A futures curve in contango has',
    correct: 'Later delivery dates priced higher than nearer ones',
    wrong: ['Later dates priced lower', 'All dates at the spot price', 'Only one delivery date'],
    explanation: 'Typical when carrying costs (interest, storage) exceed any benefit of holding the asset; the reverse is backwardation.',
  },
  {
    prompt: 'A stock’s market capitalization is',
    correct: 'Share price × shares outstanding',
    wrong: ['Annual revenue', 'Price ÷ earnings', 'Book value of assets'],
    explanation: 'It’s the market value of the company’s equity.',
  },
]

export const INSTRUMENTS_LESSON: Lesson = {
  keyIdea: [
    'A stock is a share of a company, and its market capitalization is price × shares outstanding. A bond is a ' +
      'loan: it pays fixed coupons and returns its $100 face value at maturity, and its price is those payments ' +
      'discounted at the bond’s yield.',
    'So bond prices move opposite to yields: when rates rise, fixed payments are worth less today. Duration says ' +
      String.raw`by how much: with modified duration \(D\), the price falls about \(D\%\) for each 1 percentage point ` +
      '(100 basis points) rise in yield.',
    'A futures contract fixes a price today for delivery later. Its fair price comes from the cost of carry: you ' +
      'could instead borrow, buy the stock now, and hold it, so the futures price is spot plus interest, minus any ' +
      'dividends you’d collect. Futures trade on exchanges and settle gains and losses daily through margin, which ' +
      'gives leverage: notional ÷ margin.',
  ],
  formulas: [
    String.raw`P = \sum_{t=1}^{T} \frac{c}{(1 + y)^t} + \frac{100}{(1 + y)^T}`,
    String.raw`\frac{\Delta P}{P} \approx -D \cdot \Delta y`,
    String.raw`F = S\,(1 + rT) - \text{dividends}`,
  ],
  example: {
    problem:
      'A 3-year bond pays a $5 coupon each year and $100 at maturity. What is its price at a 5% yield, and at a ' +
      '6% yield?',
    steps: [
      String.raw`At 5%: \(\dfrac{5}{1.05} + \dfrac{5}{1.05^2} + \dfrac{105}{1.05^3} = 100\). When the coupon rate ` +
        'equals the yield, a bond prices at its face value, “par”.',
      String.raw`At 6%, discount each payment again: \(\dfrac{5}{1.06} \approx 4.717\), ` +
        String.raw`\(\dfrac{5}{1.06^2} \approx 4.450\), and \(\dfrac{105}{1.06^3} \approx 88.160\).`,
      String.raw`Add them: \(4.717 + 4.450 + 88.160 \approx 97.33\). The yield rose, so the price fell, by about 2.7%.`,
      String.raw`Duration check: this bond’s modified duration is about 2.72, so \(\dfrac{\Delta P}{P} \approx -2.72 ` +
        String.raw`\times 1\% = -2.72\%\), predicting $97.28. Close: the small gap is convexity, since prices fall a ` +
        'little less than duration predicts.',
    ],
    answer: '$100 at 5%, and about $97.33 at 6%',
  },
  trap:
    'Reading a futures price as a forecast. It’s set by the cost of carry, spot plus financing minus dividends, so a ' +
    'futures price above spot (contango) usually reflects interest rates, not a market bet that the price will rise.',
}

/** The four Markets level 1 skills' question pools. */
export const ORDER_BOOK_POOL: QuestionPool = {
  generated: [spreadAndMid, spreadInBps, roundTripCost, marketSellAverage, depthWithin],
  written: ORDER_BOOK_CONCEPTS,
}

export const PNL_POOL: QuestionPool = {
  generated: [averageCostRealized, shortPnl, finalPosition, markToMarket, positionReturn],
  written: PNL_CONCEPTS,
}

export const TIME_VALUE_POOL: QuestionPool = {
  generated: [futureValue, presentValue, perpetuity, effectiveRate, annuity],
  written: TIME_VALUE_CONCEPTS,
}

export const INSTRUMENTS_POOL: QuestionPool = {
  generated: [zeroCouponPrice, couponBondPrice, durationMove, costOfCarry, futuresPnl, leverage],
  written: INSTRUMENT_CONCEPTS,
}
