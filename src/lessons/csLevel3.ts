import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract, type Rational } from '../mentalMath/rational'
import { divide, fraction, num, numberQuestion, ONE, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import { shuffle, type QuestionPool, type TestQuestion, type WrittenChoice } from './tests'

/** Computer Science level 3: graph algorithms, dynamic programming, Monte Carlo, and numerical methods. */

type WeightedEdge = [number, number, number]

const LETTERS = 'ABCDEFGH'

/** A connected graph on `nodes` vertices: a random spanning tree plus a few extra edges, with weights. */
function connectedGraph(nodes: number, extra: number, maxWeight: number, random: RandomInt): WeightedEdge[] {
  const edges: WeightedEdge[] = []
  const order = shuffle(
    Array.from({ length: nodes }, (_, index) => index),
    random,
  )
  for (let index = 1; index < nodes; index++) {
    edges.push([order[random(0, index - 1)], order[index], random(1, maxWeight)])
  }
  const missing: [number, number][] = []
  for (let a = 0; a < nodes; a++) {
    for (let b = a + 1; b < nodes; b++) {
      if (!edges.some(([x, y]) => (x === a && y === b) || (x === b && y === a))) missing.push([a, b])
    }
  }
  for (const [a, b] of shuffle(missing, random).slice(0, extra)) edges.push([a, b, random(1, maxWeight)])
  return edges.map(([a, b, weight]) => [Math.min(a, b), Math.max(a, b), weight] as WeightedEdge).sort((x, y) => x[0] - y[0] || x[1] - y[1])
}

function edgeText(edges: WeightedEdge[], weighted: boolean): string {
  return edges.map(([a, b, weight]) => `${LETTERS[a]}–${LETTERS[b]}${weighted ? ` (${weight})` : ''}`).join(', ')
}

/** Shortest distances from `source` (Dijkstra; with unit weights it matches BFS). */
function shortestDistances(nodes: number, edges: WeightedEdge[], source: number): number[] {
  const distance = Array.from({ length: nodes }, () => Infinity)
  const done = Array.from({ length: nodes }, () => false)
  distance[source] = 0
  for (let step = 0; step < nodes; step++) {
    let closest = -1
    for (let node = 0; node < nodes; node++) if (!done[node] && (closest === -1 || distance[node] < distance[closest])) closest = node
    done[closest] = true
    for (const [a, b, weight] of edges) {
      if (a === closest && distance[a] + weight < distance[b]) distance[b] = distance[a] + weight
      if (b === closest && distance[b] + weight < distance[a]) distance[a] = distance[b] + weight
    }
  }
  return distance
}

// Graph algorithms

function bfsDistance(random: RandomInt): TestQuestion {
  const nodes = random(6, 8)
  const edges = connectedGraph(nodes, random(0, 2), 1, random)
  const distance = shortestDistances(nodes, edges, 0)
  const target = distance.indexOf(Math.max(...distance))
  return numberQuestion(
    'Graph algorithms',
    `An unweighted graph has edges ${edgeText(edges, false)}. How many edges are on the shortest path from A to ${LETTERS[target]}?`,
    distance[target],
    `BFS from A visits vertices in order of distance; ${LETTERS[target]} is first reached at distance ${distance[target]}.`,
  )
}

function dijkstraDistance(random: RandomInt): TestQuestion {
  const nodes = random(5, 6)
  const edges = connectedGraph(nodes, random(2, 3), 9, random)
  const distance = shortestDistances(nodes, edges, 0)
  const target = random(1, nodes - 1)
  return numberQuestion(
    'Graph algorithms',
    `A weighted graph has edges ${edgeText(edges, true)}. What is the shortest-path distance from A to ${LETTERS[target]}?`,
    distance[target],
    `Dijkstra settles vertices in order of distance from A: ${distance.map((value, node) => `${LETTERS[node]} ${value}`).join(', ')}. ` +
      `So A to ${LETTERS[target]} is ${distance[target]}.`,
  )
}

function topologicalOrders(random: RandomInt): TestQuestion {
  const nodes = random(4, 5)
  const order = shuffle(
    Array.from({ length: nodes }, (_, index) => index),
    random,
  )
  const edges: [number, number][] = []
  for (let i = 0; i < nodes; i++) {
    for (let j = i + 1; j < nodes; j++) if (random(0, 2) === 0) edges.push([order[i], order[j]])
  }
  if (edges.length === 0) edges.push([order[0], order[1]])
  const count = (placed: number[]): number => {
    if (placed.length === nodes) return 1
    let total = 0
    for (let node = 0; node < nodes; node++) {
      if (placed.includes(node)) continue
      if (edges.every(([from, to]) => to !== node || placed.includes(from))) total += count([...placed, node])
    }
    return total
  }
  const answer = count([])
  return numberQuestion(
    'Graph algorithms',
    `Tasks ${LETTERS.slice(0, nodes).split('').join(', ')} must respect ${edges.map(([from, to]) => `${LETTERS[from]} before ${LETTERS[to]}`).join(', ')}. ` +
      'How many valid orders (topological sorts) are there?',
    answer,
    `Repeatedly pick any task whose prerequisites are done, counting every branch: ${answer} orders.`,
  )
}

const RATE_CHOICES = [rational(9, 10), rational(4, 5), rational(5, 4), rational(3, 2), rational(5, 6), rational(6, 5)]
const CYCLE_PROFITS = [rational(1, 100), rational(1, 50), rational(1, 25), rational(1, 20), rational(1, 40)]

function arbitrageCycle(random: RandomInt): TestQuestion {
  // Pick two rates, then set the third so the cycle returns a small, realistic profit.
  const first = pick(RATE_CHOICES, random)
  const second = pick(RATE_CHOICES, random)
  const profit = pick(CYCLE_PROFITS, random)
  const third = divide(add(ONE, profit), multiply(first, second))
  const rates: Rational[] = [first, second, third]
  const product = add(ONE, profit)
  return numberQuestion(
    'Graph algorithms',
    `1 USD buys ${fraction(rates[0])} EUR, 1 EUR buys ${fraction(rates[1])} GBP, and 1 GBP buys ${fraction(rates[2])} USD. ` +
      'Going around the cycle once, what profit do you make per 1 USD?',
    profit,
    `Multiply the rates: ${rates.map(fraction).join(' · ')} = ${fraction(product)} USD back for each 1 USD, a profit of ${fraction(profit)}. ` +
      'Bellman–Ford finds such cycles as negative cycles in −log(rate) weights.',
  )
}

function minimumSpanningTree(random: RandomInt): TestQuestion {
  const nodes = random(4, 6)
  const edges = connectedGraph(nodes, random(2, 4), 9, random)
  const parent = Array.from({ length: nodes }, (_, index) => index)
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  let total = 0
  const chosen: string[] = []
  for (const [a, b, weight] of [...edges].sort((x, y) => x[2] - y[2])) {
    if (find(a) !== find(b)) {
      parent[find(a)] = find(b)
      total += weight
      chosen.push(`${LETTERS[a]}–${LETTERS[b]} (${weight})`)
    }
  }
  return numberQuestion(
    'Graph algorithms',
    `A weighted graph has edges ${edgeText(edges, true)}. What is the total weight of its minimum spanning tree?`,
    total,
    `Kruskal: take edges from lightest up, skipping any that close a cycle: ${chosen.join(', ')}. Total ${total}.`,
  )
}

export const GRAPH_ALGORITHM_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Dijkstra’s algorithm can give wrong answers when',
    correct: 'Some edge weights are negative',
    wrong: ['The graph has cycles', 'The graph is undirected', 'Weights are larger than 100'],
    explanation: 'It assumes a settled vertex can’t get cheaper later. Bellman–Ford handles negative weights and detects negative cycles.',
  },
  {
    prompt: 'Currency arbitrage detection with Bellman–Ford uses edge weights of',
    correct: '−log(rate), so a profitable cycle is a negative cycle',
    wrong: ['The rates themselves', '1/rate', 'rate − 1'],
    explanation: 'A product of rates above 1 means the sum of −log(rate) is below 0.',
  },
  {
    prompt: 'A topological sort exists exactly when the directed graph',
    correct: 'Has no cycles',
    wrong: ['Is connected', 'Has a vertex with no edges', 'Is a tree'],
    explanation: 'A cycle means some task must come before itself.',
  },
  {
    prompt: 'Dijkstra with a binary heap on V vertices and E edges runs in',
    correct: 'O((V + E) log V)',
    wrong: ['O(V + E)', 'O(V · E)', 'O(V^{3})'],
    explanation: 'Each edge may push into the heap, and heap operations cost O(log V). BFS alone is O(V + E).',
  },
]

export const GRAPH_ALGORITHM_LESSON: Lesson = {
  keyIdea: [
    String.raw`Pick the shortest-path algorithm by the edge weights. With no weights, BFS finds the fewest edges in ` +
      String.raw`\(O(V + E)\). With nonnegative weights, Dijkstra repeatedly settles the closest unsettled vertex ` +
      String.raw`using a heap, in \(O((V + E) \log V)\). With negative weights, use Bellman–Ford: relax every edge ` +
      String.raw`\(V - 1\) times, in \(O(VE)\).`,
    'Dijkstra is greedy: once a vertex is settled its distance is final. That is safe only if no edge can make a ' +
      'path shorter later, which is exactly what a negative edge does. Bellman–Ford also detects negative cycles: ' +
      'if a V-th round still improves a distance, a loop keeps getting cheaper.',
    'Two more patterns: a topological sort orders tasks so every prerequisite comes first, and exists exactly when ' +
      'the directed graph has no cycle. A minimum spanning tree connects every vertex at the least total weight; ' +
      'Kruskal adds edges from lightest up, skipping any that would close a cycle.',
  ],
  formulas: [
    String.raw`\text{relax}(u, v)\!: \ d[v] \leftarrow \min\big(d[v],\ d[u] + w(u, v)\big)`,
    String.raw`\text{Dijkstra} = O\big((V + E)\log V\big), \quad \text{Bellman–Ford} = O(VE)`,
    String.raw`\text{currency cycle profitable} \iff \sum -\ln(\text{rate}) < 0`,
  ],
  example: {
    problem:
      'Edges: A→B costs 2, A→C costs 3, and C→B costs −2. Run Dijkstra from A. What does it say the distance to B ' +
      'is, and what is the truth?',
    steps: [
      'Start with d(A) = 0 and settle A. Relax its edges: d(B) = 2 and d(C) = 3.',
      'The closest unsettled vertex is B at 2, so Dijkstra settles B and treats 2 as final.',
      'Next it settles C at 3 and relaxes C→B: 3 + (−2) = 1 is better than 2, but B is already settled, so ' +
        'Dijkstra never updates it. It reports 2.',
      'The real shortest path is A→C→B, costing 1. Bellman–Ford relaxes every edge V − 1 = 2 times regardless of ' +
        'order, so it finds 1.',
    ],
    answer: 'Dijkstra says 2; the true distance is 1, via A→C→B',
  },
  trap:
    'Using Dijkstra with negative weights. It may run without error and quietly return a wrong distance. Currency ' +
    'arbitrage turns rates into −ln(rate) weights, which are often negative, so it needs Bellman–Ford.',
}

// Dynamic programming

const COIN_SETS = [
  [1, 2, 5],
  [1, 3, 4],
  [2, 3, 7],
  [1, 5, 10],
  [3, 5],
]

function coinWays(random: RandomInt): TestQuestion {
  const coins = pick(COIN_SETS, random)
  const amount = random(5, 20)
  const ways = Array.from({ length: amount + 1 }, (_, index) => (index === 0 ? 1 : 0))
  for (const coin of coins) for (let value = coin; value <= amount; value++) ways[value] += ways[value - coin]
  return numberQuestion(
    'Dynamic programming',
    `With unlimited coins of ${coins.join(', ')}, in how many ways can you make ${amount}? (Order doesn’t matter.)`,
    ways[amount],
    `ways[0] = 1; for each coin c, for v from c up: ways[v] += ways[v − c]. Looping coins on the outside counts each combination once: ${ways[amount]}.`,
  )
}

function fewestCoins(random: RandomInt): TestQuestion {
  const coins = pick(COIN_SETS, random)
  const amount = random(6, 30)
  const best = Array.from({ length: amount + 1 }, (_, index) => (index === 0 ? 0 : Infinity))
  for (let value = 1; value <= amount; value++) {
    for (const coin of coins) if (coin <= value) best[value] = Math.min(best[value], best[value - coin] + 1)
  }
  const answer = Number.isFinite(best[amount]) ? best[amount] : -1
  return numberQuestion(
    'Dynamic programming',
    `What is the fewest coins of ${coins.join(', ')} that make ${amount}? (−1 if impossible.)`,
    answer,
    answer === -1
      ? `best[v] = min over coins of best[v − c] + 1, and nothing reaches ${amount}: −1.`
      : `best[v] = min over coins of best[v − c] + 1. best[${amount}] = ${answer}. (Greedy can fail: with 1, 3, 4, greedy makes 6 as 4 + 1 + 1.)`,
  )
}

const WORD_PAIRS: [string, string][] = [
  ['kitten', 'sitting'],
  ['flaw', 'lawn'],
  ['trade', 'tread'],
  ['hedge', 'ledger'],
  ['quant', 'quaint'],
  ['bid', 'ask'],
  ['option', 'potion'],
  ['spread', 'shred'],
]

function editDistance(random: RandomInt): TestQuestion {
  const [first, second] = pick(WORD_PAIRS, random)
  const table = Array.from({ length: first.length + 1 }, (_, i) => Array.from({ length: second.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)))
  for (let i = 1; i <= first.length; i++) {
    for (let j = 1; j <= second.length; j++) {
      table[i][j] =
        first[i - 1] === second[j - 1]
          ? table[i - 1][j - 1]
          : 1 + Math.min(table[i - 1][j], table[i][j - 1], table[i - 1][j - 1])
    }
  }
  const answer = table[first.length][second.length]
  return numberQuestion(
    'Dynamic programming',
    `What is the edit distance (insertions, deletions, substitutions) from "${first}" to "${second}"?`,
    answer,
    `Fill d[i][j] = d[i − 1][j − 1] if the letters match, else 1 + min(delete, insert, substitute). d[${first.length}][${second.length}] = ${answer}.`,
  )
}

function longestIncreasing(random: RandomInt): TestQuestion {
  const nums = Array.from({ length: random(7, 10) }, () => random(1, 20))
  const best = nums.map(() => 1)
  for (let i = 0; i < nums.length; i++) for (let j = 0; j < i; j++) if (nums[j] < nums[i]) best[i] = Math.max(best[i], best[j] + 1)
  const answer = Math.max(...best)
  return numberQuestion(
    'Dynamic programming',
    `What is the length of the longest strictly increasing subsequence of [${nums.join(', ')}]?`,
    answer,
    `L[i] = 1 + max L[j] over earlier j with nums[j] < nums[i]. The largest L is ${answer}. (Patience sorting does it in O(n log n).)`,
  )
}

function knapsack(random: RandomInt): TestQuestion {
  const items = Array.from({ length: 4 }, () => ({ weight: random(1, 6), value: random(2, 15) }))
  const capacity = random(6, 12)
  const best = Array.from({ length: capacity + 1 }, () => 0)
  for (const { weight, value } of items) for (let room = capacity; room >= weight; room--) best[room] = Math.max(best[room], best[room - weight] + value)
  return numberQuestion(
    'Dynamic programming',
    `Items (weight, value): ${items.map(({ weight, value }) => `(${weight}, ${value})`).join(', ')}. Each can be taken once. What is the most value fitting in capacity ${capacity}?`,
    best[capacity],
    `0/1 knapsack: for each item, for room from ${capacity} down, best[room] = max(best[room], best[room − w] + v). best[${capacity}] = ${best[capacity]}.`,
  )
}

function rollOrStop(random: RandomInt): TestQuestion {
  const rolls = random(2, 4)
  const sides = pick([6, 4], random)
  let value = rational(sides + 1, 2)
  for (let round = 2; round <= rolls; round++) {
    let total = rational(0)
    for (let face = 1; face <= sides; face++) {
      const keep = rational(face)
      total = add(total, keep.num * value.den > value.num * keep.den ? keep : value)
    }
    value = divide(total, rational(sides))
  }
  return numberQuestion(
    'Dynamic programming',
    `You may roll a fair ${sides}-sided die up to ${rolls} times and are paid the last roll you keep. Playing optimally, what is the game worth?`,
    value,
    `Work backward: with 1 roll left it’s worth ${fraction(rational(sides + 1, 2))}; with more, keep a roll only if it beats the value of continuing. ` +
      `With ${rolls} rolls the value is ${fraction(value)}.`,
  )
}

function maxSubarray(random: RandomInt): TestQuestion {
  const nums = Array.from({ length: random(6, 9) }, () => random(-8, 8))
  if (nums.every((value) => value < 0)) nums[0] = 3
  let best = -Infinity
  let current = 0
  for (const value of nums) {
    current = Math.max(value, current + value)
    best = Math.max(best, current)
  }
  return numberQuestion(
    'Dynamic programming',
    `What is the largest sum of a contiguous subarray of [${nums.map(num).join(', ')}]?`,
    best,
    `Kadane’s algorithm: best ending here = max(x, previous + x), tracking the overall best: ${best}.`,
  )
}

export const DP_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Dynamic programming applies when a problem has',
    correct: 'Overlapping subproblems and optimal substructure',
    wrong: ['A sorted input', 'No recursion', 'Only integer inputs'],
    explanation: 'Subproblems repeat (so caching helps), and the best answer is built from best answers to smaller pieces.',
  },
  {
    prompt: 'Making 6 from coins 1, 3, 4, greedy (largest coin first) uses',
    correct: '3 coins, but 2 coins (3 + 3) is optimal',
    wrong: ['2 coins, which is optimal', '6 coins', '1 coin'],
    explanation: 'Greedy is only safe for special coin systems; DP is always correct.',
  },
  {
    prompt: 'A bottom-up DP over i where row i only uses row i − 1 can cut memory to',
    correct: 'Two rows (or one, filled carefully)',
    wrong: ['Nothing; it needs the full table', 'O(1) always', 'Half the table'],
    explanation: 'Rolling arrays keep just what the next row needs, as in the 0/1 knapsack’s downward loop.',
  },
  {
    prompt: 'The optimal-stopping rule in “roll up to n times” games is to',
    correct: 'Stop when the current roll beats the expected value of continuing',
    wrong: ['Always roll the maximum number of times', 'Stop on any roll above average', 'Never stop early'],
    explanation: 'Backward induction: compare what you hold now with the value of the remaining game.',
  },
]

export const DP_LESSON: Lesson = {
  keyIdea: [
    'Dynamic programming solves a problem whose answer is built from answers to smaller versions of itself ' +
      '(optimal substructure), where the same smaller versions come up again and again (overlapping subproblems). ' +
      'Solve each one once and store it, and an exponential recursion becomes polynomial.',
    'Every DP comes down to three choices: the state (what a subproblem is, like “paths to cell (i, j)”), the ' +
      'transition (how a state is built from smaller ones), and the base cases. Fill a table bottom-up in an order ' +
      'where everything a state needs is already done, or recurse top-down with `functools.cache`.',
    'Time is the number of states times the work per state. If a row only uses the row before it, keep just two ' +
      'rows and cut memory from O(n·m) to O(m). Greedy shortcuts are tempting but often wrong; DP checks every ' +
      'option.',
  ],
  formulas: [
    String.raw`\text{time} = \#\text{states} \times \text{work per state}`,
    String.raw`\text{paths}(i, j) = \text{paths}(i - 1, j) + \text{paths}(i, j - 1)`,
    String.raw`\text{paths}(i, j) = 0 \ \text{ if cell } (i, j) \text{ is blocked}`,
  ],
  example: {
    problem:
      'A robot walks a 3 × 3 grid of cells from the top-left to the bottom-right, moving only right or down. The ' +
      'center cell is blocked. How many routes are there?',
    steps: [
      'State: the number of routes to cell (row, column). Transition: you arrive from above or from the left, so ' +
        'add those two counts. A blocked cell has 0.',
      'Base cases: every cell in the top row and left column has 1 route, since you can only come straight along ' +
        'the edge.',
      'Row 2: (2, 1) has 1. The center (2, 2) is blocked: 0. (2, 3) gets 1 from above + 0 from the left = 1.',
      'Row 3: (3, 1) has 1. (3, 2) gets 0 from above + 1 from the left = 1. (3, 3) gets 1 + 1 = 2.',
      String.raw`Check: without the block there would be \(\binom{4}{2} = 6\) routes, and the 4 through the center ` +
        'are gone.',
    ],
    answer: '2 routes',
  },
  trap:
    'Writing the recursion without storing results. Plain recursive Fibonacci recomputes the same values ' +
    'exponentially many times; adding `@functools.cache` (or a table) makes it O(n). If your DP is slow, count the ' +
    'states and check you visit each only once.',
}

// Monte Carlo & NumPy

const SQUARE_COUNTS = [100, 400, 900, 2500, 10000, 40000, 1000000]

function monteCarloError(random: RandomInt): TestQuestion {
  const paths = pick(SQUARE_COUNTS, random)
  const sigma = random(2, 40)
  const answer = rational(sigma, Math.sqrt(paths))
  return numberQuestion(
    'Monte Carlo & NumPy',
    `A Monte Carlo option price averages ${paths.toLocaleString('en-US')} independent payoffs with standard deviation ${sigma}. What is the standard error of the price?`,
    answer,
    `SE = σ/√N = ${sigma}/${Math.sqrt(paths)} = ${fraction(answer)}. Error shrinks only like 1/√N.`,
  )
}

function pathsNeeded(random: RandomInt): TestQuestion {
  const sigma = random(1, 10)
  const target = pick([rational(1, 4), rational(1, 2), rational(1, 5)], random)
  const ratio = divide(rational(sigma), target)
  const answer = multiply(ratio, ratio)
  return numberQuestion(
    'Monte Carlo & NumPy',
    `Payoffs have standard deviation ${sigma}. How many paths make the Monte Carlo standard error ${fraction(target)}?`,
    answer,
    `Solve σ/√N = ${fraction(target)}: √N = ${sigma}/${fraction(target)} = ${fraction(ratio)}, so N = ${fraction(answer)}.`,
  )
}

function estimatePi(random: RandomInt): TestQuestion {
  // Small totals keep the estimate a fraction you can simplify by hand.
  const total = pick([200, 500, 1000], random)
  const inside = Math.round((total * random(7800, 7900)) / 10000)
  const answer = rational(4 * inside, total)
  return numberQuestion(
    'Monte Carlo & NumPy',
    `${inside.toLocaleString('en-US')} of ${total.toLocaleString('en-US')} random points in the unit square land inside the quarter circle x^{2} + y^{2} ≤ 1. What is the estimate of π?`,
    answer,
    `The quarter circle has area π/4, so π ≈ 4 · ${inside}/${total} = ${fraction(answer)}.`,
  )
}

function broadcastSize(random: RandomInt): TestQuestion {
  const kind = random(0, 2)
  if (kind === 0) {
    const rows = random(2, 9)
    const columns = random(2, 9)
    return numberQuestion(
      'Monte Carlo & NumPy',
      `What is (np.ones((${rows}, 1)) + np.ones((1, ${columns}))).size?`,
      rows * columns,
      `Broadcasting stretches both to shape (${rows}, ${columns}), so the result has ${rows * columns} elements.`,
    )
  }
  if (kind === 1) {
    const start = random(0, 10)
    const step = random(2, 5)
    const stop = start + step * random(3, 20) + random(0, step - 1)
    const answer = Math.ceil((stop - start) / step)
    return numberQuestion(
      'Monte Carlo & NumPy',
      `What is np.arange(${start}, ${stop}, ${step}).size?`,
      answer,
      `It runs ${start}, ${start + step}, … below ${stop}: ⌈(${stop} − ${start})/${step}⌉ = ${answer} values.`,
    )
  }
  const values = Array.from({ length: random(5, 10) }, () => random(1, 20))
  const cut = random(5, 15)
  const answer = rational(values.filter((value) => value > cut).length, values.length)
  return numberQuestion(
    'Monte Carlo & NumPy',
    `arr = np.array([${values.join(', ')}]). What is (arr > ${cut}).mean()?`,
    answer,
    `The comparison gives True/False; their mean is the share of values above ${cut}: ${fraction(answer)}.`,
  )
}

function controlVariate(random: RandomInt): TestQuestion {
  const rho = pick([rational(1, 2), rational(3, 5), rational(4, 5), rational(9, 10), rational(-4, 5)], random)
  const answer = subtract(ONE, multiply(rho, rho))
  return numberQuestion(
    'Monte Carlo & NumPy',
    `A control variate has correlation ${fraction(rho)} with the payoff. With the best coefficient, what fraction of the original variance remains?`,
    answer,
    `The optimal control variate leaves Var · (1 − ρ^{2}) = 1 − (${fraction(rho)})^{2} = ${fraction(answer)} of the variance.`,
  )
}

export const MONTE_CARLO_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'NumPy’s vectorized operations are fast mainly because',
    correct: 'The loops run in compiled C over contiguous arrays',
    wrong: ['They use more threads automatically', 'They skip elements', 'Python loops are interpreted lazily'],
    explanation: 'One call replaces millions of interpreted Python steps, and contiguous memory is cache-friendly.',
  },
  {
    prompt: 'Antithetic variates reduce Monte Carlo variance by',
    correct: 'Pairing each draw Z with −Z',
    wrong: ['Using fewer paths', 'Discarding outliers', 'Sorting the draws'],
    explanation: 'For monotone payoffs the pair’s results are negatively correlated, so their average varies less.',
  },
  {
    prompt: 'Setting a random seed (e.g. np.random.default_rng(42)) makes a simulation',
    correct: 'Reproducible: the same draws every run',
    wrong: ['More accurate', 'Truly random', 'Faster'],
    explanation: 'Pseudo-random generators are deterministic given the seed, which helps debugging and comparisons.',
  },
  {
    prompt: 'Broadcasting arrays of shapes (3, 1) and (4,) gives shape',
    correct: '(3, 4)',
    wrong: ['(3, 1)', '(4,)', 'An error'],
    explanation: 'Shapes align from the right: (4,) acts like (1, 4), and size-1 axes stretch.',
  },
]

export const MONTE_CARLO_LESSON: Lesson = {
  keyIdea: [
    'Monte Carlo estimates an expectation by simulating many independent outcomes and averaging. It handles ' +
      'problems with no clean formula, such as path-dependent options, but the error shrinks only like one over the ' +
      'square root of the number of samples: 100 times the paths for one more correct digit.',
    'Always report the standard error, the sample standard deviation over √N, so a reader knows how far to trust ' +
      'the estimate. To shrink it without more paths, use variance reduction: antithetic variates pair each draw ' +
      'with its mirror image, and control variates subtract a correlated quantity whose mean you know.',
    'Write it vectorized in NumPy: generate every draw in one array and compute with whole-array operations, which ' +
      'run in compiled code instead of a slow Python loop. Use `np.random.default_rng(seed)` so a run can be ' +
      'repeated exactly.',
  ],
  formulas: [
    String.raw`\hat\mu = \frac{1}{N}\sum_{i=1}^{N} f(X_i)`,
    String.raw`\text{SE} = \frac{s}{\sqrt{N}}`,
    String.raw`\text{SE of a proportion} = \sqrt{\frac{p(1 - p)}{N}}`,
  ],
  example: {
    problem:
      'Estimate the chance that two dice sum to at least 10 with 100,000 simulated rolls. Write it in vectorized ' +
      'NumPy, and say how close to the truth the estimate should land.',
    steps: [
      'Draw every roll at once: `rng = np.random.default_rng(0)`, then `rolls = rng.integers(1, 7, size=(100_000, 2))`. ' +
        'The upper bound 7 is excluded, so the faces are 1 to 6.',
      'Sum each row and compare: `hits = rolls.sum(axis=1) >= 10` is an array of True/False, and `hits.mean()` is ' +
        'the share of Trues.',
      String.raw`The exact answer is \(\tfrac{6}{36} = \tfrac{1}{6} \approx 0.167\) (six ways: 4+6, 5+5, 6+4, ` +
        '5+6, 6+5, 6+6).',
      String.raw`The standard error is \(\sqrt{\dfrac{p(1 - p)}{N}} = \sqrt{\dfrac{0.139}{100{,}000}} \approx 0.0012\), ` +
        'so about 95% of runs land within 0.0024 of 1/6.',
    ],
    answer: String.raw`About 0.167, within roughly ±0.002`,
  },
  trap:
    'Looping in Python over each path. A `for` loop of 100,000 iterations calling small functions can be 50 to 100 ' +
    'times slower than the same math on whole arrays. Generate all draws as one array and let NumPy do the loop.',
}

// Numerical methods

function bisectionSteps(random: RandomInt): TestQuestion {
  const width = pick([1, 2, 4, 8, 10], random)
  const tolerance = pick([rational(1, 100), rational(1, 1000), rational(1, 10), rational(1, 1000000)], random)
  let steps = 0
  let current = rational(width)
  while (current.num * tolerance.den > tolerance.num * current.den) {
    current = divide(current, rational(2))
    steps++
  }
  return numberQuestion(
    'Numerical methods',
    `Bisection starts on an interval of width ${width}. How many halvings until the width is at most ${fraction(tolerance)}?`,
    steps,
    `Width after k steps is ${width}/2^{k}; the first k with ${width}/2^{k} ≤ ${fraction(tolerance)} is ${steps}.`,
  )
}

function newtonSquareRoot(random: RandomInt): TestQuestion {
  const c = random(2, 50)
  const start = random(1, 8)
  const answer = divide(add(rational(start), rational(c, start)), rational(2))
  return numberQuestion(
    'Numerical methods',
    `Newton’s method for f(x) = x^{2} − ${c} starts at x₀ = ${start}. What is x₁?`,
    answer,
    `x₁ = x₀ − f(x₀)/f′(x₀) = (x₀ + ${c}/x₀)/2 = (${start} + ${fraction(rational(c, start))})/2 = ${fraction(answer)}.`,
  )
}

function newtonCubic(random: RandomInt): TestQuestion {
  const c = random(2, 30)
  const start = random(1, 4)
  const step = rational(start ** 3 - c, 3 * start * start)
  const answer = subtract(rational(start), step)
  return numberQuestion(
    'Numerical methods',
    `Newton’s method for f(x) = x^{3} − ${c} starts at x₀ = ${start}. What is x₁?`,
    answer,
    `x₁ = x₀ − (x₀^{3} − ${c})/(3x₀^{2}) = ${start} − (${num(start ** 3 - c)})/${3 * start * start} = ${fraction(answer)}.`,
  )
}

function trapezoid(random: RandomInt): TestQuestion {
  const end = random(1, 4)
  const pieces = random(1, 4)
  const h = rational(end, pieces)
  let total = rational(0)
  for (let index = 0; index <= pieces; index++) {
    const x = multiply(h, rational(index))
    const weight = index === 0 || index === pieces ? rational(1, 2) : ONE
    total = add(total, multiply(weight, multiply(x, x)))
  }
  const answer = multiply(h, total)
  return numberQuestion(
    'Numerical methods',
    `Estimate ∫₀^{${end}} x^{2} dx with the trapezoid rule using ${pieces} equal ${pieces === 1 ? 'piece' : 'pieces'}.`,
    answer,
    `h = ${fraction(h)}; h · (f(0)/2 + f(x₁) + … + f(${end})/2) = ${fraction(answer)}. (The exact value is ${fraction(rational(end ** 3, 3))}; trapezoids overestimate convex curves.)`,
  )
}

function eulerSteps(random: RandomInt): TestQuestion {
  const rate = pick([rational(1, 2), rational(-1, 2), rational(1), rational(2), rational(-1, 4)], random)
  const h = pick([rational(1, 2), rational(1, 4), rational(1, 10)], random)
  // With step 1/10, cubing factors like 39/40 gets unwieldy, so stop at two steps.
  const steps = random(1, h.den === 10 ? 2 : 3)
  const factor = add(ONE, multiply(rate, h))
  // "2" for whole positive rates, "(−1/2)" otherwise.
  const rateText = rate.den === 1 && rate.num > 0 ? String(rate.num) : `(${fraction(rate)})`
  let answer = rational(1)
  for (let index = 0; index < steps; index++) answer = multiply(answer, factor)
  return numberQuestion(
    'Numerical methods',
    `Euler’s method for y′ = ${rateText}y, y(0) = 1, with step ${fraction(h)}: what is y after ${steps} ${steps === 1 ? 'step' : 'steps'}?`,
    answer,
    `Each step multiplies by 1 + ${rateText} · ${fraction(h)} = ${fraction(factor)}, so y = (${fraction(factor)})^{${steps}} = ${fraction(answer)}.`,
  )
}

export const NUMERICAL_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'In Python, 0.1 + 0.2 == 0.3 is',
    correct: 'False, because 0.1 and 0.2 aren’t exact in binary',
    wrong: ['True', 'An error', 'True only in NumPy'],
    explanation: 'The sum is 0.30000000000000004; compare floats with a tolerance like math.isclose.',
  },
  {
    prompt: 'Near a simple root, Newton’s method converges',
    correct: 'Quadratically: correct digits roughly double each step',
    wrong: ['Linearly, gaining a fixed digit per step', 'Never', 'In exactly one step'],
    explanation: 'Bisection gains one bit per step; Newton is much faster but needs a derivative and a good start.',
  },
  {
    prompt: 'Backing out implied volatility from an option price with Newton’s method uses which derivative?',
    correct: 'Vega, ∂(price)/∂σ',
    wrong: ['Delta', 'Gamma', 'Theta'],
    explanation: 'σ_{new} = σ − (model price − market price)/vega; vega is positive, so it’s well behaved.',
  },
  {
    prompt: 'Subtracting two nearly equal floating-point numbers causes',
    correct: 'Catastrophic cancellation: most significant digits are lost',
    wrong: ['Overflow', 'An exact result', 'A rounding error of at most one unit'],
    explanation: 'The leading digits cancel, leaving mostly rounding noise; rearranging formulas avoids it.',
  },
]

/** The four Computer Science level 3 skills' question pools. */
export const NUMERICAL_LESSON: Lesson = {
  keyIdea: [
    'Computers store real numbers as binary floating point, with about 16 significant digits. Most decimals, like ' +
      '0.1, aren’t exact, so `0.1 + 0.2 == 0.3` is False: compare with a tolerance, as in `math.isclose`. ' +
      'Subtracting two nearly equal numbers wipes out their shared digits and leaves mostly rounding error.',
    String.raw`To solve \(f(x) = 0\), bisection halves a bracketing interval each step: slow but certain. Newton’s ` +
      String.raw`method follows the tangent line, \(x \leftarrow x - f(x)/f'(x)\), and near a simple root roughly ` +
      'doubles the correct digits each step, but it can diverge from a bad start. Backing out implied volatility ' +
      'is Newton with vega as the derivative.',
    String.raw`For integrals and ODEs, the error depends on the step size \(h\). The trapezoid rule’s error falls ` +
      String.raw`like \(h^2\), Simpson’s rule like \(h^4\), and Euler’s method for ODEs only like \(h\). Halving ` +
      'the step pays off far more for higher-order methods.',
  ],
  formulas: [
    String.raw`x_{n+1} = x_n - \frac{f(x_n)}{f'(x_n)}`,
    String.raw`\int_a^b f \approx \frac{h}{2}\big(f_0 + 2f_1 + \cdots + 2f_{n-1} + f_n\big)`,
    String.raw`\int_a^b f \approx \frac{h}{3}\big(f_0 + 4f_1 + 2f_2 + 4f_3 + \cdots + f_n\big)`,
  ],
  example: {
    problem:
      String.raw`Estimate \(\int_0^2 x^3\,dx\) with two pieces (\(h = 1\)), once with the trapezoid rule and once ` +
      'with Simpson’s rule. Compare with the exact value.',
    steps: [
      String.raw`Exact: \(\Big[\tfrac{x^4}{4}\Big]_0^2 = 4\).`,
      String.raw`The points are \(x = 0, 1, 2\), with \(f = 0, 1, 8\).`,
      String.raw`Trapezoid: \(\tfrac{1}{2}(0 + 2 \cdot 1 + 8) = 5\), an error of 1. The straight chords overshoot a ` +
        'curve that bends upward.',
      String.raw`Simpson: \(\tfrac{1}{3}(0 + 4 \cdot 1 + 8) = 4\), exactly right. Simpson fits a parabola through ` +
        'each pair of pieces, and its error happens to cancel for cubics too.',
      String.raw`With twice as many pieces the trapezoid error would drop to about \(\tfrac{1}{4}\), while ` +
        String.raw`Simpson’s would drop to about \(\tfrac{1}{16}\) on curves where it isn’t already exact.`,
    ],
    answer: 'Trapezoid gives 5, Simpson gives exactly 4',
  },
  trap:
    'Testing floats for exact equality. `if price == 0.3` can fail on a price that prints as 0.3. Compare with a ' +
    'tolerance, or keep money in integer cents (or `Decimal`) so arithmetic stays exact.',
}

export const GRAPH_ALGORITHMS_POOL: QuestionPool = {
  generated: [bfsDistance, dijkstraDistance, topologicalOrders, arbitrageCycle, minimumSpanningTree],
  written: GRAPH_ALGORITHM_CONCEPTS,
}

export const DP_POOL: QuestionPool = {
  generated: [coinWays, fewestCoins, editDistance, longestIncreasing, knapsack, rollOrStop, maxSubarray],
  written: DP_CONCEPTS,
}

export const MONTE_CARLO_POOL: QuestionPool = {
  generated: [monteCarloError, pathsNeeded, estimatePi, broadcastSize, controlVariate],
  written: MONTE_CARLO_CONCEPTS,
}

export const NUMERICAL_POOL: QuestionPool = {
  generated: [bisectionSteps, newtonSquareRoot, newtonCubic, trapezoid, eulerSteps],
  written: NUMERICAL_CONCEPTS,
}
