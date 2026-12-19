import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, MINUS, nonzero, num, numberQuestion, ONE, pick, sum } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Probability level 3: limit theorems, estimation, hypothesis tests, and regression. */

/** Sample sizes with whole square roots, so standard errors stay exact. */
const SQUARE_SIZES = [4, 9, 16, 25, 36, 49, 64, 100, 144, 400]

function mean(values: number[]): Rational {
  return rational(
    values.reduce((total, value) => total + value, 0),
    values.length,
  )
}

/** Distinct small whole numbers in increasing order, for data sets worked by hand. */
function dataSet(count: number, low: number, high: number, random: RandomInt): number[] {
  const values = [random(low, high)]
  while (values.length < count) values.push(values[values.length - 1] + random(1, 4))
  return values
}

function listText(values: number[]): string {
  return values.map(num).join(', ')
}

// LLN & CLT

function standardError(random: RandomInt): TestQuestion {
  const n = pick(SQUARE_SIZES, random)
  const sigma = random(2, 30)
  const answer = rational(sigma, Math.sqrt(n))
  return numberQuestion(
    'LLN & CLT',
    `Returns have standard deviation ${sigma}. What is the standard error of the average of ${n} independent returns?`,
    answer,
    `SE = σ/√n = ${sigma}/√${n} = ${sigma}/${Math.sqrt(n)} = ${fraction(answer)}.`,
  )
}

function diceSumVariance(random: RandomInt): TestQuestion {
  const dice = random(2, 20) * 6
  const askMean = random(0, 1) === 0
  const answer = askMean ? rational(7 * dice, 2) : rational(35 * dice, 12)
  return numberQuestion(
    'LLN & CLT',
    `${dice} fair dice are rolled. What is the ${askMean ? 'mean' : 'variance'} of their sum? (The CLT says the sum is close to normal.)`,
    answer,
    askMean
      ? `Each die averages 7/2, so ${dice} · 7/2 = ${fraction(answer)}.`
      : `Each die has variance 35/12, and independent variances add: ${dice} · 35/12 = ${fraction(answer)}.`,
  )
}

function moreSamples(random: RandomInt): TestQuestion {
  const n = random(2, 20) * 10
  const factor = random(2, 4)
  const answer = n * factor * factor
  return numberQuestion(
    'LLN & CLT',
    `A backtest averages ${n} independent trades. How many trades would make the standard error ${factor} times smaller?`,
    answer,
    `SE shrinks like 1/√n, so ${factor} times smaller needs ${factor}^{2} = ${factor * factor} times the data: ${n} · ${factor * factor} = ${answer}.`,
  )
}

function coinZScore(random: RandomInt): TestQuestion {
  const n = pick([16, 36, 64, 100, 144, 400, 900], random)
  const sd = Math.sqrt(n) / 2
  const z = pick([-3, -2, -1, 1, 2, 3], random)
  const heads = n / 2 + z * sd
  return numberQuestion(
    'LLN & CLT',
    `A fair coin is flipped ${n} times and lands heads ${heads} times. How many standard deviations is that from the expected count? (Below is negative.)`,
    z,
    `Heads ~ Binomial(${n}, 1/2): mean ${n / 2}, SD √(${n} · 1/4) = ${sd}. z = (${heads} − ${n / 2})/${sd} = ${num(z)}.`,
  )
}

function proportionError(random: RandomInt): TestQuestion {
  const n = pick(SQUARE_SIZES, random)
  const answer = rational(1, 2 * Math.sqrt(n))
  return numberQuestion(
    'LLN & CLT',
    `A poll asks ${n} people a yes/no question where the true yes rate is 1/2. What is the standard error of the sample proportion?`,
    answer,
    `SE = √(p(1 − p)/n) = √(1/4 ÷ ${n}) = 1/(2 · ${Math.sqrt(n)}) = ${fraction(answer)}.`,
  )
}

function meanVariance(random: RandomInt): TestQuestion {
  const variance = random(2, 50)
  const n = random(2, 25)
  const answer = rational(variance, n)
  return numberQuestion(
    'LLN & CLT',
    `X₁, …, X_{${n}} are independent with variance ${variance} each. What is the variance of their average?`,
    answer,
    `Var(X̄) = σ^{2}/n = ${variance}/${n} = ${fraction(answer)}.`,
  )
}

export const LIMIT_THEOREM_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'The law of large numbers says that as the sample grows, the sample mean',
    correct: 'Converges to the true mean',
    wrong: ['Becomes normally distributed', 'Corrects past deviations by swinging the other way', 'Has growing variance'],
    explanation: 'Averages settle down; past streaks are diluted, not reversed. Normality of the average is the CLT.',
  },
  {
    prompt: 'The central limit theorem needs the variables to have',
    correct: 'Finite variance',
    wrong: ['A normal distribution', 'Only positive values', 'A symmetric distribution'],
    explanation: 'With finite variance, sums of i.i.d. variables look normal whatever their shape. The Cauchy distribution, with no variance, never does.',
  },
  {
    prompt: 'To halve the standard error of an average, you need',
    correct: '4 times as many samples',
    wrong: ['2 times as many samples', '√2 times as many samples', '8 times as many samples'],
    explanation: 'SE ∝ 1/√n, so halving it takes n → 4n.',
  },
  {
    prompt: 'The average of 1,000 rolls of a fair die is approximately distributed as',
    correct: 'Normal, centered at 3.5',
    wrong: ['Uniform on 1 to 6', 'Exactly 3.5 every time', 'Normal, centered at 3'],
    explanation: 'CLT: mean 3.5 and SD √(35/12)/√1000 ≈ 0.054, so nearly always between 3.4 and 3.6.',
  },
  {
    prompt: 'A strategy wins 51% of independent bets at even odds. Over many bets its average profit per bet',
    correct: 'Settles near 2% of the stake',
    wrong: ['Stays random forever', 'Settles near 51% of the stake', 'Settles near 1% of the stake'],
    explanation: 'Expected profit is 0.51 − 0.49 = 0.02 per unit bet, and the LLN makes the average converge to it.',
  },
]

export const LIMIT_THEOREMS_LESSON: Lesson = {
  keyIdea: [
    'The law of large numbers says the average of many independent draws settles at the true mean. It does this ' +
      'by dilution, not correction: a streak of heads is never paid back by tails, it just matters less and less ' +
      'as more flips pile up.',
    'The central limit theorem says more: as long as one draw has finite variance, the sum or average of many ' +
      'independent draws is close to normal, whatever a single draw looks like. So two numbers, the mean and the ' +
      'standard deviation, are enough to answer questions about a total.',
    String.raw`Know how they scale. Over \(n\) draws the sum’s mean grows like \(n\) but its SD only like ` +
      String.raw`\(\sqrt{n}\). The average’s SD, the standard error, shrinks like \(\dfrac{1}{\sqrt{n}}\), so halving ` +
      'the error takes four times the data. Then read probabilities off the normal: about 68% within 1 SD, 95% ' +
      'within 2, and 99.7% within 3.',
  ],
  formulas: [
    String.raw`\bar X_n \to \mu \ \text{ as } n \to \infty`,
    String.raw`E[S_n] = n\mu, \quad \text{SD}(S_n) = \sigma\sqrt{n}`,
    String.raw`\text{SE}(\bar X) = \frac{\sigma}{\sqrt{n}}`,
    String.raw`\frac{\bar X - \mu}{\sigma / \sqrt{n}} \approx N(0, 1)`,
  ],
  example: {
    problem:
      'A market maker does 400 independent trades a day. Each earns $1 on average with a standard deviation of $20. ' +
      'Roughly what is the chance the day loses money overall? How many trades a day would bring that chance down ' +
      'to about 2.5%?',
    steps: [
      String.raw`The day’s P&L is a sum of 400 trades. Its mean is \(400 \cdot \$1 = \$400\), and its SD is ` +
        String.raw`\(\$20 \cdot \sqrt{400} = \$400\), not \(400 \cdot \$20\).`,
      'By the CLT the total is close to normal, even though a single trade’s P&L may look nothing like a bell curve.',
      String.raw`A loss means a total below 0, which is \(\dfrac{0 - 400}{400} = -1\) SD. About 68% of a normal lies ` +
        String.raw`within 1 SD, so each tail holds about 16%: \(P(\text{loss}) \approx 16\%\).`,
      String.raw`For 2.5% the loss line must be 2 SDs below the mean. With \(n\) trades the mean is \(n\) and the SD ` +
        String.raw`is \(20\sqrt{n}\), so the distance is \(\dfrac{n}{20\sqrt{n}} = \dfrac{\sqrt{n}}{20}\) SDs.`,
      String.raw`Set \(\dfrac{\sqrt{n}}{20} = 2\): \(\sqrt{n} = 40\), so \(n = 1600\). Four times the trades doubles ` +
        'the safety margin.',
    ],
    answer: 'About 16%; 1,600 trades a day brings it to about 2.5%',
  },
  trap:
    String.raw`Scaling the SD by \(n\) instead of \(\sqrt{n}\). Independent risks partly cancel, so the SD of a sum ` +
    String.raw`of \(n\) is \(\sigma\sqrt{n}\), not \(n\sigma\). And the law of large numbers isn’t the gambler’s ` +
    'fallacy: after ten heads in a row the next flip is still 50/50.',
}

// Estimation

function coinMle(random: RandomInt): TestQuestion {
  const n = random(5, 40)
  const heads = random(1, n - 1)
  const answer = rational(heads, n)
  return numberQuestion(
    'Estimation',
    `A coin lands heads ${heads} times in ${n} flips. What is the maximum likelihood estimate of its chance of heads?`,
    answer,
    `The likelihood p^{${heads}}(1 − p)^{${n - heads}} peaks at the observed share: ${heads}/${n} = ${fraction(answer)}.`,
  )
}

function exponentialMle(random: RandomInt): TestQuestion {
  const data = dataSet(random(3, 5), 1, 6, random)
  const total = data.reduce((sum, value) => sum + value, 0)
  const answer = rational(data.length, total)
  return numberQuestion(
    'Estimation',
    `Waiting times (in minutes) ${listText(data)} come from an exponential distribution with rate λ. What is the maximum likelihood estimate of λ?`,
    answer,
    `The MLE of the rate is 1/(sample mean) = n/Σx = ${data.length}/${total} = ${fraction(answer)}.`,
  )
}

function poissonMle(random: RandomInt): TestQuestion {
  const data = Array.from({ length: random(3, 6) }, () => random(0, 9))
  const answer = mean(data)
  return numberQuestion(
    'Estimation',
    `Daily counts of large trades were ${listText(data)}, modeled as Poisson(λ). What is the maximum likelihood estimate of λ?`,
    answer,
    `For a Poisson, the MLE of λ is the sample mean: ${data.reduce((total, value) => total + value, 0)}/${data.length} = ${fraction(answer)}.`,
  )
}

function uniformEstimates(random: RandomInt): TestQuestion {
  const data = dataSet(random(3, 5), 1, 10, random)
  const maximum = Math.max(...data)
  if (random(0, 1) === 0) {
    return numberQuestion(
      'Estimation',
      `Draws ${listText(data)} come from a uniform distribution on [0, θ]. What is the maximum likelihood estimate of θ?`,
      maximum,
      `The likelihood is (1/θ)^{n} for θ ≥ every draw and 0 otherwise, so it peaks at the largest draw: ${maximum}.`,
    )
  }
  const answer = multiply(rational(2), mean(data))
  return numberQuestion(
    'Estimation',
    `Draws ${listText(data)} come from a uniform distribution on [0, θ]. What is the method-of-moments estimate of θ?`,
    answer,
    `E[X] = θ/2, so set θ/2 equal to the sample mean ${fraction(mean(data))}: θ = ${fraction(answer)}.`,
  )
}

function sampleVariance(random: RandomInt): TestQuestion {
  const data = dataSet(random(3, 5), -3, 6, random)
  const average = mean(data)
  const squares = sum(data.map((value) => multiply(subtract(rational(value), average), subtract(rational(value), average))))
  const answer = divide(squares, rational(data.length - 1))
  return numberQuestion(
    'Estimation',
    `What is the unbiased sample variance (dividing by n − 1) of ${listText(data)}?`,
    answer,
    `The mean is ${fraction(average)}; squared deviations add to ${fraction(squares)}; divide by ${data.length - 1}: ${fraction(answer)}.`,
  )
}

function mleVarianceBias(random: RandomInt): TestQuestion {
  const variance = random(2, 30)
  const n = random(2, 20)
  const answer = rational(variance * (n - 1), n)
  return numberQuestion(
    'Estimation',
    `The true variance is ${variance}. On average, what does the estimate (1/n)Σ(xᵢ − x̄)^{2} give with n = ${n} samples?`,
    answer,
    `Dividing by n instead of n − 1 is biased low: its mean is σ^{2}(n − 1)/n = ${variance} · ${n - 1}/${n} = ${fraction(answer)}.`,
  )
}

function meanSquaredError(random: RandomInt): TestQuestion {
  const bias = random(-5, 5)
  const variance = random(1, 20)
  const answer = bias * bias + variance
  return numberQuestion(
    'Estimation',
    `An estimator has bias ${num(bias)} and variance ${variance}. What is its mean squared error?`,
    answer,
    `MSE = bias^{2} + variance = ${bias * bias} + ${variance} = ${answer}.`,
  )
}

export const ESTIMATION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Why does the unbiased sample variance divide by n − 1?',
    correct: 'Deviations from the sample mean are smaller than from the true mean',
    wrong: ['To make it larger for safety', 'Because one data point is always an outlier', 'It’s a historical convention with no effect'],
    explanation: 'The sample mean is fitted to the data, using up one degree of freedom (Bessel’s correction).',
  },
  {
    prompt: 'An estimator is consistent if',
    correct: 'It converges to the true value as the sample grows',
    wrong: ['Its mean equals the true value at every n', 'It has the smallest variance', 'It gives the same answer every time'],
    explanation: 'That’s unbiasedness. A consistent estimator can be biased at small n, like (1/n)Σ(x − x̄)^{2}.',
  },
  {
    prompt: 'A more flexible model usually has',
    correct: 'Lower bias but higher variance',
    wrong: ['Lower bias and lower variance', 'Higher bias and higher variance', 'No effect on either'],
    explanation: 'The bias–variance tradeoff: flexibility fits the signal better and the noise too.',
  },
  {
    prompt: 'For large samples, the maximum likelihood estimator is typically',
    correct: 'Consistent and approximately normal',
    wrong: ['Always unbiased at every n', 'Uniformly distributed', 'Worse than any other estimator'],
    explanation: 'Under regularity conditions the MLE converges to the truth with variance near the Cramér–Rao bound.',
  },
  {
    prompt: 'Mean squared error equals',
    correct: 'Bias^{2} + variance',
    wrong: ['Bias + variance', 'Variance − bias^{2}', 'Bias × variance'],
    explanation: 'E[(θ̂ − θ)^{2}] splits into the squared systematic error and the spread.',
  },
]

export const ESTIMATION_LESSON: Lesson = {
  keyIdea: [
    'An estimator is a recipe that turns data into a guess for an unknown parameter. Two recipes cover most ' +
      'questions. The method of moments sets the sample mean equal to the model’s mean and solves. Maximum ' +
      'likelihood picks the parameter under which the data you saw were most probable.',
    'For maximum likelihood, multiply the probabilities of the data points, take logs so the product becomes a sum, ' +
      'differentiate, and set the derivative to zero. The answer is usually the intuitive one: the share of heads ' +
      'for a coin, the sample mean for a Poisson.',
    String.raw`Judge an estimator by its bias (how far off it is on average) and its variance (how much it jumps ` +
      String.raw`around). Mean squared error adds them as \(\text{bias}^2 + \text{variance}\). The sample variance ` +
      String.raw`divides by \(n - 1\) because deviations from \(\bar x\) run smaller than deviations from the true ` +
      'mean.',
  ],
  formulas: [
    String.raw`\hat\theta_{\text{MLE}} = \arg\max_\theta \sum_{i=1}^{n} \ln f(x_i \mid \theta)`,
    String.raw`s^2 = \frac{1}{n-1}\sum_{i=1}^{n} (x_i - \bar x)^2`,
    String.raw`\text{MSE} = \text{bias}^2 + \text{variance}`,
  ],
  example: {
    problem:
      'You post a quote again and again until it fills. The numbers of tries before each of four fills were 3, 1, ' +
      String.raw`4, and 2. Model each try as filling with the same chance \(p\). What is the maximum likelihood ` +
      String.raw`estimate of \(p\)?`,
    steps: [
      String.raw`A fill on try \(x\) means \(x - 1\) misses and then a hit: probability \((1 - p)^{x - 1}p\).`,
      String.raw`Multiply over the four fills. There are 4 hits and \(2 + 0 + 3 + 1 = 6\) misses, so ` +
        String.raw`\(L(p) = p^4 (1 - p)^6\).`,
      String.raw`Take logs: \(\ell(p) = 4 \ln p + 6 \ln(1 - p)\).`,
      String.raw`Set the derivative to zero: \(\dfrac{4}{p} - \dfrac{6}{1 - p} = 0\), so \(4(1 - p) = 6p\) and ` +
        String.raw`\(p = \dfrac{4}{10}\).`,
      String.raw`Check with the method of moments: the mean number of tries is \(\dfrac{1}{p}\), and the sample mean ` +
        String.raw`is \(\dfrac{10}{4}\), giving the same \(p = \dfrac{2}{5}\). Both say 4 fills in 10 tries.`,
    ],
    answer: String.raw`\(\hat p = \dfrac{2}{5}\)`,
  },
  trap:
    String.raw`Setting the derivative to zero when the likelihood has no peak inside. For a uniform on \([0, \theta]\) ` +
    String.raw`the likelihood \(\theta^{-n}\) only falls as \(\theta\) grows, and it is 0 below the largest draw. So ` +
    'the maximum sits at the edge: the MLE is the largest draw, found by thinking, not by calculus.',
}

// Hypothesis tests & intervals

function confidenceUpper(random: RandomInt): TestQuestion {
  const n = pick(SQUARE_SIZES, random)
  const sigma = Math.sqrt(n) * random(1, 6)
  const center = random(10, 100)
  const margin = (2 * sigma) / Math.sqrt(n)
  const answer = center + margin
  return numberQuestion(
    'Hypothesis tests & intervals',
    `A sample of ${n} has mean ${center}; the population SD is ${sigma}. Using 2 for the 95% z-value, what is the upper end of the 95% confidence interval?`,
    answer,
    `x̄ + 2σ/√n = ${center} + 2 · ${sigma}/${Math.sqrt(n)} = ${center} + ${margin} = ${answer}.`,
  )
}

function falseDiscoveries(random: RandomInt): TestQuestion {
  const strategies = random(2, 40) * 10
  const alpha = pick([rational(1, 20), rational(1, 100), rational(1, 10)], random)
  if (random(0, 1) === 0) {
    const answer = multiply(rational(strategies), alpha)
    return numberQuestion(
      'Hypothesis tests & intervals',
      `You backtest ${strategies} strategies that truly have no edge, testing each at significance ${fraction(alpha)}. ` +
        'How many do you expect to look significant?',
      answer,
      `Each passes by luck with probability ${fraction(alpha)}: ${strategies} · ${fraction(alpha)} = ${fraction(answer)}.`,
    )
  }
  const answer = divide(alpha, rational(strategies))
  return numberQuestion(
    'Hypothesis tests & intervals',
    `You test ${strategies} strategies and want at most a ${fraction(alpha)} chance of any false positive. What per-test threshold does Bonferroni give?`,
    answer,
    `Bonferroni divides the overall level by the number of tests: ${fraction(alpha)}/${strategies} = ${fraction(answer)}.`,
  )
}

function coinTest(random: RandomInt): TestQuestion {
  // Even standard deviations, so 1.5 and 2.5 of them are whole numbers of heads.
  const n = pick([64, 144, 400], random)
  const sd = Math.sqrt(n) / 2
  const z = pick([1, 1.5, 2.5, 3, -1, -2.5, -3], random)
  const heads = n / 2 + z * sd
  const reject = Math.abs(z) > 1.96
  return {
    kind: 'choice',
    topic: 'Hypothesis tests & intervals',
    prompt: `A coin lands heads ${heads} times in ${n} flips. Do you reject “the coin is fair” at the 5% level (two-sided, |z| > 1.96)?`,
    choices: ['Yes, reject', 'No, don’t reject'],
    correctIndex: reject ? 0 : 1,
    explanation: `z = (${heads} − ${n / 2})/${sd} = ${num(z)}, ${reject ? 'beyond' : 'within'} ±1.96, so ${reject ? 'reject' : 'don’t reject'} fairness.`,
  }
}

function sampleSize(random: RandomInt): TestQuestion {
  const margin = random(1, 5)
  const sigma = margin * random(2, 15)
  const answer = ((2 * sigma) / margin) ** 2
  return numberQuestion(
    'Hypothesis tests & intervals',
    `Data have SD ${sigma}. Using 2 for the 95% z-value, how many samples make the 95% margin of error ${margin}?`,
    answer,
    `Solve 2σ/√n = ${margin}: √n = 2 · ${sigma}/${margin} = ${(2 * sigma) / margin}, so n = ${answer}.`,
  )
}

function sharpeTStat(random: RandomInt): TestQuestion {
  const years = pick([4, 9, 16, 25, 36], random)
  const sharpe = pick([rational(1, 2), ONE, rational(3, 2), rational(2)], random)
  const answer = multiply(sharpe, rational(Math.sqrt(years)))
  return numberQuestion(
    'Hypothesis tests & intervals',
    `A strategy has an annual Sharpe ratio of ${fraction(sharpe)} over ${years} years. Roughly what is the t-statistic that its mean return is positive?`,
    answer,
    `The t-stat of the mean is about Sharpe × √years = ${fraction(sharpe)} · ${Math.sqrt(years)} = ${fraction(answer)}.`,
  )
}

export const TESTING_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A p-value of 0.03 means',
    correct: 'If the null were true, data this extreme would appear 3% of the time',
    wrong: ['The null is true with probability 3%', 'The result is 97% likely to be real', 'The effect size is 3%'],
    explanation: 'It’s a probability about the data assuming the null, not about the null itself.',
  },
  {
    prompt: 'A type I error is',
    correct: 'Rejecting a true null hypothesis',
    wrong: ['Failing to reject a false null', 'A rounding error in the test statistic', 'Using the wrong test'],
    explanation: 'A false positive. A type II error is a false negative; power is 1 − P(type II).',
  },
  {
    prompt: 'Raising the confidence level from 95% to 99% makes the interval',
    correct: 'Wider',
    wrong: ['Narrower', 'The same width but shifted', 'Centered on 0'],
    explanation: 'More confidence of catching the true value needs a bigger net: z goes from 1.96 to 2.58.',
  },
  {
    prompt: 'Failing to reject the null hypothesis means',
    correct: 'The data aren’t strong enough evidence against it',
    wrong: ['The null is proven true', 'The alternative is false', 'The test was done wrong'],
    explanation: 'Absence of evidence isn’t evidence of absence, especially with small samples and low power.',
  },
  {
    prompt: 'Trying many strategy variants and reporting the best backtest mainly risks',
    correct: 'Overfitting: the winner’s edge is likely luck',
    wrong: ['Underfitting', 'Too few trades', 'Lower transaction costs'],
    explanation: 'Selection over many trials inflates the best result; it needs correction or fresh out-of-sample data.',
  },
]

export const TESTING_LESSON: Lesson = {
  keyIdea: [
    'A hypothesis test asks: if nothing were going on (the null hypothesis), how surprising would these data be? ' +
      'Measure the distance from the null in standard errors; that is the z- or t-statistic. The p-value is the ' +
      'chance of a result at least that extreme if the null were true. Reject the null when it falls below a level ' +
      String.raw`\(\alpha\), usually 5%, which for a two-sided test means \(|z| > 1.96\).`,
    'A confidence interval is the estimate plus or minus about 2 standard errors. It holds exactly the null values ' +
      'the test would not reject. “95%” describes the recipe: it catches the true value in 95% of samples.',
    String.raw`Rejecting a true null is a type I error, a false positive, and happens with probability \(\alpha\). ` +
      'Missing a real effect is a type II error. Test many strategies that have no edge and about ' +
      String.raw`\(\alpha\) of them will look significant anyway, so Bonferroni tests each of \(m\) at \(\alpha / m\).`,
  ],
  formulas: [
    String.raw`z = \frac{\bar x - \mu_0}{\sigma / \sqrt{n}}`,
    String.raw`\bar x \pm 1.96\,\frac{\sigma}{\sqrt{n}}`,
    String.raw`\text{Reject } H_0 \text{ at 5\% if } |z| > 1.96`,
    String.raw`\alpha_{\text{per test}} = \frac{\alpha}{m}`,
  ],
  example: {
    problem:
      'A strategy’s daily returns over 100 days averaged 0.3% with a standard deviation of 2%. Is the mean return ' +
      'significantly above 0 at the 5% level? Give a 95% confidence interval, and say how many days of data at these ' +
      'numbers would make it significant.',
    steps: [
      String.raw`The null is a true mean of 0. The standard error is \(\dfrac{2\%}{\sqrt{100}} = 0.2\%\).`,
      String.raw`The statistic is \(t = \dfrac{0.3 - 0}{0.2} = 1.5\). That is inside \(\pm 1.96\), so it isn’t ` +
        String.raw`significant; the two-sided p-value is about 0.13.`,
      String.raw`The interval is \(0.3\% \pm 2 \cdot 0.2\% = [-0.1\%, 0.7\%]\). It contains 0, the same conclusion ` +
        'as the test.',
      String.raw`The statistic grows like \(\sqrt{n}\): \(t = \dfrac{0.3\sqrt{n}}{2}\). Setting it to 2 gives ` +
        String.raw`\(\sqrt{n} \approx 13.3\), so \(n \approx 178\) days.`,
    ],
    answer: 'Not significant (t = 1.5); the interval is −0.1% to 0.7%; about 178 days would be needed',
  },
  trap:
    'Reading a p-value as the chance the null is true. A p-value of 0.03 says data this extreme would appear 3% of ' +
    'the time if the null held; how likely the null is depends on how plausible it was to begin with. And “not ' +
    'significant” isn’t “no edge”: the strategy above may well have one, and 100 days just can’t show it.',
}

// Linear regression

function slopeFromMoments(random: RandomInt): TestQuestion {
  const varianceX = random(1, 12)
  const covariance = nonzero(-20, 20, random)
  const answer = rational(covariance, varianceX)
  return numberQuestion(
    'Linear regression',
    `Cov(X, Y) = ${num(covariance)} and Var(X) = ${varianceX}. What is the least-squares slope of Y on X?`,
    answer,
    `β = Cov(X, Y)/Var(X) = ${num(covariance)}/${varianceX} = ${fraction(answer)}.`,
  )
}

function marketBeta(random: RandomInt): TestQuestion {
  const sigmaStock = random(10, 60)
  const sigmaMarket = pick([10, 15, 20, 25], random)
  const rho = pick([rational(1, 2), rational(3, 5), rational(4, 5), rational(1, 4), rational(-1, 2)], random)
  const answer = multiply(rho, rational(sigmaStock, sigmaMarket))
  return numberQuestion(
    'Linear regression',
    `A stock has volatility ${sigmaStock}%, the market ${sigmaMarket}%, and their correlation is ${fraction(rho)}. What is the stock’s beta?`,
    answer,
    `β = ρ · σ_{stock}/σ_{market} = ${fraction(rho)} · ${sigmaStock}/${sigmaMarket} = ${fraction(answer)}.`,
  )
}

function rSquared(random: RandomInt): TestQuestion {
  const rho = pick([rational(1, 2), rational(-1, 2), rational(3, 5), rational(-4, 5), rational(1, 3), rational(9, 10)], random)
  const answer = multiply(rho, rho)
  return numberQuestion(
    'Linear regression',
    `X and Y have correlation ${fraction(rho)}. What is R^{2} of the simple regression of Y on X?`,
    answer,
    `With one predictor, R^{2} is the squared correlation: (${fraction(rho)})^{2} = ${fraction(answer)}.`,
  )
}

function fitThreePoints(random: RandomInt): TestQuestion {
  const start = random(-2, 3)
  const xs = [start, start + 1, start + 2]
  const ys = xs.map(() => random(-5, 9))
  const answer = rational(ys[2] - ys[0], 2)
  const points = xs.map((x, index) => `(${num(x)}, ${num(ys[index])})`).join(', ')
  return numberQuestion(
    'Linear regression',
    `What is the least-squares slope through the points ${points}?`,
    answer,
    `With x̄ = ${num(xs[1])}, the deviations are −1, 0, 1, so β = Σ(x − x̄)(y − ȳ)/Σ(x − x̄)^{2} = ` +
      `(${num(ys[2])} ${ys[0] < 0 ? '+' : MINUS} ${Math.abs(ys[0])})/2 = ${fraction(answer)}.`,
  )
}

function interceptFromMeans(random: RandomInt): TestQuestion {
  const meanX = random(1, 10)
  const meanY = random(-10, 20)
  const slope = pick([rational(1, 2), rational(2), rational(-1), rational(3, 2), rational(-1, 2), rational(3)], random)
  const answer = subtract(rational(meanY), multiply(slope, rational(meanX)))
  return numberQuestion(
    'Linear regression',
    `A regression of Y on X has slope ${fraction(slope)}. The means are x̄ = ${meanX} and ȳ = ${num(meanY)}. What is the intercept?`,
    answer,
    `The least-squares line passes through (x̄, ȳ): a = ȳ − βx̄ = ${num(meanY)} − (${fraction(slope)}) · ${meanX} = ${fraction(answer)}.`,
  )
}

function predict(random: RandomInt): TestQuestion {
  const intercept = random(-5, 10)
  const slope = pick([rational(1, 2), rational(2), rational(-1), rational(3, 4), rational(-3, 2)], random)
  const x = random(1, 12)
  const answer = add(rational(intercept), multiply(slope, rational(x)))
  return numberQuestion(
    'Linear regression',
    `A fitted model is ŷ = ${num(intercept)} + (${fraction(slope)})x. What does it predict at x = ${x}?`,
    answer,
    `${num(intercept)} + (${fraction(slope)}) · ${x} = ${fraction(answer)}.`,
  )
}

export const REGRESSION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Adding another predictor to a least-squares regression makes the in-sample R^{2}',
    correct: 'Go up or stay the same, even if the predictor is noise',
    wrong: ['Always go down', 'Go up only if the predictor is useful', 'Stay exactly the same'],
    explanation: 'More freedom can only fit the sample better, which is why adjusted R^{2} and out-of-sample tests exist.',
  },
  {
    prompt: 'Two predictors are highly correlated with each other. The main problem is',
    correct: 'Their coefficients become unstable with large standard errors',
    wrong: ['R^{2} drops to zero', 'Predictions become biased', 'Least squares has no solution at all'],
    explanation: 'Multicollinearity: the model can’t tell their effects apart, though the combined fit can still be fine.',
  },
  {
    prompt: 'A backtest uses each quarter’s earnings on the quarter’s first day, before they were announced. This is',
    correct: 'Look-ahead bias',
    wrong: ['Survivorship bias', 'Multicollinearity', 'Heteroskedasticity'],
    explanation: 'It uses information that wasn’t available at decision time, so live results will fall short.',
  },
  {
    prompt: 'With an intercept in the model, least-squares residuals',
    correct: 'Add up to zero',
    wrong: ['Are all positive', 'Are normally distributed by construction', 'Grow with x'],
    explanation: 'The normal equation for the intercept forces Σ residuals = 0, so the line passes through (x̄, ȳ).',
  },
  {
    prompt: 'A strong regression of ice-cream sales on drownings shows',
    correct: 'Correlation, possibly from a common cause like summer heat',
    wrong: ['Ice cream causes drowning', 'Drowning causes ice-cream sales', 'A data error'],
    explanation: 'Regression measures association; causation needs design or more assumptions.',
  },
]

export const REGRESSION_LESSON: Lesson = {
  keyIdea: [
    String.raw`Least squares fits the line \(\hat y = a + \beta x\) that makes the sum of squared vertical errors as ` +
      'small as possible. Its slope is the covariance of x and y over the variance of x, and the line always passes ' +
      String.raw`through the point of means \((\bar x, \bar y)\), which gives the intercept.`,
    String.raw`\(R^2\) is the share of y’s variance the line explains. With one predictor it is the squared ` +
      'correlation. Regressing a stock’s returns on the market’s gives its beta (the slope) and its alpha (the ' +
      'intercept).',
    String.raw`Read a regression with care. Adding predictors never lowers the in-sample \(R^2\), even if they are ` +
      'noise. Correlated predictors make each coefficient unstable. And a strong fit shows association, not cause.',
  ],
  formulas: [
    String.raw`\hat\beta = \frac{\sum (x_i - \bar x)(y_i - \bar y)}{\sum (x_i - \bar x)^2}`,
    String.raw`\hat\beta = \frac{\text{Cov}(X, Y)}{\text{Var}(X)} = \rho\,\frac{\sigma_Y}{\sigma_X}`,
    String.raw`a = \bar y - \hat\beta\,\bar x`,
    String.raw`R^2 = \rho^2 \ \text{ (one predictor)}`,
  ],
  example: {
    problem:
      'On five days the market returned −2%, −1%, 0%, 1%, and 2%, and a stock returned −1%, 1%, 2%, 1%, and 2%. ' +
      String.raw`Regress the stock on the market: what are its beta, its intercept, and \(R^2\)?`,
    steps: [
      String.raw`The means are \(\bar x = 0\) for the market and \(\bar y = 1\) for the stock.`,
      String.raw`The market’s deviations are −2, −1, 0, 1, 2 and the stock’s are −2, 0, 1, 0, 1. The cross products ` +
        String.raw`add to \(4 + 0 + 0 + 0 + 2 = 6\), and the market’s squared deviations to \(4 + 1 + 0 + 1 + 4 = 10\).`,
      String.raw`The slope is \(\beta = \dfrac{6}{10} = 0.6\). The intercept is \(a = \bar y - \beta \bar x = 1 - 0 = ` +
        String.raw`1\), so the line is \(\hat y = 1 + 0.6x\).`,
      String.raw`The stock’s squared deviations add to \(4 + 0 + 1 + 0 + 1 = 6\), so ` +
        String.raw`\(R^2 = \dfrac{6^2}{10 \cdot 6} = 0.6\). The market explains 60% of the stock’s daily variance.`,
    ],
    answer: String.raw`\(\beta = 0.6\), intercept 1%, and \(R^2 = 0.6\)`,
  },
  trap:
    String.raw`Flipping a regression by taking \(\dfrac{1}{\beta}\). Regressing the market on the stock gives slope ` +
    String.raw`\(\dfrac{6}{6} = 1\) in the example, not \(\dfrac{1}{0.6} \approx 1.67\). The two slopes multiply to ` +
    String.raw`\(R^2\), not 1, because each line minimizes errors in a different direction.`,
}

/** The four Probability level 3 skills' question pools. */
export const LIMIT_THEOREMS_POOL: QuestionPool = {
  generated: [standardError, diceSumVariance, moreSamples, coinZScore, proportionError, meanVariance],
  written: LIMIT_THEOREM_CONCEPTS,
}

export const ESTIMATION_POOL: QuestionPool = {
  generated: [coinMle, exponentialMle, poissonMle, uniformEstimates, sampleVariance, mleVarianceBias, meanSquaredError],
  written: ESTIMATION_CONCEPTS,
}

export const TESTING_POOL: QuestionPool = {
  generated: [confidenceUpper, falseDiscoveries, coinTest, sampleSize, sharpeTStat],
  written: TESTING_CONCEPTS,
}

export const REGRESSION_POOL: QuestionPool = {
  generated: [slopeFromMoments, marketBeta, rSquared, fitThreePoints, interceptFromMeans, predict],
  written: REGRESSION_CONCEPTS,
}
