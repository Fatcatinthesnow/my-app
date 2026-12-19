import type { RandomInt } from '../mentalMath/questions'
import { num, numberQuestion, paren, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import { choiceQuestion, shuffle, type QuestionPool, type TestQuestion, type WrittenChoice } from './tests'

/** Computer Science level 1: Python, Big-O, recursion, and bit manipulation. */

/** Python's floor division and modulo, which round toward −∞ (unlike C or Java). */
function floorDivide(a: number, b: number): number {
  return Math.floor(a / b)
}

function pythonModulo(a: number, b: number): number {
  return a - b * floorDivide(a, b)
}

// Python fundamentals

function rangeSum(random: RandomInt): TestQuestion {
  const start = random(0, 10)
  const step = random(2, 5)
  const stop = start + step * random(2, 8) + random(0, step - 1)
  const values: number[] = []
  for (let value = start; value < stop; value += step) values.push(value)
  const answer = values.reduce((total, value) => total + value, 0)
  return numberQuestion(
    'Python fundamentals',
    `In Python, what is sum(range(${start}, ${stop}, ${step}))?`,
    answer,
    `range stops before ${stop}: ${values.join(' + ')} = ${answer}.`,
  )
}

function comprehensionCount(random: RandomInt): TestQuestion {
  const n = random(10, 60)
  const divisor = random(2, 7)
  const remainder = random(0, divisor - 1)
  const answer = Array.from({ length: n }, (_, x) => x).filter((x) => x % divisor === remainder).length
  return numberQuestion(
    'Python fundamentals',
    `In Python, what is len([x for x in range(${n}) if x % ${divisor} == ${remainder}])?`,
    answer,
    `It counts x from 0 to ${n - 1} leaving remainder ${remainder} when divided by ${divisor}: ${remainder}, ${remainder + divisor}, ` +
      `${remainder + 2 * divisor}, …, which is ${answer} numbers.`,
  )
}

function negativeDivision(random: RandomInt): TestQuestion {
  const a = -random(5, 40)
  const b = random(2, 9)
  if (random(0, 1) === 0) {
    const answer = floorDivide(a, b)
    return numberQuestion(
      'Python fundamentals',
      `In Python, what is ${num(a)} // ${b}?`,
      answer,
      `// floors toward −∞: ${num(a)}/${b} ≈ ${(a / b).toFixed(2).replace('-', '−')}, which floors to ${num(answer)} (C and Java would truncate to ${num(Math.trunc(a / b))}).`,
    )
  }
  const answer = pythonModulo(a, b)
  return numberQuestion(
    'Python fundamentals',
    `In Python, what is ${num(a)} % ${b}?`,
    answer,
    `Python’s % takes the sign of the divisor: ${num(a)} = ${b} · ${paren(floorDivide(a, b))} + ${answer}, so the result is ${answer}.`,
  )
}

const WORDS = ['mississippi', 'bookkeeper', 'banana', 'abracadabra', 'committee', 'statistics', 'volatility', 'arbitrage']

function letterCount(random: RandomInt): TestQuestion {
  const word = pick(WORDS, random)
  const letters = [...new Set(word)]
  const letter = pick(letters, random)
  const answer = [...word].filter((character) => character === letter).length
  return numberQuestion(
    'Python fundamentals',
    `counts = {}; for c in "${word}": counts[c] = counts.get(c, 0) + 1. What is counts["${letter}"]?`,
    answer,
    `The loop counts each letter; "${letter}" appears ${answer} ${answer === 1 ? 'time' : 'times'} in "${word}".`,
  )
}

function sliceSum(random: RandomInt): TestQuestion {
  const nums = Array.from({ length: random(6, 9) }, () => random(1, 20))
  const start = random(1, 3)
  const stop = -random(1, 2)
  const slice = nums.slice(start, nums.length + stop)
  const answer = slice.reduce((total, value) => total + value, 0)
  return numberQuestion(
    'Python fundamentals',
    `nums = [${nums.join(', ')}]. What is sum(nums[${start}:${num(stop)}])?`,
    answer,
    `nums[${start}:${num(stop)}] runs from index ${start} up to (not including) the ${stop === -1 ? 'last element' : 'second-to-last element'}: ` +
      `${slice.join(' + ')} = ${answer}.`,
  )
}

function squaresSum(random: RandomInt): TestQuestion {
  const n = random(3, 20)
  const answer = ((n - 1) * n * (2 * n - 1)) / 6
  return numberQuestion(
    'Python fundamentals',
    `In Python, what is sum(x * x for x in range(${n}))?`,
    answer,
    `0^{2} + 1^{2} + … + ${n - 1}^{2} = (n − 1)n(2n − 1)/6 with n = ${n}: ${answer}.`,
  )
}

export const PYTHON_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'a = [1, 2]; b = a; b.append(3). What is a?',
    correct: '[1, 2, 3]',
    wrong: ['[1, 2]', '[3]', 'An error'],
    explanation: 'b = a copies the reference, not the list; both names point to the same list. Use a.copy() or a[:] for a copy.',
  },
  {
    prompt: 'def add(x, items=[]): items.append(x); return items. Calling add(1) then add(2) returns',
    correct: '[1, 2] the second time',
    wrong: ['[2] the second time', '[1] both times', 'An error'],
    explanation: 'Default values are created once, so the same list is shared between calls. Use items=None instead.',
  },
  {
    prompt: 'Which Python type is immutable?',
    correct: 'tuple',
    wrong: ['list', 'dict', 'set'],
    explanation: 'Tuples (and strings and numbers) can’t change after creation, which is why they can be dictionary keys.',
  },
  {
    prompt: 'x == y versus x is y in Python:',
    correct: '== compares values; is checks they’re the same object',
    wrong: ['They are identical', 'is compares values; == checks identity', 'is only works on numbers'],
    explanation: '[1] == [1] is True, but [1] is [1] is False: two separate lists with equal contents.',
  },
  {
    prompt: 'Average time to check whether a key is in a Python dict of n items:',
    correct: 'O(1)',
    wrong: ['O(log n)', 'O(n)', 'O(n log n)'],
    explanation: 'Dicts are hash tables; membership in a list, by contrast, scans in O(n).',
  },
]

export const PYTHON_LESSON: Lesson = {
  keyIdea: [
    '`range(start, stop, step)` counts from start up to, but not including, stop. Slices work the same way: ' +
      '`nums[1:4]` takes indexes 1, 2, and 3. Negative indexes count from the end, so `nums[-1]` is the last item ' +
      'and `nums[1:-1]` drops the first and last.',
    '`//` is floor division and `%` is the remainder. Python rounds both toward negative infinity, so `-7 // 2` is ' +
      '`-4` and `-7 % 2` is `1`, and `(a // b) * b + a % b == a` always holds.',
    'Names point to objects; they don’t copy them. After `b = a`, both names point at the same list, so changing ' +
      '`b` changes `a`; `a[:]` or `list(a)` makes a copy. Lists and dicts are mutable; ints, strings, and tuples ' +
      'aren’t. Dicts and sets find a key in O(1) on average, so counting with `counts[c] = counts.get(c, 0) + 1` is ' +
      'the standard pattern.',
  ],
  formulas: [
    String.raw`\text{sum(range(}n\text{))} = \frac{n(n-1)}{2}`,
    String.raw`0^2 + 1^2 + \cdots + (n-1)^2 = \frac{(n-1)\,n\,(2n-1)}{6}`,
    String.raw`a = b \left\lfloor \frac{a}{b} \right\rfloor + (a \bmod b)`,
  ],
  example: {
    problem:
      'What does this print? `a = [1, 2, 3]; b = a; b += [4]; c = a[:]; c.append(5); print(len(a), len(c), -7 // 2)`',
    steps: [
      '`b = a` doesn’t copy: `a` and `b` are two names for one list.',
      '`b += [4]` extends that list in place, so `a` is now `[1, 2, 3, 4]`.',
      '`c = a[:]` is a slice of the whole list, which is a new copy. Appending 5 to `c` leaves `a` alone: `c` has 5 ' +
        'items and `a` still has 4.',
      '`-7 // 2` is floor division: −3.5 rounded down, toward negative infinity, is `-4` (not `-3`).',
    ],
    answer: '`4 5 -4`',
  },
  trap:
    'Off-by-one with range and slices. `range(1, 10)` stops at 9, so it has 9 numbers and `sum(range(1, 10))` is 45, ' +
    'not 55. The stop value is never included; the count is stop minus start (for step 1).',
}

// Big-O

const COMPLEXITIES = ['O(1)', 'O(log n)', 'O(n)', 'O(n log n)', 'O(n^{2})', 'O(2^{n})']

/** Short Python snippets and their running time in n. */
const SNIPPETS: { code: string; answer: string; why: string }[] = [
  {
    code: 'for i in range(n): for j in range(i, n): total += 1',
    answer: 'O(n^{2})',
    why: 'The inner loop runs n, n − 1, …, 1 times: about n^{2}/2 steps in all.',
  },
  { code: 'while n > 1: n //= 2', answer: 'O(log n)', why: 'n halves each time, so it takes about log₂ n steps.' },
  {
    code: 'for i in range(n): j = 1; while j < n: j *= 2',
    answer: 'O(n log n)',
    why: 'n outer steps, each with a doubling loop of about log₂ n steps.',
  },
  { code: 'for i in range(n): for j in range(10): total += 1', answer: 'O(n)', why: 'The inner loop is a constant 10 steps.' },
  { code: 'x = nums[n // 2]', answer: 'O(1)', why: 'Indexing a Python list takes constant time.' },
  { code: 'sorted(nums)  # len(nums) == n', answer: 'O(n log n)', why: 'Python’s sort (Timsort) is O(n log n) in the worst case.' },
  {
    code: 'def f(n): return 1 if n == 0 else f(n - 1) + f(n - 1)',
    answer: 'O(2^{n})',
    why: 'Each call makes two more, doubling at every level: 2^{n} calls.',
  },
  { code: 'if target in nums: …  # nums is a list of n items', answer: 'O(n)', why: 'Membership in a list scans it.' },
  { code: 'if target in seen: …  # seen is a set of n items', answer: 'O(1)', why: 'Set membership is a hash lookup, O(1) on average.' },
  {
    code: 'for i in range(n): nums.insert(0, i)',
    answer: 'O(n^{2})',
    why: 'Inserting at the front shifts every element: 1 + 2 + … + n steps. A deque fixes this.',
  },
]

function snippetComplexity(random: RandomInt): TestQuestion {
  const snippet = pick(SNIPPETS, random)
  const wrong = shuffle(
    COMPLEXITIES.filter((option) => option !== snippet.answer),
    random,
  ).slice(0, 3)
  return choiceQuestion(
    'Big-O',
    { prompt: `What is the running time of: ${snippet.code}`, correct: snippet.answer, wrong, explanation: snippet.why },
    random,
  )
}

function pairCount(random: RandomInt): TestQuestion {
  const n = random(5, 90)
  const answer = (n * (n - 1)) / 2
  return numberQuestion(
    'Big-O',
    `For n = ${n}, how many times does total += 1 run in: for i in range(n): for j in range(i + 1, n): total += 1?`,
    answer,
    `It runs once per pair i < j: ${n} choose 2 = ${n} · ${n - 1}/2 = ${answer}. That’s why it’s O(n^{2}).`,
  )
}

function scalingTime(random: RandomInt): TestQuestion {
  const seconds = random(1, 5)
  const power = random(1, 3)
  // Up to 9 for cubic growth keeps the answer under 5,000 seconds.
  const factor = random(2, power === 3 ? 9 : 10)
  const name = ['O(n)', 'O(n^{2})', 'O(n^{3})'][power - 1]
  const answer = seconds * factor ** power
  return numberQuestion(
    'Big-O',
    `An ${name} algorithm takes ${seconds} s for n = 1,000. Roughly how many seconds for n = ${factor},000?`,
    answer,
    `Multiplying n by ${factor} multiplies the time by ${factor}^{${power}} = ${factor ** power}: ${seconds} · ${factor ** power} = ${answer}.`,
  )
}

function binarySearchSteps(random: RandomInt): TestQuestion {
  const k = random(3, 20)
  const size = 2 ** k - 1
  return numberQuestion(
    'Big-O',
    `At most how many comparisons does binary search need to find an item in a sorted list of ${size.toLocaleString('en-US')} items?`,
    k,
    `Each comparison halves what’s left; 2^{${k}} − 1 = ${size.toLocaleString('en-US')} items take at most ${k} halvings.`,
  )
}

const RECURRENCES: { recurrence: string; answer: string; why: string }[] = [
  { recurrence: 'T(n) = 2T(n/2) + O(n)', answer: 'O(n log n)', why: 'Merge sort: log n levels, each doing O(n) work.' },
  { recurrence: 'T(n) = T(n/2) + O(1)', answer: 'O(log n)', why: 'Binary search: one subproblem of half the size, constant work.' },
  { recurrence: 'T(n) = T(n − 1) + O(1)', answer: 'O(n)', why: 'n levels of constant work.' },
  { recurrence: 'T(n) = T(n − 1) + O(n)', answer: 'O(n^{2})', why: 'n + (n − 1) + … + 1 ≈ n^{2}/2, like selection sort.' },
  { recurrence: 'T(n) = 2T(n − 1) + O(1)', answer: 'O(2^{n})', why: 'The number of calls doubles each level, like Tower of Hanoi.' },
  { recurrence: 'T(n) = T(n/2) + O(n)', answer: 'O(n)', why: 'n + n/2 + n/4 + … ≈ 2n, like quickselect on average.' },
]

function recurrenceSolution(random: RandomInt): TestQuestion {
  const item = pick(RECURRENCES, random)
  const wrong = shuffle(
    COMPLEXITIES.filter((option) => option !== item.answer),
    random,
  ).slice(0, 3)
  return choiceQuestion(
    'Big-O',
    { prompt: `Which running time solves ${item.recurrence}?`, correct: item.answer, wrong, explanation: item.why },
    random,
  )
}

export const COMPLEXITY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Appending to a Python list is O(1)',
    correct: 'Amortized: occasional resizes cost O(n) but average out',
    wrong: ['Always, with no exceptions', 'Never; it’s O(n)', 'Only for lists under 1,000 items'],
    explanation: 'The array doubles when full, so n appends cost O(n) in total.',
  },
  {
    prompt: 'Any comparison-based sort needs, in the worst case,',
    correct: 'Ω(n log n) comparisons',
    wrong: ['Ω(n) comparisons', 'Ω(n^{2}) comparisons', 'Ω(log n) comparisons'],
    explanation: 'There are n! orderings, and each comparison at best halves them: log₂(n!) ≈ n log n.',
  },
  {
    prompt: 'A recursive function that recurses n levels deep uses extra space',
    correct: 'O(n) for the call stack',
    wrong: ['O(1)', 'O(log n)', 'O(n^{2})'],
    explanation: 'Each pending call keeps a stack frame until it returns.',
  },
  {
    prompt: 'Hash table lookups are O(1) on average but O(n) in the worst case because of',
    correct: 'Many keys colliding into the same bucket',
    wrong: ['Resizing', 'Keys being strings', 'Garbage collection'],
    explanation: 'Good hash functions make heavy collisions rare, but adversarial keys can force them.',
  },
]

export const COMPLEXITY_LESSON: Lesson = {
  keyIdea: [
    'Big-O describes how running time grows with the input size n, ignoring constant factors and smaller terms: ' +
      String.raw`\(3n^2 + 100n\) is \(O(n^2)\). It answers “what happens when n gets 10 times bigger?”`,
    'Read it off the loops. One pass over the data is O(n); a loop inside a loop over the same data is ' +
      String.raw`\(O(n^2)\); halving the problem each step, like binary search, is \(O(\log n)\); sorting by ` +
      String.raw`comparisons is \(O(n \log n)\).`,
    String.raw`Scaling: with 10 times the input, \(O(n)\) work takes 10 times longer, \(O(n^2)\) takes 100 times, ` +
      String.raw`and \(O(\log n)\) barely changes. Recursive algorithms give recurrences: merge sort’s ` +
      String.raw`\(T(n) = 2T(n/2) + O(n)\) solves to \(O(n \log n)\).`,
  ],
  formulas: [
    String.raw`O(\log n) < O(n) < O(n \log n) < O(n^2)`,
    String.raw`1 + 2 + \cdots + (n - 1) = \frac{n(n-1)}{2} = O(n^2)`,
    String.raw`T(n) = 2\,T(n/2) + O(n) \;\Rightarrow\; O(n \log n)`,
  ],
  example: {
    problem:
      'A function checks whether any two numbers in a list add to a target by trying every pair `i < j`. How many ' +
      'pairs does it check for n = 1,000? If that takes 2 seconds, about how long for n = 5,000? How could it be O(n)?',
    steps: [
      String.raw`For each i, j runs over the later items: \((n - 1) + (n - 2) + \cdots + 0 = \dfrac{n(n-1)}{2}\). ` +
        String.raw`For \(n = 1000\) that’s \(\dfrac{1000 \cdot 999}{2} = 499{,}500\) pairs.`,
      String.raw`That’s \(O(n^2)\), so 5 times the input means about \(5^2 = 25\) times the time: roughly 50 seconds.`,
      'Faster: one pass with a set. For each x, check whether `target - x` is in the set of numbers already seen ' +
        String.raw`(O(1) on average), then add x. That’s n steps of O(1) work: \(O(n)\).`,
      'Sanity check: for n = 5,000 the set version does about 5,000 lookups, while the pairs version checks about ' +
        '12.5 million pairs.',
    ],
    answer: '499,500 pairs; about 50 seconds; O(n) with a set of numbers seen so far',
  },
  trap:
    'Assuming one line of code is one step. `if x in my_list` inside a loop looks harmless, but `in` scans the whole ' +
    'list, so the loop is O(n²). The same check on a set is O(1) on average. `my_list.pop(0)` and building a string ' +
    'with `+=` in a loop hide O(n) steps too.',
}

// Recursion

function fibonacci(n: number): number {
  let [a, b] = [0, 1]
  for (let index = 0; index < n; index++) [a, b] = [b, a + b]
  return a
}

function fibonacciValue(random: RandomInt): TestQuestion {
  const n = random(5, 19)
  const answer = fibonacci(n)
  return numberQuestion(
    'Recursion',
    `fib(0) = 0, fib(1) = 1, and fib(n) = fib(n − 1) + fib(n − 2). What is fib(${n})?`,
    answer,
    `Build up from the bottom: 0, 1, 1, 2, 3, 5, 8, … so fib(${n}) = ${answer}.`,
  )
}

function naiveCalls(random: RandomInt): TestQuestion {
  const n = random(3, 14)
  const answer = 2 * fibonacci(n + 1) - 1
  return numberQuestion(
    'Recursion',
    `def fib(n): return n if n < 2 else fib(n - 1) + fib(n - 2). How many calls does fib(${n}) make in total (counting the first)?`,
    answer,
    `calls(n) = 1 + calls(n − 1) + calls(n − 2), with calls(0) = calls(1) = 1, which works out to 2 · fib(n + 1) − 1 = ` +
      `2 · ${fibonacci(n + 1)} − 1 = ${answer}. Memoizing cuts it to ${n + 1} distinct calls.`,
  )
}

function hanoi(random: RandomInt): TestQuestion {
  const disks = random(3, 12)
  const answer = 2 ** disks - 1
  return numberQuestion(
    'Recursion',
    `What is the fewest moves to solve the Tower of Hanoi with ${disks} disks?`,
    answer,
    `Move ${disks - 1} disks aside, move the largest, move ${disks - 1} back: M(n) = 2M(n − 1) + 1, so M(${disks}) = 2^{${disks}} − 1 = ${answer}.`,
  )
}

function stairs(random: RandomInt): TestQuestion {
  const steps = random(4, 18)
  const triple = random(0, 2) === 0 && steps <= 14
  const ways = [1]
  for (let stair = 1; stair <= steps; stair++) {
    ways[stair] = (ways[stair - 1] ?? 0) + (ways[stair - 2] ?? 0) + (triple ? (ways[stair - 3] ?? 0) : 0)
  }
  const answer = ways[steps]
  return numberQuestion(
    'Recursion',
    `In how many ways can you climb ${steps} stairs taking ${triple ? '1, 2, or 3' : '1 or 2'} steps at a time?`,
    answer,
    `ways(n) = ways(n − 1) + ways(n − 2)${triple ? ' + ways(n − 3)' : ''}, starting from ways(0) = 1: ${ways.slice(0, Math.min(steps + 1, 8)).join(', ')}${steps > 7 ? ', …' : ''} → ${answer}.`,
  )
}

function recursiveFormula(random: RandomInt): TestQuestion {
  const start = random(0, 3)
  const n = random(3, 10)
  if (random(0, 1) === 0) {
    const answer = start + n * (n + 1)
    return numberQuestion(
      'Recursion',
      `f(0) = ${start} and f(n) = f(n − 1) + 2n. What is f(${n})?`,
      answer,
      `Unroll it: f(${n}) = ${start} + 2(1 + 2 + … + ${n}) = ${start} + ${n} · ${n + 1} = ${answer}.`,
    )
  }
  const answer = 2 ** n * (start + 1) - 1
  return numberQuestion(
    'Recursion',
    `g(0) = ${start} and g(n) = 2g(n − 1) + 1. What is g(${n})?`,
    answer,
    `g(n) + 1 doubles each step: g(${n}) + 1 = 2^{${n}}(${start} + 1), so g(${n}) = ${answer}.`,
  )
}

function halvingDepth(random: RandomInt): TestQuestion {
  const n = random(2, 4000)
  const answer = Math.floor(Math.log2(n)) + 1
  return numberQuestion(
    'Recursion',
    `def f(n): return 0 if n == 0 else 1 + f(n // 2). What is f(${n})?`,
    answer,
    `It counts halvings until n reaches 0, which is the number of bits in ${n} (binary ${n.toString(2)}): ${answer}.`,
  )
}

export const RECURSION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'A recursive function with no reachable base case will',
    correct: 'Recurse until the stack overflows (RecursionError in Python)',
    wrong: ['Return None', 'Loop forever without using memory', 'Return 0'],
    explanation: 'Every call adds a stack frame; Python stops at about 1,000 levels by default.',
  },
  {
    prompt: 'Memoization speeds up recursion by',
    correct: 'Caching results so each subproblem is solved once',
    wrong: ['Running calls in parallel', 'Removing the base case', 'Using less memory'],
    explanation: 'It trades memory for time: naive fib is exponential, memoized fib is linear.',
  },
  {
    prompt: 'Does Python optimize tail calls?',
    correct: 'No, so deep tail recursion still hits the recursion limit',
    wrong: ['Yes, always', 'Only for functions under 10 lines', 'Only with @lru_cache'],
    explanation: 'For deep recursion in Python, rewrite as a loop.',
  },
  {
    prompt: 'functools.lru_cache on a recursive function',
    correct: 'Memoizes it automatically',
    wrong: ['Makes it iterative', 'Limits its recursion depth', 'Runs it in another thread'],
    explanation: '@lru_cache(maxsize=None) caches every distinct argument, which is the quickest memoization in an interview.',
  },
]

export const RECURSION_LESSON: Lesson = {
  keyIdea: [
    'A recursive function solves a problem by calling itself on a smaller version, and stops at a base case it ' +
      'answers directly. Without a reachable base case it keeps calling until Python raises `RecursionError`.',
    'For a counting problem, ask: what was the last move? Climbing n stairs 1 or 2 at a time, the last step was ' +
      'a 1 or a 2, so `ways(n) = ways(n - 1) + ways(n - 2)`.',
    'Plain recursion can repeat work exponentially: `fib(n)` computes `fib(n - 2)` twice, `fib(n - 3)` three ' +
      'times, and so on. Memoization saves each answer the first time, so each n is computed once ' +
      '(`functools.lru_cache` does it for you). Every call still waiting also sits on the call stack, so recursing ' +
      'n levels deep uses O(n) memory.',
  ],
  formulas: [
    String.raw`\text{fib}(n) = \text{fib}(n-1) + \text{fib}(n-2)`,
    String.raw`\text{Tower of Hanoi: } 2^n - 1 \text{ moves}`,
    String.raw`\text{depth } n \;\Rightarrow\; O(n) \text{ stack memory}`,
  ],
  example: {
    problem: 'How many binary strings of length 6 have no two 1s next to each other?',
    steps: [
      String.raw`Let \(a(n)\) count the good strings of length \(n\), and ask about the last character. If it’s a 0, ` +
        String.raw`the first \(n - 1\) characters can be any good string: \(a(n-1)\) ways.`,
      String.raw`If it’s a 1, the one before must be a 0, so the string ends in 01 and the first \(n - 2\) characters ` +
        String.raw`are any good string: \(a(n-2)\) ways. So \(a(n) = a(n-1) + a(n-2)\).`,
      String.raw`Base cases: \(a(1) = 2\) (0 and 1) and \(a(2) = 3\) (00, 01, 10).`,
      String.raw`Build up: \(a(3) = 5\), \(a(4) = 8\), \(a(5) = 13\), \(a(6) = 21\).`,
      'Those are Fibonacci numbers. Building up from the base cases (or memoizing) takes n steps, where plain ' +
        'recursion would take exponentially many calls.',
    ],
    answer: '21',
  },
  trap:
    'Base cases that don’t cover everything the recursion can reach. With `ways(n) = ways(n - 1) + ways(n - 2)` and ' +
    'only `ways(1) = 1`, calling `ways(2)` reaches `ways(0)`, which reaches `ways(-1)`, and never stops. Every value ' +
    'it can reach must stop somewhere: here `ways(0) = 1` (one way to climb nothing) and `ways(1) = 1`.',
}

// Bit manipulation

function popcount(x: number): number {
  return x.toString(2).replaceAll('0', '').length
}

function bitCount(random: RandomInt): TestQuestion {
  const x = random(1, 1023)
  const answer = popcount(x)
  return numberQuestion(
    'Bit manipulation',
    `How many 1 bits does ${x} have in binary?`,
    answer,
    `${x} = ${x.toString(2)} in binary, which has ${answer} ones.`,
  )
}

function clearLowest(random: RandomInt): TestQuestion {
  const x = random(2, 255)
  const kind = random(0, 1)
  const answer = kind === 0 ? x & (x - 1) : x & -x
  return numberQuestion(
    'Bit manipulation',
    kind === 0 ? `What is ${x} & (${x} − 1)?` : `What is ${x} & −${x} (two’s complement)?`,
    answer,
    kind === 0
      ? `${x} = ${x.toString(2)}; x & (x − 1) clears the lowest 1 bit, leaving ${answer.toString(2) || '0'} = ${answer}.`
      : `${x} = ${x.toString(2)}; x & −x keeps only the lowest 1 bit: ${answer.toString(2)} = ${answer}.`,
  )
}

const OPERATORS: { symbol: string; name: string; apply: (a: number, b: number) => number }[] = [
  { symbol: '&', name: 'AND keeps bits set in both', apply: (a, b) => a & b },
  { symbol: '|', name: 'OR keeps bits set in either', apply: (a, b) => a | b },
  { symbol: '^', name: 'XOR keeps bits set in exactly one', apply: (a, b) => a ^ b },
]

function bitwiseOperator(random: RandomInt): TestQuestion {
  const a = random(1, 63)
  const b = random(1, 63)
  const { symbol, name, apply } = pick(OPERATORS, random)
  const answer = apply(a, b)
  const width = Math.max(a, b).toString(2).length
  return numberQuestion(
    'Bit manipulation',
    `What is ${a} ${symbol} ${b}?`,
    answer,
    `${a} = ${a.toString(2).padStart(width, '0')} and ${b} = ${b.toString(2).padStart(width, '0')}. ${name}: ` +
      `${answer.toString(2).padStart(width, '0')} = ${answer}.`,
  )
}

function shifts(random: RandomInt): TestQuestion {
  const x = random(1, 300)
  const k = random(1, 4)
  if (random(0, 1) === 0 && x * 2 ** k < 5000) {
    const answer = x * 2 ** k
    return numberQuestion(
      'Bit manipulation',
      `What is ${x} << ${k}?`,
      answer,
      `Shifting left by ${k} multiplies by 2^{${k}}: ${x} · ${2 ** k} = ${answer}.`,
    )
  }
  const answer = x >> k
  return numberQuestion(
    'Bit manipulation',
    `What is ${x} >> ${k}?`,
    answer,
    `Shifting right by ${k} floor-divides by 2^{${k}}: ${x} // ${2 ** k} = ${answer}.`,
  )
}

function twosComplement(random: RandomInt): TestQuestion {
  const value = random(1, 128)
  const answer = 256 - value
  return numberQuestion(
    'Bit manipulation',
    `In 8-bit two’s complement, −${value} is stored as which unsigned value (0–255)?`,
    answer,
    `Two’s complement stores −x as 2^{8} − x = 256 − ${value} = ${answer} (binary ${answer.toString(2).padStart(8, '0')}).`,
  )
}

function xorSingle(random: RandomInt): TestQuestion {
  const pairs = Array.from({ length: random(2, 4) }, () => random(1, 30))
  const single = random(1, 30)
  const nums = shuffle([...pairs, ...pairs, single], random)
  const answer = nums.reduce((total, value) => total ^ value, 0)
  return numberQuestion(
    'Bit manipulation',
    `What is the XOR of all of [${nums.join(', ')}]?`,
    answer,
    `x ^ x = 0 and XOR is order-free, so the pairs cancel, leaving ${answer}. This finds the one unpaired number in O(n) time and O(1) space.`,
  )
}

export const BIT_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'For x > 0, x & (x − 1) == 0 is true exactly when',
    correct: 'x is a power of two',
    wrong: ['x is odd', 'x is even', 'x is prime'],
    explanation: 'x & (x − 1) clears the lowest 1 bit; nothing is left only if there was a single 1 bit.',
  },
  {
    prompt: 'What range does an 8-bit two’s complement integer hold?',
    correct: '−128 to 127',
    wrong: ['−127 to 127', '0 to 255', '−255 to 255'],
    explanation: 'The top bit has weight −128, so the most negative value has no positive partner.',
  },
  {
    prompt: 'Which identity is true for XOR?',
    correct: 'a ^ b ^ b == a',
    wrong: ['a ^ a == a', 'a ^ 0 == 0', 'a ^ b == a | b always'],
    explanation: 'XORing twice with the same value undoes it, which powers swap tricks and the single-number puzzle.',
  },
  {
    prompt: 'Looping a mask from 0 to 2^{n} − 1 is a common way to',
    correct: 'Enumerate every subset of n items',
    wrong: ['Sort n items', 'Count primes below n', 'Reverse a list'],
    explanation: 'Bit i of the mask says whether item i is in the subset.',
  },
]

export const BITS_LESSON: Lesson = {
  keyIdea: [
    String.raw`Integers are stored in binary: 13 is 1101, which is \(8 + 4 + 1\). ` +
      '`&` keeps the bits set in both numbers, `|` the bits set in either, and `^` (XOR) the bits set in exactly ' +
      String.raw`one. Shifting left by k multiplies by \(2^k\); shifting right divides by \(2^k\), rounding down.`,
    'Two tricks come up constantly: `x & (x - 1)` clears the lowest 1 bit, so for x > 0 it is 0 exactly when x is ' +
      'a power of two; `x & -x` keeps only the lowest 1 bit.',
    'XOR cancels: `x ^ x == 0` and `x ^ 0 == x`, in any order, so XOR-ing a list where every number appears twice ' +
      'except one leaves just that one. Negative numbers use two’s complement: flip all the bits of x and add 1 to ' +
      'get −x. Eight bits hold −128 to 127.',
  ],
  formulas: [
    String.raw`13 = 1101_2 = 8 + 4 + 1`,
    String.raw`x \mathbin{\texttt{<<}} k = x \cdot 2^k`,
    String.raw`x \mathbin{\texttt{>>}} k = \left\lfloor \frac{x}{2^k} \right\rfloor`,
    String.raw`-x = (\text{x with every bit flipped}) + 1`,
  ],
  example: {
    problem: 'What is `(45 & 27) | (45 ^ 27)`, and how many 1 bits does it have?',
    steps: [
      String.raw`Write both in binary with the same width: \(45 = 32 + 8 + 4 + 1\) is 101101, and ` +
        String.raw`\(27 = 16 + 8 + 2 + 1\) is 011011.`,
      'AND keeps bits set in both: 101101 & 011011 = 001001, which is 9.',
      'XOR keeps bits set in exactly one: 101101 ^ 011011 = 110110, which is 54.',
      'OR them: 001001 | 110110 = 111111, which is 63, with six 1 bits.',
      'Sanity check: “in both” or “in exactly one” is the same as “in at least one”, so this is just `45 | 27`, ' +
        'and 101101 | 011011 = 111111 = 63.',
    ],
    answer: '63, with six 1 bits',
  },
  trap:
    'Operator precedence with shifts. Arithmetic binds tighter than shifts, so `x << 1 + 1` is `x << 2`, not ' +
    '`(x << 1) + 1`; add parentheses. And right shifts of negative numbers round down: `-7 >> 1` is `-4`, not `-3`.',
}

/** The four Computer Science level 1 skills' question pools. */
export const PYTHON_POOL: QuestionPool = {
  generated: [rangeSum, comprehensionCount, negativeDivision, letterCount, sliceSum, squaresSum],
  written: PYTHON_CONCEPTS,
}

export const COMPLEXITY_POOL: QuestionPool = {
  generated: [snippetComplexity, pairCount, scalingTime, binarySearchSteps, recurrenceSolution],
  written: COMPLEXITY_CONCEPTS,
}

export const RECURSION_POOL: QuestionPool = {
  generated: [fibonacciValue, naiveCalls, hanoi, stairs, recursiveFormula, halvingDepth],
  written: RECURSION_CONCEPTS,
}

export const BITS_POOL: QuestionPool = {
  generated: [bitCount, clearLowest, bitwiseOperator, shifts, twosComplement, xorSingle],
  written: BIT_CONCEPTS,
}
