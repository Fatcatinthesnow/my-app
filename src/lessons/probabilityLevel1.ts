import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { choose, divide, factorial, fraction, num, numberQuestion, ONE, permutations, pick, sumText } from './questionHelpers'
import type { Lesson } from './lesson'
import type { QuestionPool, TestQuestion, WrittenChoice } from './tests'

/** Probability level 1: counting, basic probability, conditioning and Bayes, and expected value. */

// Combinatorics

const RACE_PLACES = ['gold, silver, and bronze', 'first and second place', 'first, second, third, and fourth place']

function orderedPicks(random: RandomInt): TestQuestion {
  const places = random(0, 2)
  const k = [3, 2, 4][places]
  const n = random(k + 2, k === 4 ? 8 : 10)
  const answer = permutations(n, k)
  const factors = Array.from({ length: k }, (_, index) => n - index).join(' × ')
  return numberQuestion(
    'Combinatorics',
    `${n} runners finish a race with no ties. In how many ways can ${RACE_PLACES[places]} be awarded?`,
    answer,
    `Order matters, so count the choices for each place in turn: ${factors} = ${answer}.`,
  )
}

function committee(random: RandomInt): TestQuestion {
  const n = random(6, 12)
  const k = random(2, 4)
  const answer = choose(n, k)
  return numberQuestion(
    'Combinatorics',
    `How many ways are there to choose a team of ${k} from ${n} people?`,
    answer,
    `Order doesn’t matter, so it’s ${n} choose ${k} = ${permutations(n, k)}/${k}! = ${permutations(n, k)}/${factorial(k)} = ${answer}.`,
  )
}

/** Words whose letters repeat, with how often each repeated letter appears. */
const ANAGRAM_WORDS: [string, number[]][] = [
  ['LEVEL', [2, 2]],
  ['BANANA', [3, 2]],
  ['PEPPER', [3, 2]],
  ['COFFEE', [2, 2]],
  ['LETTER', [2, 2]],
  ['STATS', [2, 2]],
  ['SUCCESS', [3, 2]],
  ['GAMMA', [2, 2]],
  ['TATTOO', [3, 2]],
]

function anagrams(random: RandomInt): TestQuestion {
  const [word, repeats] = pick(ANAGRAM_WORDS, random)
  const divisor = repeats.reduce((product, count) => product * factorial(count), 1)
  const answer = factorial(word.length) / divisor
  const below = repeats.map((count) => `${count}!`).join(' · ')
  return numberQuestion(
    'Combinatorics',
    `How many different arrangements are there of the letters in ${word}?`,
    answer,
    `${word.length}! orders, divided by the orders of each repeated letter (${below}): ` +
      `${factorial(word.length)}/${divisor} = ${answer}.`,
  )
}

function starsAndBars(random: RandomInt): TestQuestion {
  const coins = random(4, 10)
  const kids = random(2, 4)
  const atLeastOne = random(0, 1) === 1
  if (atLeastOne) {
    const answer = choose(coins - 1, kids - 1)
    return numberQuestion(
      'Combinatorics',
      `In how many ways can ${coins} identical coins be shared among ${kids} children if each gets at least one?`,
      answer,
      `Line up the coins and place ${kids - 1} dividers in the ${coins - 1} gaps between them: ` +
        `${coins - 1} choose ${kids - 1} = ${answer}.`,
    )
  }
  const answer = choose(coins + kids - 1, kids - 1)
  return numberQuestion(
    'Combinatorics',
    `In how many ways can ${coins} identical coins be shared among ${kids} children if some may get none?`,
    answer,
    `Stars and bars: arrange ${coins} coins and ${kids - 1} dividers in a row, choosing the dividers’ spots: ` +
      `${coins + kids - 1} choose ${kids - 1} = ${answer}.`,
  )
}

function atLeastOneRepeat(random: RandomInt): TestQuestion {
  const symbols = random(5, 9)
  const length = random(3, 4)
  const total = symbols ** length
  const distinct = permutations(symbols, length)
  const answer = total - distinct
  return numberQuestion(
    'Combinatorics',
    `A code is ${length} symbols long, each one of ${symbols} symbols (repeats allowed). How many codes repeat at least one symbol?`,
    answer,
    `Count the complement: ${total} codes in all (${symbols}^{${length}}), and ${distinct} with no repeats ` +
      `(${Array.from({ length }, (_, index) => symbols - index).join(' × ')}). So ${total} − ${distinct} = ${answer}.`,
  )
}

function gridPaths(random: RandomInt): TestQuestion {
  const right = random(2, 6)
  const up = random(2, 6)
  const answer = choose(right + up, right)
  return numberQuestion(
    'Combinatorics',
    `On a grid, how many shortest paths go from (0, 0) to (${right}, ${up}), moving one step right or up at a time?`,
    answer,
    `Every path is ${right + up} steps, ${right} of them right; choose which: ${right + up} choose ${right} = ${answer}.`,
  )
}

function roundTable(random: RandomInt): TestQuestion {
  const people = random(4, 7)
  const answer = factorial(people - 1)
  return numberQuestion(
    'Combinatorics',
    `In how many ways can ${people} people sit around a round table, if only who sits next to whom matters (rotations are the same)?`,
    answer,
    `Fix one person’s seat to remove rotations, then arrange the other ${people - 1}: ${people - 1}! = ${answer}.`,
  )
}

export const COMBINATORICS_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'How many subsets does a set of 10 elements have (including the empty set)?',
    correct: '1024',
    wrong: ['100', '10!', '512'],
    explanation: 'Each element is either in or out: 2^{10} = 1024.',
  },
  {
    prompt: 'Which is always true?',
    correct: 'n choose k = n choose (n − k)',
    wrong: ['n choose k = n!/k!', 'n choose k = k choose n', 'n choose k is largest when k = 1'],
    explanation: 'Choosing the k you take is the same as choosing the n − k you leave behind.',
  },
  {
    prompt: 'At a party of 10, everyone shakes hands with everyone else once. How many handshakes?',
    correct: '45',
    wrong: ['90', '100', '10'],
    explanation: 'Each handshake is a pair of people: 10 choose 2 = 45. (90 counts every handshake twice.)',
  },
  {
    prompt: 'You pick 13 cards from a deck. Which is guaranteed?',
    correct: 'At least 4 share a suit',
    wrong: ['At least 5 share a suit', 'Every suit appears', 'Two cards have the same rank'],
    explanation: 'Pigeonhole: 13 cards in 4 suits means some suit has at least ⌈13/4⌉ = 4.',
  },
  {
    prompt: 'How many 5-card poker hands are there?',
    correct: '52 choose 5 = 2,598,960',
    wrong: ['52 × 51 × 50 × 49 × 48', '5^{52}', '52!/5'],
    explanation: 'A hand is unordered: 52·51·50·49·48 counts each hand 5! = 120 times, so divide by 120.',
  },
  {
    prompt: 'How many ways can 3 identical balls go into 3 different boxes?',
    correct: '10',
    wrong: ['27', '6', '3'],
    explanation: 'Stars and bars: 5 choose 2 = 10. (27 = 3^{3} would be for different balls.)',
  },
]

export const COMBINATORICS_LESSON: Lesson = {
  keyIdea: [
    'Every counting problem starts with two questions: does order matter, and can things repeat? Picking in order ' +
      String.raw`without repeats multiplies the choices left at each step. Picking a group, where order doesn’t matter, ` +
      String.raw`divides that by the \(k!\) orders each group could come in: that’s \(\binom{n}{k}\), read “n choose k”.`,
    'Multiply when choices happen one after another (first this, then that). Add when you split into separate cases ' +
      'that can’t both happen.',
    'When “at least one” or “no repeats” gets messy, count the complement: everything, minus what you don’t want. ' +
      'For identical items shared among boxes, use stars and bars: line the items up and choose where the dividers go.',
  ],
  formulas: [
    String.raw`\text{In order: } \frac{n!}{(n-k)!}`,
    String.raw`\text{As a group: } \binom{n}{k} = \frac{n!}{k!\,(n-k)!}`,
    String.raw`\text{Word with repeats: } \frac{n!}{a!\,b!\cdots}`,
    String.raw`n \text{ items into } k \text{ boxes: } \binom{n+k-1}{k-1}`,
  ],
  example: {
    problem:
      'A club of 10 people chooses a president, a treasurer, and a 3-person events committee from the rest. ' +
      'Nobody holds two roles. In how many ways can it be done?',
    steps: [
      'Split it into stages that happen one after another, count each, and multiply.',
      String.raw`President and treasurer are different jobs, so order matters: \(10 \times 9 = 90\) ways.`,
      String.raw`The committee is a group from the 8 people left, so order doesn’t matter: ` +
        String.raw`\(\binom{8}{3} = \dfrac{8 \times 7 \times 6}{3!} = \dfrac{336}{6} = 56\).`,
      String.raw`Multiply the stages: \(90 \times 56 = 5040\).`,
      String.raw`Sanity check: filling all five seats in order gives \(10 \times 9 \times 8 \times 7 \times 6 = 30240\), ` +
        String.raw`but the committee’s \(3! = 6\) internal orders are the same committee, and \(\dfrac{30240}{6} = 5040\).`,
    ],
    answer: '5,040 ways',
  },
  trap:
    'Counting in order when order doesn’t matter. Choosing 2 toppings from 8 isn’t ' +
    String.raw`\(8 \times 7 = 56\): that counts pepperoni-then-mushroom and mushroom-then-pepperoni as different pizzas. ` +
    String.raw`Divide by the \(2!\) orders to get \(\binom{8}{2} = 28\). Ask yourself: if I swapped two of the chosen ` +
    'things, would it be a different outcome? If not, divide.',
}

// Probability & independence

function diceSum(random: RandomInt): TestQuestion {
  const sum = random(2, 12)
  const ways = 6 - Math.abs(sum - 7)
  const answer = rational(ways, 36)
  return numberQuestion(
    'Probability & independence',
    `Two fair dice are rolled. What is the probability their sum is ${sum}?`,
    answer,
    `${ways} of the 36 equally likely pairs add to ${sum}, so ${ways}/36 = ${fraction(answer)}.`,
  )
}

function atLeastOneSuccess(random: RandomInt): TestQuestion {
  const dice = random(0, 1) === 1
  if (dice) {
    const rolls = random(2, 3)
    const none = rational(5 ** rolls, 6 ** rolls)
    const answer = subtract(ONE, none)
    return numberQuestion(
      'Probability & independence',
      `A fair die is rolled ${rolls} times. What is the probability of at least one six?`,
      answer,
      `Use the complement: P(no six) = (5/6)^{${rolls}} = ${fraction(none)}, so the answer is 1 − ${fraction(none)} = ${fraction(answer)}.`,
    )
  }
  const flips = random(2, 8)
  const answer = rational(2 ** flips - 1, 2 ** flips)
  return numberQuestion(
    'Probability & independence',
    `A fair coin is flipped ${flips} times. What is the probability of at least one head?`,
    answer,
    `The only way to fail is all tails, with probability 1/${2 ** flips}, so the answer is 1 − 1/${2 ** flips} = ${fraction(answer)}.`,
  )
}

const DIVISOR_PAIRS: [number, number][] = [
  [2, 3],
  [2, 5],
  [3, 5],
  [3, 4],
  [4, 6],
  [5, 7],
]

function gcd(a: number, b: number): number {
  return b === 0 ? a : gcd(b, a % b)
}

function divisibleByEither(random: RandomInt): TestQuestion {
  const [a, b] = pick(DIVISOR_PAIRS, random)
  const top = random(5, 20) * 10
  const both = (a * b) / gcd(a, b)
  const count = Math.floor(top / a) + Math.floor(top / b) - Math.floor(top / both)
  const answer = rational(count, top)
  return numberQuestion(
    'Probability & independence',
    `A whole number is picked at random from 1 to ${top}. What is the probability it is divisible by ${a} or ${b}?`,
    answer,
    `Inclusion–exclusion: ${Math.floor(top / a)} multiples of ${a}, plus ${Math.floor(top / b)} of ${b}, minus ` +
      `${Math.floor(top / both)} of both (multiples of ${both}) = ${count}. So ${count}/${top} = ${fraction(answer)}.`,
  )
}

const SIMPLE_PROBABILITIES = [
  rational(1, 2),
  rational(1, 3),
  rational(2, 3),
  rational(1, 4),
  rational(3, 4),
  rational(1, 5),
  rational(2, 5),
]

function independentUnion(random: RandomInt): TestQuestion {
  const p = pick(SIMPLE_PROBABILITIES, random)
  const q = pick(SIMPLE_PROBABILITIES, random)
  const answer = subtract(ONE, multiply(subtract(ONE, p), subtract(ONE, q)))
  return numberQuestion(
    'Probability & independence',
    `A and B are independent, with P(A) = ${fraction(p)} and P(B) = ${fraction(q)}. What is P(A or B)?`,
    answer,
    `P(neither) = (1 − ${fraction(p)})(1 − ${fraction(q)}) = ${fraction(multiply(subtract(ONE, p), subtract(ONE, q)))}, ` +
      `so P(A or B) = ${fraction(answer)}. (Same as P(A) + P(B) − P(A)P(B).)`,
  )
}

/** Two cards drawn without replacement: the event and how many of the 52 cards start it off. */
const TWO_CARD_EVENTS: { name: string; first: number; second: number }[] = [
  { name: 'both hearts', first: 13, second: 12 },
  { name: 'both aces', first: 4, second: 3 },
  { name: 'both red', first: 26, second: 25 },
  { name: 'both face cards (J, Q, K)', first: 12, second: 11 },
  { name: 'both spades', first: 13, second: 12 },
]

function twoCards(random: RandomInt): TestQuestion {
  const sameSuit = random(0, 5) === 0
  if (sameSuit) {
    const answer = rational(12, 51)
    return numberQuestion(
      'Probability & independence',
      'Two cards are drawn from a shuffled 52-card deck without replacement. What is the probability they are the same suit?',
      answer,
      `Whatever the first card is, 12 of the remaining 51 cards share its suit: 12/51 = ${fraction(answer)}.`,
    )
  }
  const { name, first, second } = pick(TWO_CARD_EVENTS, random)
  const answer = rational(first * second, 52 * 51)
  return numberQuestion(
    'Probability & independence',
    `Two cards are drawn from a shuffled 52-card deck without replacement. What is the probability they are ${name}?`,
    answer,
    `${first}/52 for the first, then ${second}/51 for the second: (${first} · ${second})/(52 · 51) = ${fraction(answer)}.`,
  )
}

function exactHeads(random: RandomInt): TestQuestion {
  const flips = random(3, 8)
  const heads = random(1, flips - 1)
  const ways = choose(flips, heads)
  const answer = rational(ways, 2 ** flips)
  return numberQuestion(
    'Probability & independence',
    `A fair coin is flipped ${flips} times. What is the probability of exactly ${heads} ${heads === 1 ? 'head' : 'heads'}?`,
    answer,
    `${flips} choose ${heads} = ${ways} of the 2^{${flips}} = ${2 ** flips} equally likely sequences, so ${ways}/${2 ** flips} = ${fraction(answer)}.`,
  )
}

export const PROBABILITY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A and B are mutually exclusive, and each has positive probability. Then A and B are',
    correct: 'Dependent',
    wrong: ['Independent', 'Independent only if P(A) = P(B)', 'Either; it depends on the events'],
    explanation: 'If A happens, B can’t: P(B | A) = 0 ≠ P(B). Disjoint events with positive chance are never independent.',
  },
  {
    prompt: 'A fair coin lands heads 5 times in a row. The chance the next flip is heads is',
    correct: '1/2',
    wrong: ['Less than 1/2, tails is due', '1/32', '1/64'],
    explanation: 'Flips are independent; believing tails is “due” is the gambler’s fallacy.',
  },
  {
    prompt: 'About how many people are needed for a better-than-even chance that two share a birthday?',
    correct: '23',
    wrong: ['183', '50', '365'],
    explanation: 'With 23 people there are 253 pairs, and the chance of no match falls just below 1/2.',
  },
  {
    prompt: 'P(A or B) equals',
    correct: 'P(A) + P(B) − P(A and B)',
    wrong: ['P(A) + P(B)', 'P(A) · P(B)', '1 − P(A) · P(B)'],
    explanation: 'Adding P(A) and P(B) counts the overlap twice, so subtract it once (inclusion–exclusion).',
  },
  {
    prompt: 'Which events are independent? Roll two dice: A = “first die is even”, B = “sum is 7”.',
    correct: 'A and B are independent',
    wrong: ['A and B are dependent', 'They are mutually exclusive', 'It can’t be told'],
    explanation: 'P(B) = 1/6, and given an even first die, exactly one second roll makes 7: P(B | A) = 1/6 too.',
  },
]

export const PROBABILITY_LESSON: Lesson = {
  keyIdea: [
    'When outcomes are equally likely, probability is counting: the outcomes you want over all outcomes. Two dice ' +
      String.raw`have 36 equally likely ordered pairs, so list \((2, 5)\) and \((5, 2)\) separately.`,
    'Events are independent when knowing one doesn’t change the other’s chance, and then you multiply. Separate coin ' +
      'flips and dice rolls are independent. Cards drawn without replacement aren’t: each draw’s chance uses what is ' +
      'left in the deck.',
    'For “or”, add the chances and subtract the overlap you counted twice (inclusion–exclusion). For “at least one”, ' +
      'take the complement: 1 minus the chance of none, which is usually a simple product.',
  ],
  formulas: [
    String.raw`P(A) = \frac{\text{outcomes in } A}{\text{all outcomes}}`,
    String.raw`P(A \text{ and } B) = P(A)\,P(B) \quad \text{when independent}`,
    String.raw`P(A \text{ or } B) = P(A) + P(B) - P(A \text{ and } B)`,
    String.raw`P(\text{at least one}) = 1 - P(\text{none})`,
  ],
  example: {
    problem:
      'Two cards are drawn from a shuffled 52-card deck without replacement. What is the probability at least one is ' +
      'an ace?',
    steps: [
      '“At least one” has several cases (one ace, two aces), so use the complement: find the chance of no aces.',
      String.raw`The first card isn’t an ace: 48 of the 52 cards, so \(\dfrac{48}{52}\).`,
      String.raw`The draws aren’t independent. Given the first wasn’t an ace, 47 of the 51 cards left aren’t either: ` +
        String.raw`\(\dfrac{47}{51}\).`,
      String.raw`Multiply: \(P(\text{no ace}) = \dfrac{48}{52} \cdot \dfrac{47}{51} = \dfrac{12}{13} \cdot \dfrac{47}{51} ` +
        String.raw`= \dfrac{564}{663} = \dfrac{188}{221}\).`,
      String.raw`Take the complement: \(1 - \dfrac{188}{221} = \dfrac{33}{221}\).`,
      String.raw`Sanity check, counting directly: two aces is \(\dfrac{4}{52} \cdot \dfrac{3}{51} = \dfrac{1}{221}\), and ` +
        String.raw`exactly one is \(2 \cdot \dfrac{4}{52} \cdot \dfrac{48}{51} = \dfrac{32}{221}\) (ace first or second). ` +
        String.raw`Together \(\dfrac{33}{221}\), the same.`,
    ],
    answer: String.raw`\(\dfrac{33}{221}\), about 15%`,
  },
  trap:
    'Adding chances that can overlap. A 50% chance of rain on Saturday and 50% on Sunday doesn’t make rain this ' +
    'weekend certain: 50% + 50% counts the rain-both-days case twice. If the days are independent, ' +
    String.raw`\(P(\text{rain at least one day}) = 1 - 0.5 \times 0.5 = 0.75\).`,
}

// Conditional probability & Bayes

const PREVALENCES = [rational(1, 100), rational(1, 50), rational(1, 20), rational(1, 10)]
const SENSITIVITIES = [rational(9, 10), rational(19, 20), rational(99, 100)]
const FALSE_POSITIVE_RATES = [rational(1, 10), rational(1, 20), rational(1, 100)]

function percent(value: Rational): string {
  return `${(value.num * 100) / value.den}%`
}

function diseaseTest(random: RandomInt): TestQuestion {
  const prevalence = pick(PREVALENCES, random)
  const sensitivity = pick(SENSITIVITIES, random)
  const falsePositive = pick(FALSE_POSITIVE_RATES, random)
  const truePositives = multiply(prevalence, sensitivity)
  const falsePositives = multiply(subtract(ONE, prevalence), falsePositive)
  const answer = divide(truePositives, add(truePositives, falsePositives))
  return numberQuestion(
    'Conditional probability & Bayes',
    `${percent(prevalence)} of people have a disease. A test catches ${percent(sensitivity)} of cases, but also flags ` +
      `${percent(falsePositive)} of healthy people. If you test positive, what is the probability you have it?`,
    answer,
    `Bayes: P(sick and positive) = ${fraction(prevalence)} · ${fraction(sensitivity)} = ${fraction(truePositives)}; ` +
      `P(healthy and positive) = ${fraction(subtract(ONE, prevalence))} · ${fraction(falsePositive)} = ${fraction(falsePositives)}. ` +
      `So P(sick | positive) = ${fraction(truePositives)}/(${fraction(truePositives)} + ${fraction(falsePositives)}) = ${fraction(answer)}.`,
  )
}

function diceGivenSum(random: RandomInt): TestQuestion {
  const sum = random(4, 10)
  const pairs: [number, number][] = []
  for (let first = 1; first <= 6; first++) {
    const second = sum - first
    if (second >= 1 && second <= 6) pairs.push([first, second])
  }
  const face = pick(pairs, random)[0]
  const matching = pairs.filter(([first, second]) => first === face || second === face).length
  const answer = rational(matching, pairs.length)
  return numberQuestion(
    'Conditional probability & Bayes',
    `Two fair dice are rolled and their sum is ${sum}. What is the probability that at least one die shows a ${face}?`,
    answer,
    `Given the sum, the ${pairs.length} pairs ${pairs.map(([a, b]) => `(${a}, ${b})`).join(', ')} are equally likely; ` +
      `${matching} include a ${face}, so ${matching}/${pairs.length} = ${fraction(answer)}.`,
  )
}

function twoUrns(random: RandomInt): TestQuestion {
  const sizeA = random(4, 10)
  const redA = random(1, sizeA - 1)
  const sizeB = random(4, 10)
  const redB = random(1, sizeB - 1)
  const chanceA = rational(redA, sizeA)
  const chanceB = rational(redB, sizeB)
  const answer = divide(chanceA, add(chanceA, chanceB))
  return numberQuestion(
    'Conditional probability & Bayes',
    `Urn A has ${redA} red balls out of ${sizeA}; urn B has ${redB} red out of ${sizeB}. A fair coin picks an urn, ` +
      `and a ball drawn from it is red. What is the probability it came from urn A?`,
    answer,
    `Each urn is picked with probability 1/2, so P(A | red) = P(red | A)/(P(red | A) + P(red | B)) = ` +
      `${fraction(chanceA)}/(${fraction(chanceA)} + ${fraction(chanceB)}) = ${fraction(answer)}.`,
  )
}

function totalProbability(random: RandomInt): TestQuestion {
  const rain = pick(SIMPLE_PROBABILITIES, random)
  const lateIfRain = pick([rational(1, 2), rational(2, 3), rational(3, 4), rational(3, 5)], random)
  const lateIfDry = pick([rational(1, 10), rational(1, 5), rational(1, 4), rational(1, 6)], random)
  const answer = add(multiply(rain, lateIfRain), multiply(subtract(ONE, rain), lateIfDry))
  return numberQuestion(
    'Conditional probability & Bayes',
    `It rains with probability ${fraction(rain)}. The bus is late with probability ${fraction(lateIfRain)} when it rains ` +
      `and ${fraction(lateIfDry)} when it doesn’t. What is the probability the bus is late?`,
    answer,
    `Law of total probability: ${fraction(rain)} · ${fraction(lateIfRain)} + ${fraction(subtract(ONE, rain))} · ` +
      `${fraction(lateIfDry)} = ${fraction(answer)}.`,
  )
}

function twoHeadedCoin(random: RandomInt): TestQuestion {
  const flips = random(1, 5)
  const answer = rational(2 ** flips, 2 ** flips + 1)
  return numberQuestion(
    'Conditional probability & Bayes',
    `A bag holds one fair coin and one coin with heads on both sides. You pick one at random and flip it ${flips} ` +
      `${flips === 1 ? 'time' : 'times'}: all heads. What is the probability you picked the two-headed coin?`,
    answer,
    `P(all heads | two-headed) = 1 and P(all heads | fair) = 1/${2 ** flips}. With equal priors, ` +
      `P(two-headed | all heads) = 1/(1 + 1/${2 ** flips}) = ${fraction(answer)}.`,
  )
}

function urnSecondDraw(random: RandomInt): TestQuestion {
  const red = random(2, 8)
  const blue = random(2, 8)
  const answer = rational(red - 1, red + blue - 1)
  return numberQuestion(
    'Conditional probability & Bayes',
    `A bag has ${red} red and ${blue} blue balls. Two are drawn without replacement, and the second is red. ` +
      `What is the probability the first was red?`,
    answer,
    `By symmetry, knowing the second ball is red is like setting one red ball aside: the first is one of the other ` +
      `${red + blue - 1} balls, ${red - 1} of them red. So ${fraction(answer)}.`,
  )
}

export const BAYES_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'In the Monty Hall game, after the host opens a goat door, switching wins with probability',
    correct: '2/3',
    wrong: ['1/2', '1/3', '1'],
    explanation: 'Your first pick is right 1/3 of the time; the host’s door reveals nothing about it, so switching wins 2/3.',
  },
  {
    prompt: 'A family has two children, and at least one is a boy. What is the probability both are boys?',
    correct: '1/3',
    wrong: ['1/2', '1/4', '2/3'],
    explanation: 'Of BB, BG, GB (GG is ruled out), only BB has two boys: 1/3.',
  },
  {
    prompt: 'P(A | B) and P(B | A) are',
    correct: 'Usually different; Bayes relates them through P(A) and P(B)',
    wrong: ['Always equal', 'Equal when A and B are independent only', 'Always add to 1'],
    explanation: 'P(A | B) = P(B | A) · P(A)/P(B). Mixing them up is the prosecutor’s fallacy.',
  },
  {
    prompt: 'A and B are independent exactly when',
    correct: 'P(A | B) = P(A)',
    wrong: ['P(A | B) = P(B | A)', 'P(A and B) = 0', 'P(A) + P(B) = 1'],
    explanation: 'Learning B doesn’t change the chance of A, which is the same as P(A and B) = P(A)P(B).',
  },
  {
    prompt: 'A rare disease test is 99% accurate. Most positive results are false when',
    correct: 'The disease is much rarer than the test’s error rate',
    wrong: ['The test is over 95% accurate', 'Never; 99% accuracy means 99% of positives are real', 'The disease is common'],
    explanation: 'With 1 in 10,000 sick, a 1% false-positive rate flags 100 healthy people per real case.',
  },
]

export const BAYES_LESSON: Lesson = {
  keyIdea: [
    String.raw`\(P(A \mid B)\) is the probability of \(A\) once you know \(B\) happened. Knowing \(B\) shrinks the ` +
      String.raw`world to the outcomes where \(B\) is true, and you ask what fraction of those also have \(A\).`,
    String.raw`When \(B\) can happen in several ways, add them up: that’s the law of total probability. Bayes’ theorem ` +
      String.raw`then flips the condition, turning \(P(B \mid A)\), which problems usually give you, into ` +
      String.raw`\(P(A \mid B)\), which they ask for.`,
    String.raw`The interview method: list every way \(B\) can happen, write each one’s probability as ` +
      String.raw`\(P(\text{cause}) \times P(B \mid \text{cause})\), and divide the branch you care about by the total. ` +
      'If the numbers get messy, imagine 1,000 people and count them instead.',
  ],
  formulas: [
    String.raw`P(A \mid B) = \frac{P(A \text{ and } B)}{P(B)}`,
    String.raw`P(B) = P(B \mid A)\,P(A) + P(B \mid \text{not } A)\,P(\text{not } A)`,
    String.raw`P(A \mid B) = \frac{P(B \mid A)\,P(A)}{P(B)}`,
  ],
  example: {
    problem:
      'Machine A makes 60% of a factory’s widgets and machine B makes 40%. 2% of A’s widgets are defective, and 5% ' +
      'of B’s are. A widget picked at random is defective. What is the probability machine B made it?',
    steps: [
      String.raw`Name what you know and what you want. Given: \(P(A) = 0.6\), \(P(B) = 0.4\), ` +
        String.raw`\(P(\text{defective} \mid A) = 0.02\), \(P(\text{defective} \mid B) = 0.05\). ` +
        String.raw`Wanted: \(P(B \mid \text{defective})\), the condition flipped.`,
      String.raw`Write each way a widget can be defective. From A: \(0.6 \times 0.02 = 0.012\). ` +
        String.raw`From B: \(0.4 \times 0.05 = 0.020\).`,
      String.raw`Add them for the total (law of total probability): \(P(\text{defective}) = 0.012 + 0.020 = 0.032\).`,
      String.raw`Divide B’s branch by the total: ` +
        String.raw`\(P(B \mid \text{defective}) = \dfrac{0.020}{0.032} = \dfrac{20}{32} = \dfrac{5}{8}\).`,
      String.raw`Sanity check: B makes fewer widgets, but its defect rate is 2.5 times A’s, so it should be the likelier ` +
        String.raw`source of a defect. \(\dfrac{5}{8}\) is above \(\dfrac{1}{2}\), so it is.`,
    ],
    answer: String.raw`\(\dfrac{5}{8}\), or 62.5%`,
  },
  trap:
    String.raw`Mixing up \(P(A \mid B)\) and \(P(B \mid A)\), and forgetting how rare \(A\) is to begin with (the base ` +
    'rate). A test that is 99% accurate, for a disease 1 in 1,000 people have: out of 1,000 people, about 1 sick person ' +
    'tests positive, but so do about 10 healthy ones (1% of 999). ' +
    String.raw`A positive result means only about \(\dfrac{1}{11}\), roughly 9%, not 99%. Always ask how common the ` +
    'cause was before the evidence arrived.',
}

// Expected value

/** Die payoffs: name, and what each face 1–6 pays. */
const DIE_PAYOFFS: { rule: string; pays: (face: number) => number }[] = [
  { rule: 'the face value in dollars', pays: (face) => face },
  { rule: 'the square of the face value in dollars', pays: (face) => face * face },
  { rule: 'the face value if it’s even, and nothing if it’s odd', pays: (face) => (face % 2 === 0 ? face : 0) },
  { rule: '$10 for a six and nothing otherwise', pays: (face) => (face === 6 ? 10 : 0) },
  { rule: 'twice the face value, minus $5', pays: (face) => 2 * face - 5 },
]

function dieGame(random: RandomInt): TestQuestion {
  const { rule, pays } = pick(DIE_PAYOFFS, random)
  const payouts = [1, 2, 3, 4, 5, 6].map(pays)
  const total = payouts.reduce((sum, value) => sum + value, 0)
  const answer = rational(total, 6)
  return numberQuestion(
    'Expected value',
    `You roll a fair die and are paid ${rule}. What is the fair price to play (the expected payout)?`,
    answer,
    `Average the six payouts: (${sumText(payouts)})/6 = ${num(total)}/6 = ${fraction(answer)}.`,
  )
}

const WAITS: { event: string; chance: Rational }[] = [
  { event: 'a head with a fair coin', chance: rational(1, 2) },
  { event: 'a six with a fair die', chance: rational(1, 6) },
  { event: 'a 5 or 6 with a fair die', chance: rational(1, 3) },
  { event: 'double sixes with two dice', chance: rational(1, 36) },
  { event: 'a sum of 7 with two dice', chance: rational(1, 6) },
  { event: 'two heads with two fair coins', chance: rational(1, 4) },
]

function waitingTime(random: RandomInt): TestQuestion {
  const { event, chance } = pick(WAITS, random)
  const answer = rational(chance.den, chance.num)
  return numberQuestion(
    'Expected value',
    `On average, how many tries does it take to get ${event}?`,
    answer,
    `Each try succeeds with probability ${fraction(chance)}, independently, so the wait is geometric with mean ` +
      `1/(${fraction(chance)}) = ${fraction(answer)}.`,
  )
}

function linearityOfDice(random: RandomInt): TestQuestion {
  const dice = random(2, 12)
  if (random(0, 1) === 0) {
    const answer = rational(7 * dice, 2)
    return numberQuestion(
      'Expected value',
      `What is the expected sum of ${dice} fair dice?`,
      answer,
      `Each die averages 7/2 = 3.5, and expectations add: ${dice} · 7/2 = ${fraction(answer)}.`,
    )
  }
  const answer = rational(dice, 6)
  return numberQuestion(
    'Expected value',
    `${dice} fair dice are rolled. What is the expected number of sixes?`,
    answer,
    `Each die is a six with probability 1/6; by linearity of expectation the count averages ${dice}/6 = ${fraction(answer)}.`,
  )
}

function rerollOnce(random: RandomInt): TestQuestion {
  const sides = pick([4, 6, 8, 10, 12, 20], random)
  const keepAbove = (sides + 1) / 2
  const kept = Array.from({ length: sides }, (_, index) => index + 1).filter((face) => face > keepAbove)
  const keptText = kept.length <= 3 ? kept.join(' + ') : `${kept[0]} + … + ${sides}`
  const keptTotal = kept.reduce((sum, face) => sum + face, 0)
  // Keep a roll above the reroll's average; otherwise take the reroll's average, (sides + 1)/2.
  const answer = add(rational(keptTotal, sides), multiply(rational(sides - kept.length, sides), rational(sides + 1, 2)))
  return numberQuestion(
    'Expected value',
    `You roll a fair ${sides}-sided die (faces 1–${sides}) and are paid the result, but you may reroll once and ` +
      `take the second roll instead. Playing well, what is your expected payout?`,
    answer,
    `A reroll is worth ${fraction(rational(sides + 1, 2))} on average, so keep ${kept[0]} or more. Expected payout = ` +
      `(${keptText})/${sides} + (${sides - kept.length}/${sides}) · ${fraction(rational(sides + 1, 2))} = ${fraction(answer)}.`,
  )
}

function maxOfTwo(random: RandomInt): TestQuestion {
  const sides = pick([4, 6], random)
  const useMax = random(0, 1) === 0
  let total = 0
  for (let value = 1; value <= sides; value++) {
    // Pairs whose max is `value`: 2·value − 1; whose min is `value`: 2·(sides − value) + 1.
    total += value * (useMax ? 2 * value - 1 : 2 * (sides - value) + 1)
  }
  const answer = rational(total, sides * sides)
  const which = useMax ? 'larger' : 'smaller'
  return numberQuestion(
    'Expected value',
    `Two fair ${sides}-sided dice are rolled. What is the expected value of the ${which} of the two?`,
    answer,
    useMax
      ? `The max is k in 2k − 1 of the ${sides * sides} pairs, so E = Σ k(2k − 1)/${sides * sides} = ${total}/${sides * sides} = ${fraction(answer)}.`
      : `The min is k in 2(${sides} − k) + 1 of the ${sides * sides} pairs, so E = ${total}/${sides * sides} = ${fraction(answer)}.`,
  )
}

function couponCollector(random: RandomInt): TestQuestion {
  const sides = random(2, 6)
  let answer = rational(0)
  const steps: string[] = []
  for (let seen = 0; seen < sides; seen++) {
    answer = add(answer, rational(sides, sides - seen))
    steps.push(`${sides}/${sides - seen}`)
  }
  return numberQuestion(
    'Expected value',
    `On average, how many rolls of a fair ${sides}-sided die does it take to see every face at least once?`,
    answer,
    `After seeing j faces, a new one comes up with probability (${sides} − j)/${sides}, so that wait averages ` +
      `${sides}/(${sides} − j). Adding them: ${steps.join(' + ')} = ${fraction(answer)}.`,
  )
}

export const EXPECTED_VALUE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'E[X + Y] = E[X] + E[Y] holds',
    correct: 'Always, even if X and Y are dependent',
    wrong: ['Only if X and Y are independent', 'Only if X and Y have the same distribution', 'Only for positive X and Y'],
    explanation: 'Linearity of expectation needs no independence, which is why it cracks so many puzzles.',
  },
  {
    prompt: 'E[XY] = E[X] · E[Y] is guaranteed when',
    correct: 'X and Y are independent',
    wrong: ['Always', 'X and Y have the same mean', 'Never'],
    explanation: 'It needs independence (or at least zero covariance): E[XY] − E[X]E[Y] = Cov(X, Y).',
  },
  {
    prompt: 'A random shuffle of n letters into n envelopes: the expected number in the right envelope is',
    correct: '1, for any n',
    wrong: ['n/2', '1/n', 'About 1/e'],
    explanation: 'Each letter is right with probability 1/n; n of them add to 1. (1/e is the chance that none is right.)',
  },
  {
    prompt: 'The St. Petersburg game pays 2^{k} if the first head is on flip k. Its expected payout is',
    correct: 'Infinite',
    wrong: ['$2', '$4', 'About $25'],
    explanation: 'Each k adds (1/2^{k}) · 2^{k} = 1, forever. Yet few would pay much: utility and bankroll matter.',
  },
  {
    prompt: 'For a positive random variable X, compared with 1/E[X], E[1/X] is',
    correct: 'At least as large',
    wrong: ['Always equal', 'At most as large', 'Unrelated'],
    explanation: 'Jensen’s inequality: 1/x is convex, so E[1/X] ≥ 1/E[X], equal only when X is constant.',
  },
  {
    prompt: 'A game costs $5 and has expected payout $6. Should a risk-neutral trader play it repeatedly?',
    correct: 'Yes, expected profit is $1 a game',
    wrong: ['No, the payout is random', 'Only if the payout is never below $5', 'Only once'],
    explanation: 'Positive expected value plus many repeats: the average profit per game settles near $1.',
  },
]

export const EXPECTED_VALUE_LESSON: Lesson = {
  keyIdea: [
    'The expected value is the long-run average: each outcome times its probability, added up. It is the fair price ' +
      'of a game. Pay less and you profit on average; pay more and you lose.',
    'Linearity of expectation: the expected value of a sum is the sum of the expected values, always, even when the ' +
      'pieces depend on each other. To find the expected count of something (sixes, matches, letters in the right ' +
      'envelope), write the count as a sum of indicators that are 1 when one thing happens and 0 otherwise, and add ' +
      'their probabilities.',
    String.raw`Waiting for something with chance \(p\) on each try takes \(\dfrac{1}{p}\) tries on average. In games ` +
      'with a choice (stop or roll again), compare what you have with the expected value of going on, and take the ' +
      'larger.',
  ],
  formulas: [
    String.raw`E[X] = \sum_x x \, P(X = x)`,
    String.raw`E[X + Y] = E[X] + E[Y] \quad \text{always}`,
    String.raw`E[\text{tries until a success}] = \frac{1}{p}`,
  ],
  example: {
    problem:
      'A shuffled 52-card deck is dealt face up in a row. On average, how many times are two neighboring cards the ' +
      'same rank?',
    steps: [
      'Finding the whole distribution of matches would be hard. Instead, use an indicator for each pair of ' +
        String.raw`neighboring positions: \(I_k = 1\) if cards \(k\) and \(k + 1\) share a rank, else 0. There are 51 ` +
        'such pairs, and the number of matches is their sum.',
      String.raw`Each indicator’s expected value is its probability. Whatever card is at position \(k\), 3 of the other ` +
        String.raw`51 cards share its rank, and each is equally likely to be next: \(E[I_k] = \dfrac{3}{51}\).`,
      String.raw`Linearity adds them, even though they depend on each other: \(51 \cdot \dfrac{3}{51} = 3\).`,
      String.raw`Check another way: there are \(13 \cdot \binom{4}{2} = 78\) same-rank pairs of cards, and each pair ` +
        String.raw`ends up next to each other with probability \(\dfrac{51}{1326} = \dfrac{1}{26}\). ` +
        String.raw`\(\dfrac{78}{26} = 3\) again.`,
    ],
    answer: '3',
  },
  trap:
    'Treating the expected value of a function as the function of the expected value. If X is 0 or 2 with equal ' +
    String.raw`chance, \(E[X] = 1\), but \(E[X^2] = \dfrac{0 + 4}{2} = 2\), not \(1^2 = 1\). Squares, maximums, and ` +
    String.raw`\(\dfrac{1}{X}\) need their own averages; only sums and constant multiples pass straight through.`,
}

/** The four Probability level 1 skills' question pools. */
export const COMBINATORICS_POOL: QuestionPool = {
  generated: [orderedPicks, committee, anagrams, starsAndBars, atLeastOneRepeat, gridPaths, roundTable],
  written: COMBINATORICS_CONCEPTS,
}

export const PROBABILITY_BASICS_POOL: QuestionPool = {
  generated: [diceSum, atLeastOneSuccess, divisibleByEither, independentUnion, twoCards, exactHeads],
  written: PROBABILITY_CONCEPTS,
}

export const BAYES_POOL: QuestionPool = {
  generated: [diseaseTest, diceGivenSum, twoUrns, totalProbability, twoHeadedCoin, urnSecondDraw],
  written: BAYES_CONCEPTS,
}

export const EXPECTED_VALUE_POOL: QuestionPool = {
  generated: [dieGame, waitingTime, linearityOfDice, rerollOnce, maxOfTwo, couponCollector],
  written: EXPECTED_VALUE_CONCEPTS,
}
