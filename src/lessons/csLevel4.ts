import type { RandomInt } from '../mentalMath/questions'
import { add, multiply, rational, subtract } from '../mentalMath/rational'
import { choose, divide, fraction, numberQuestion, ONE, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import { shuffle, type QuestionPool, type TestQuestion, type WrittenChoice } from './tests'

/** Computer Science level 4: concurrency, low latency, matching engines, and market data pipelines. */

// Concurrency & threading

function amdahl(random: RandomInt): TestQuestion {
  const parallel = pick([rational(1, 2), rational(3, 4), rational(4, 5), rational(9, 10), rational(19, 20)], random)
  const cores = pick([2, 4, 8, 16], random)
  const answer = divide(ONE, add(subtract(ONE, parallel), divide(parallel, rational(cores))))
  return numberQuestion(
    'Concurrency & threading',
    `${fraction(parallel)} of a backtest’s work parallelizes perfectly; the rest is serial. What speedup do ${cores} cores give (Amdahl’s law)?`,
    answer,
    `Speedup = 1/((1 − p) + p/N) = 1/(${fraction(subtract(ONE, parallel))} + ${fraction(parallel)}/${cores}) = ${fraction(answer)}. ` +
      `The serial part caps it at ${fraction(divide(ONE, subtract(ONE, parallel)))} however many cores you add.`,
  )
}

function pipelineThroughput(random: RandomInt): TestQuestion {
  const stages = Array.from({ length: random(3, 4) }, () => pick([1, 2, 4, 5, 8, 10], random))
  const slowest = Math.max(...stages)
  const answer = 1000 / slowest
  return numberQuestion(
    'Concurrency & threading',
    `A pipeline runs stages on separate threads taking ${stages.join(', ')} µs per message. In steady state, how many thousand messages per second can it handle?`,
    answer,
    `Throughput is set by the slowest stage, ${slowest} µs: 1,000,000/${slowest} messages a second = ${answer} thousand. Latency per message is the sum, ${stages.reduce((a, b) => a + b, 0)} µs.`,
  )
}

function ringBufferSlot(random: RandomInt): TestQuestion {
  const capacity = 2 ** random(3, 10)
  const sequence = random(capacity + 1, 50000)
  const answer = sequence & (capacity - 1)
  return numberQuestion(
    'Concurrency & threading',
    `A lock-free ring buffer has ${capacity} slots (a power of two). Which slot holds sequence number ${sequence}?`,
    answer,
    `slot = sequence mod ${capacity}, computed as sequence & ${capacity - 1} with no division: ${answer}.`,
  )
}

function threadPoolTime(random: RandomInt): TestQuestion {
  const tasks = random(5, 40)
  const threads = random(2, 8)
  const duration = random(1, 20)
  const rounds = Math.ceil(tasks / threads)
  const answer = rounds * duration
  return numberQuestion(
    'Concurrency & threading',
    `${tasks} independent tasks of ${duration} ms each run on a pool of ${threads} threads. How many ms until all finish?`,
    answer,
    `They run in ⌈${tasks}/${threads}⌉ = ${rounds} waves of ${duration} ms: ${answer} ms.`,
  )
}

function interleavings(random: RandomInt): TestQuestion {
  const first = random(1, 6)
  const second = random(1, 6)
  const answer = choose(first + second, first)
  return numberQuestion(
    'Concurrency & threading',
    `Thread A runs ${first} atomic ${first === 1 ? 'step' : 'steps'} and thread B runs ${second}, each in its own order. How many interleavings are possible?`,
    answer,
    `Choose which ${first} of the ${first + second} time slots belong to A: ${first + second} choose ${first} = ${answer}. Testing every one is why races are hard to find.`,
  )
}

function littlesLaw(random: RandomInt): TestQuestion {
  const rate = random(1, 50) * 1000
  const wait = pick([rational(1, 1000), rational(1, 500), rational(1, 100), rational(1, 20)], random)
  const answer = multiply(rational(rate), wait)
  return numberQuestion(
    'Concurrency & threading',
    `Orders arrive at ${rate.toLocaleString('en-US')} per second and each spends ${fraction(wait)} s in a queue on average. How many are in the queue on average?`,
    answer,
    `Little’s law: L = λW = ${rate} · ${fraction(wait)} = ${fraction(answer)}.`,
  )
}

export const CONCURRENCY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Two threads run x += 1 a million times each on a shared x with no lock. Afterward x is',
    correct: 'Possibly less than 2,000,000',
    wrong: ['Exactly 2,000,000', 'Exactly 1,000,000', 'Always more than 2,000,000'],
    explanation: 'x += 1 is read, add, write; two threads can read the same value and one update is lost.',
  },
  {
    prompt: 'A reliable way to prevent deadlock with several locks is to',
    correct: 'Always acquire locks in the same global order',
    wrong: ['Use more locks', 'Release locks in random order', 'Make every lock reentrant'],
    explanation: 'Deadlock needs a cycle of threads each waiting on the next; a fixed order makes cycles impossible.',
  },
  {
    prompt: 'CPython’s global interpreter lock (GIL) means',
    correct: 'Only one thread runs Python bytecode at a time',
    wrong: ['Threads can’t share memory', 'Processes can’t run in parallel', 'I/O can’t overlap'],
    explanation: 'Threads still help for I/O; CPU-bound Python code uses multiprocessing or native code instead.',
  },
  {
    prompt: 'False sharing slows multithreaded code when',
    correct: 'Threads write different variables that sit on the same cache line',
    wrong: ['Two threads read the same variable', 'A lock is never released', 'Threads use different CPUs'],
    explanation: 'The cache line ping-pongs between cores; padding hot variables to separate lines fixes it.',
  },
]

export const CONCURRENCY_LESSON: Lesson = {
  keyIdea: [
    'Threads share memory, so two of them updating the same value can interleave and lose work: `x += 1` is a read, ' +
      'an add, and a write, and another thread can slip in between. Protect shared state with a lock, use atomic ' +
      'operations, or better, don’t share it: hand messages from one thread to the next through a queue.',
    'Locks bring deadlock: thread 1 holds lock A and waits for B while thread 2 holds B and waits for A. Always ' +
      'taking locks in one global order prevents it. In CPython the GIL lets only one thread run Python code at a ' +
      'time, so threads help with waiting on I/O and processes help with CPU-heavy work.',
    'Measure a pipeline two ways. Throughput is set by its slowest stage; latency is the sum of all stages. When ' +
      'items arrive faster than a stage drains them, a queue builds up, and Little’s law ties its average length ' +
      String.raw`to the arrival rate and the wait: \(L = \lambda W\). Amdahl’s law caps speedup by the part that ` +
      'can’t run in parallel.',
  ],
  formulas: [
    String.raw`\text{backlog growth} = (\text{arrival rate} - \text{service rate}) \times \text{time}`,
    String.raw`L = \lambda W`,
    String.raw`\text{speedup} = \frac{1}{(1 - p) + p/N}`,
  ],
  example: {
    problem:
      'A strategy thread hands log messages to a logger thread through a queue. In a burst, the strategy produces ' +
      '200,000 messages a second for 50 ms; the logger writes 100,000 a second. How many slots does the queue need ' +
      'so the strategy never blocks, and how long after the burst until it is empty?',
    steps: [
      'During the burst, 200,000 × 0.05 = 10,000 messages arrive and the logger clears 100,000 × 0.05 = 5,000.',
      'So the backlog peaks at 10,000 − 5,000 = 5,000 messages, right as the burst ends. The queue needs at least ' +
        '5,000 slots; round up to a power of two, 8,192, so a ring buffer can index with a bit mask.',
      'After the burst, nothing new arrives (at burst rates), and the logger drains 5,000 messages at 100,000 a ' +
        'second: 50 ms.',
      'If the queue were smaller, the strategy would block on a full queue, or messages would be dropped. Decide ' +
        'which in advance; never let logging slow down trading.',
    ],
    answer: 'At least 5,000 slots (8,192 in practice); it drains 50 ms after the burst',
  },
  trap:
    'Assuming more threads means more speed. A shared lock or a serial stage caps throughput no matter how many ' +
    'threads you add, and in CPython the GIL keeps CPU-bound Python threads from running in parallel at all. Find ' +
    'the bottleneck stage first.',
}

// Memory & low latency

function cacheLines(random: RandomInt): TestQuestion {
  const count = random(10, 2000)
  const size = pick([4, 8], random)
  const answer = Math.ceil((count * size) / 64)
  return numberQuestion(
    'Memory & low latency',
    `How many 64-byte cache lines does a contiguous array of ${count} ${size === 8 ? 'doubles (8 bytes each)' : 'ints (4 bytes each)'} span, starting at a line boundary?`,
    answer,
    `${count} · ${size} = ${count * size} bytes; ⌈${count * size}/64⌉ = ${answer} lines. Scanning it sequentially lets the prefetcher stream them.`,
  )
}

const FIELDS: { name: string; size: number }[] = [
  { name: 'char', size: 1 },
  { name: 'short', size: 2 },
  { name: 'int', size: 4 },
  { name: 'double', size: 8 },
]

function structSize(random: RandomInt): TestQuestion {
  const fields = Array.from({ length: random(3, 4) }, () => pick(FIELDS, random))
  let offset = 0
  for (const field of fields) offset = Math.ceil(offset / field.size) * field.size + field.size
  const alignment = Math.max(...fields.map((field) => field.size))
  const answer = Math.ceil(offset / alignment) * alignment
  return numberQuestion(
    'Memory & low latency',
    `On a typical 64-bit compiler, what is sizeof(struct { ${fields.map((field, index) => `${field.name} f${index};`).join(' ')} })?`,
    answer,
    `Each field starts at a multiple of its own size, and the total rounds up to the largest alignment (${alignment}): ${answer} bytes. ` +
      'Ordering fields largest first minimizes padding.',
  )
}

function cyclesInTime(random: RandomInt): TestQuestion {
  const gigahertz = random(2, 5)
  const nanoseconds = pick([10, 50, 100, 250, 500, 800], random)
  const answer = gigahertz * nanoseconds
  return numberQuestion(
    'Memory & low latency',
    `A ${gigahertz} GHz core runs how many clock cycles in ${nanoseconds} ns? (A main-memory access takes about 100 ns.)`,
    answer,
    `${gigahertz} GHz is ${gigahertz} cycles per ns: ${gigahertz} · ${nanoseconds} = ${answer}. One cache miss to memory costs hundreds of cycles.`,
  )
}

function fiberLatency(random: RandomInt): TestQuestion {
  const distance = random(2, 30) * 100
  const microwave = random(0, 1) === 0
  const speed = microwave ? 300 : 200
  const answer = rational(distance, speed)
  return numberQuestion(
    'Memory & low latency',
    `Signals travel about ${speed} km per ms ${microwave ? 'through air (microwave towers)' : 'in optical fiber'}. What is the one-way latency in ms over ${distance.toLocaleString('en-US')} km?`,
    answer,
    `${distance} km ÷ ${speed} km/ms = ${fraction(answer)} ms. Air is about 1.5 times faster than fiber, which is why firms built microwave links between exchanges.`,
  )
}

function branchMisses(random: RandomInt): TestQuestion {
  const branches = 1000
  const missRate = pick([rational(1, 100), rational(1, 50), rational(1, 20), rational(1, 10)], random)
  const penalty = random(10, 20)
  const answer = multiply(multiply(rational(branches), missRate), rational(penalty))
  return numberQuestion(
    'Memory & low latency',
    `A loop runs ${branches.toLocaleString('en-US')} branches; ${fraction(missRate)} are mispredicted, each costing ${penalty} cycles. How many cycles are lost?`,
    answer,
    `${branches} · ${fraction(missRate)} = ${fraction(multiply(rational(branches), missRate))} misses × ${penalty} cycles = ${fraction(answer)}. Branchless code or sorted data avoids them.`,
  )
}

export const LOW_LATENCY_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Trading systems avoid heap allocation on the hot path mainly because',
    correct: 'Allocators and garbage collectors add unpredictable pauses',
    wrong: ['Heap memory is slower to read', 'It uses too much disk', 'Compilers forbid it'],
    explanation: 'Pre-allocated pools and object reuse keep latency steady, especially at the tail (p99).',
  },
  {
    prompt: 'Roughly order these latencies from fastest to slowest:',
    correct: 'L1 cache < main memory < SSD read < cross-country network',
    wrong: [
      'Main memory < L1 cache < network < SSD read',
      'SSD read < L1 cache < main memory < network',
      'They’re all within a factor of 10',
    ],
    explanation: 'About 1 ns, 100 ns, 100 µs, and tens of ms: each step is orders of magnitude.',
  },
  {
    prompt: 'Iterating over an array of structs to read one field from each is often slower than',
    correct: 'A struct of arrays, with that field stored contiguously',
    wrong: ['A linked list of structs', 'A hash map of structs', 'Copying each struct first'],
    explanation: 'Contiguous values of one field fill every cache line with useful data.',
  },
  {
    prompt: 'Kernel bypass networking (e.g. DPDK, Solarflare) reduces latency by',
    correct: 'Letting the application read the network card directly, skipping system calls',
    wrong: ['Compressing packets', 'Using TCP instead of UDP', 'Running the kernel faster'],
    explanation: 'Each system call and copy through the kernel costs microseconds that trading can’t spare.',
  },
]

export const LOW_LATENCY_LESSON: Lesson = {
  keyIdea: [
    'The CPU is far faster than memory. An L1 cache hit takes about 1 ns, main memory about 100 ns, which is ' +
      'hundreds of clock cycles of waiting. Memory moves in 64-byte cache lines, so data laid out contiguously and ' +
      'read in order is fast: each line serves several reads, and the prefetcher fetches the next lines early.',
    'Low-latency code avoids surprises on the hot path: no heap allocation (it can take locks or trigger garbage ' +
      'collection), no system calls, and few unpredictable branches, since a mispredicted branch costs 15–20 cycles. ' +
      'Store fields that are read together side by side, as a struct of arrays rather than an array of structs.',
    'Outside the box, distance is latency. Light in fiber covers about 200 km per ms, and through air about 300, ' +
      'which is why firms built microwave links between exchanges. Kernel bypass networking skips the operating ' +
      'system to save microseconds per message.',
  ],
  formulas: [
    String.raw`\text{cache lines} = \left\lceil \frac{\text{bytes}}{64} \right\rceil`,
    String.raw`\text{cycles} = \text{GHz} \times \text{ns}`,
    String.raw`\text{L1} \approx 1\text{ ns} \ll \text{L3} \approx 10\text{ ns} \ll \text{RAM} \approx 100\text{ ns}`,
  ],
  example: {
    problem:
      'A 1,000 × 1,000 matrix of 8-byte doubles is stored row by row (row-major, as in C and NumPy). Roughly how many ' +
      'cache lines are loaded when you sum it row by row, compared with column by column? Assume the matrix is far ' +
      'bigger than the cache.',
    steps: [
      'One row is 1,000 × 8 = 8,000 bytes, stored contiguously: that is 8,000 / 64 = 125 cache lines.',
      'Row by row, each line brings in 8 doubles that are used right away: 1,000 rows × 125 = 125,000 lines in all.',
      'Column by column, consecutive reads are a whole row (8,000 bytes) apart, so each read lands on a different ' +
        'line. By the time you come back for the neighboring column, that line has been evicted.',
      'So column order loads about one line per element: 1,000,000 lines, 8 times as many, and the prefetcher can’t ' +
        'help much. In practice that is often a 5 to 10 times slowdown for the same arithmetic.',
    ],
    answer: 'About 125,000 lines row by row versus about 1,000,000 column by column',
  },
  trap:
    'Counting operations and ignoring memory. Two loops can do identical arithmetic and differ tenfold in speed ' +
    'because one walks memory in order and the other jumps around. A linked list is O(1) to insert into but slow to ' +
    'walk for the same reason: each node is a likely cache miss.',
}

// Matching engine design

/** A side of the book: price levels with total size, best first. */
function bookSide(best: number, step: number, random: RandomInt): { price: number; size: number }[] {
  return Array.from({ length: 4 }, (_, index) => ({ price: best + index * step, size: random(1, 8) * 100 }))
}

function sideText(levels: { price: number; size: number }[]): string {
  return levels.map(({ price, size }) => `${size} @ ${price}`).join(', ')
}

function sweepCost(random: RandomInt): TestQuestion {
  const asks = bookSide(random(100, 120), 1, random)
  const quantity = random(2, 12) * 100
  let remaining = quantity
  let cost = 0
  const fills: string[] = []
  for (const { price, size } of asks) {
    if (remaining === 0) break
    const filled = Math.min(remaining, size)
    cost += filled * price
    remaining -= filled
    fills.push(`${filled} @ ${price}`)
  }
  const filledTotal = quantity - remaining
  const average = rational(cost, filledTotal)
  const answer = subtract(average, rational(asks[0].price))
  return numberQuestion(
    'Matching engine design',
    `The asks are ${sideText(asks)}. A market buy for ${quantity} shares arrives. How far above the best ask (${asks[0].price}) is its average fill price${remaining > 0 ? ' (for the shares that fill)' : ''}?`,
    answer,
    `It sweeps the book from the best price: ${fills.join(', ')}. The average is ${fraction(average)}, which is ${fraction(answer)} above ${asks[0].price}: the market impact of a large order.`,
  )
}

function limitCross(random: RandomInt): TestQuestion {
  const asks = bookSide(random(50, 60), 1, random)
  const limit = asks[0].price + random(0, 2)
  const quantity = random(3, 15) * 100
  const available = asks.filter(({ price }) => price <= limit).reduce((total, { size }) => total + size, 0)
  const answer = Math.min(quantity, available)
  return numberQuestion(
    'Matching engine design',
    `The asks are ${sideText(asks)}. A limit buy for ${quantity} shares at ${limit} arrives. How many shares trade immediately?`,
    answer,
    `It can take every ask at ${limit} or better: ${available} available, so ${answer} trade${quantity > available ? ` and the other ${quantity - answer} rest on the bid at ${limit}` : ''}.`,
  )
}

function timePriority(random: RandomInt): TestQuestion {
  const orders = Array.from({ length: 3 }, () => random(1, 6) * 100)
  const incoming = random(1, 14) * 100
  let remaining = incoming
  const fills = orders.map((size) => {
    const filled = Math.min(size, remaining)
    remaining -= filled
    return filled
  })
  const which = random(1, 2)
  return numberQuestion(
    'Matching engine design',
    `Three buy orders rest at the same price, in arrival order: ${orders.join(', ')} shares. A sell for ${incoming} shares hits that price. How many shares of order ${which + 1} fill?`,
    fills[which],
    `Price-time priority fills the earliest first: ${fills.map((filled, index) => `order ${index + 1} gets ${filled}`).join(', ')}.`,
  )
}

function microprice(random: RandomInt): TestQuestion {
  const bid = random(1000, 2000)
  const ask = bid + random(1, 4)
  const bidSize = random(1, 9) * 100
  const askSize = random(1, 9) * 100
  if (random(0, 1) === 0) {
    const answer = rational(bid + ask, 2)
    return numberQuestion(
      'Matching engine design',
      `The best bid is ${bid} and the best ask is ${ask} (in cents). What is the mid price?`,
      answer,
      `(bid + ask)/2 = ${bid + ask}/2 = ${fraction(answer)}. The spread is ${ask - bid} cents.`,
    )
  }
  const answer = divide(add(multiply(rational(bid), rational(askSize)), multiply(rational(ask), rational(bidSize))), rational(bidSize + askSize))
  const offset = subtract(answer, rational(bid))
  return numberQuestion(
    'Matching engine design',
    `Best bid ${bid} for ${bidSize} shares, best ask ${ask} for ${askSize} shares (prices in cents). How far above the bid is the size-weighted microprice (bid · askSize + ask · bidSize)/(bidSize + askSize)?`,
    offset,
    `The microprice leans toward the side with less size, where the next trade likely happens: ${fraction(answer)}, which is ${fraction(offset)} above the bid.`,
  )
}

function bestAfterCancel(random: RandomInt): TestQuestion {
  const bids = shuffle(
    Array.from({ length: 5 }, (_, index) => 100 - index),
    random,
  ).slice(0, 4)
  const sorted = [...bids].sort((a, b) => b - a)
  const cancelled = random(0, 1) === 0 ? sorted[0] : sorted[1]
  const answer = sorted.find((price) => price !== cancelled)!
  return numberQuestion(
    'Matching engine design',
    `Bids rest at ${bids.join(', ')} (one order each). The order at ${cancelled} is cancelled. What is the best bid now?`,
    answer,
    `The best bid is the highest remaining: ${sorted.filter((price) => price !== cancelled).join(', ')} → ${answer}. A map from order id to order makes the cancel O(1).`,
  )
}

export const MATCHING_ENGINE_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Price-time priority means resting orders fill by',
    correct: 'Best price first, then earliest arrival at that price',
    wrong: ['Largest size first', 'Earliest arrival at any price', 'Random selection at each price'],
    explanation: 'It rewards both aggressive pricing and getting there first.',
  },
  {
    prompt: 'A matching engine keeps a hash map from order id to order so that',
    correct: 'Cancels and modifies find their order in O(1)',
    wrong: ['Prices stay sorted', 'Matching is faster', 'Orders are anonymous'],
    explanation: 'Each price level holds a FIFO queue (often a linked list), and the map points straight into it.',
  },
  {
    prompt: 'An immediate-or-cancel (IOC) order',
    correct: 'Fills what it can right away and cancels the rest',
    wrong: ['Must fill completely or not at all', 'Rests until the end of day', 'Only fills at the mid price'],
    explanation: 'Fill-or-kill (FOK) is the all-or-nothing version.',
  },
  {
    prompt: 'Price levels are often stored in an array indexed by ticks from a base price because',
    correct: 'Lookups and updates by price become O(1) and cache-friendly',
    wrong: ['It uses less memory than a tree in every case', 'Prices never change', 'Exchanges require it'],
    explanation: 'Prices sit on a fixed tick grid near the current price, so a dense array beats a balanced tree.',
  },
]

export const MATCHING_ENGINE_LESSON: Lesson = {
  keyIdea: [
    'A matching engine keeps, for each side, resting limit orders grouped by price. An incoming order trades against ' +
      'the best opposite prices first; at one price, the oldest order fills first. That is price-time priority. ' +
      'Whatever part of a limit order doesn’t trade rests in the book; a market order or an IOC (immediate or ' +
      'cancel) never rests.',
    'Three operations must be fast: adding an order, cancelling one by its id, and matching against the best price. ' +
      'Each needs its own structure, and the art is combining them so no operation has to search.',
    'Real engines are single-threaded and deterministic: one thread processes events in sequence, so there are no ' +
      'locks and every replay of the same input gives the same output. Prices are integer ticks, never floats.',
  ],
  formulas: [
    String.raw`\text{best bid} = \max(\text{bids}), \quad \text{best ask} = \min(\text{asks})`,
    String.raw`\text{a trade happens when } \text{bid} \ge \text{ask}`,
    String.raw`\text{add, cancel, match one order} = O(1)`,
  ],
  example: {
    problem:
      'Choose data structures for one side of an order book so that adding an order, cancelling an order by id, and ' +
      'finding and filling the best-priced oldest order are each O(1).',
    steps: [
      'At each price, orders must fill oldest first, so keep a FIFO queue per price level. Make it a doubly linked ' +
        'list so you can also remove from the middle.',
      'Find a price level directly: prices are integer ticks within a band, so an array indexed by ticks from a ' +
        'base price gives O(1) access (a dict works when prices are sparse).',
      'Cancels arrive by order id, so keep a hash map from order id to its list node. Unlinking a node from a doubly ' +
        'linked list is O(1); without the map, a cancel would scan the level.',
      'Track the best price in a variable. A fill or cancel that empties the best level moves it to the next ' +
        'non-empty tick, which is short in practice because books are dense near the top.',
    ],
    answer: 'Tick-indexed array of price levels, a doubly linked FIFO per level, and a hash map from order id to node',
  },
  trap:
    'Storing prices as floats. 100.1 may not equal 100.1 after arithmetic, so a price level can be missed or ' +
    'duplicated. Store integer ticks (or cents) and convert only for display.',
}

// Market data & execution

function latencyBudget(random: RandomInt): TestQuestion {
  const stages = [
    { name: 'parse the feed', time: random(1, 5) },
    { name: 'update the book', time: random(1, 4) },
    { name: 'run risk checks', time: random(1, 3) },
    { name: 'send the order', time: random(2, 6) },
  ]
  const budget = stages.reduce((total, stage) => total + stage.time, 0) + random(1, 10)
  const used = stages.reduce((total, stage) => total + stage.time, 0)
  const answer = budget - used
  return numberQuestion(
    'Market data & execution',
    `Tick-to-trade must stay under ${budget} µs. It takes ${stages.map((stage) => `${stage.time} µs to ${stage.name}`).join(', ')}. How many µs are left for the strategy?`,
    answer,
    `${budget} − (${stages.map((stage) => stage.time).join(' + ')}) = ${budget} − ${used} = ${answer} µs.`,
  )
}

function sequenceGaps(random: RandomInt): TestQuestion {
  const start = random(1000, 5000)
  const received: number[] = []
  let sequence = start
  for (let index = 0; index < 7; index++) {
    received.push(sequence)
    sequence += random(0, 3) === 0 ? random(2, 4) : 1
  }
  const missed = received[received.length - 1] - received[0] + 1 - received.length
  return numberQuestion(
    'Market data & execution',
    `A multicast feed delivered sequence numbers ${received.join(', ')}. How many messages were missed in between?`,
    missed,
    `From ${received[0]} to ${received[received.length - 1]} there should be ${received[received.length - 1] - received[0] + 1} messages; ${received.length} arrived, so ${missed} are missing and must be recovered (e.g. from a retransmit or snapshot).`,
  )
}

function messageBudget(random: RandomInt): TestQuestion {
  const rate = pick([1, 2, 4, 5, 10, 20], random)
  const answer = 1000 / rate
  return numberQuestion(
    'Market data & execution',
    `A feed bursts to ${rate} million messages per second. How many ns can one thread spend per message to keep up?`,
    answer,
    `1 s = 10^{9} ns; 10^{9}/(${rate} · 10^{6}) = ${answer} ns per message.`,
  )
}

function slippageBps(random: RandomInt): TestQuestion {
  const arrivalCents = pick([20, 25, 40, 50, 100], random) * 100
  // Each fill pays 0–10 cents above the arrival price.
  const fills = Array.from({ length: 3 }, () => ({ size: random(1, 5) * 100, cents: arrivalCents + random(0, 10) }))
  const quantity = fills.reduce((total, fill) => total + fill.size, 0)
  const extraCents = fills.reduce((total, fill) => total + fill.size * (fill.cents - arrivalCents), 0)
  const slippageCents = rational(extraCents, quantity)
  const answer = multiply(divide(slippageCents, rational(arrivalCents)), rational(10000))
  const dollars = (cents: number) => `$${(cents / 100).toFixed(2)}`
  return numberQuestion(
    'Market data & execution',
    `You decide to buy at ${dollars(arrivalCents)}. Fills: ${fills.map((fill) => `${fill.size} @ ${dollars(fill.cents)}`).join(', ')}. What is the slippage in basis points (VWAP vs. arrival)?`,
    answer,
    `The VWAP is ${fraction(slippageCents)} cents above arrival (size-weighted extra cents over ${quantity} shares). ` +
      `${fraction(slippageCents)}/${arrivalCents} × 10,000 = ${fraction(answer)} bps.`,
  )
}

function p95Latency(random: RandomInt): TestQuestion {
  const samples = Array.from({ length: 20 }, () => random(5, 40)).sort((a, b) => a - b)
  samples[19] = samples[19] + random(50, 200)
  const answer = samples[18]
  return numberQuestion(
    'Market data & execution',
    `20 order round-trips took (sorted, µs) ${samples.join(', ')}. Using the nearest-rank method, what is the 95th-percentile latency?`,
    answer,
    `Nearest rank: ⌈0.95 · 20⌉ = the 19th value, ${answer} µs. The slowest trip took ${samples[19]} µs, which an average would hide; desks watch the tail.`,
  )
}

export const EXECUTION_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Exchanges usually publish market data over UDP multicast because',
    correct: 'One packet reaches every subscriber with the least latency',
    wrong: ['It guarantees delivery', 'It encrypts the data', 'It sorts messages by price'],
    explanation: 'There are no retransmits, so feeds carry sequence numbers and a separate recovery channel for gaps.',
  },
  {
    prompt: 'Pre-trade risk checks (max order size, price bands, position limits) exist mainly to',
    correct: 'Stop runaway or fat-finger orders before they reach the exchange',
    wrong: ['Slow the strategy down evenly', 'Hide orders from competitors', 'Lower exchange fees'],
    explanation: 'Knight Capital lost $440 million in 45 minutes in 2012 when bad code sent orders unchecked.',
  },
  {
    prompt: 'Implementation shortfall measures',
    correct: 'The cost between the decision price and the actual execution, including missed fills',
    wrong: ['Only exchange fees', 'The bid–ask spread at decision time', 'The strategy’s alpha'],
    explanation: 'It captures slippage, market impact, and opportunity cost in one number.',
  },
  {
    prompt: 'Timestamps across machines in a trading system are kept consistent with',
    correct: 'PTP (Precision Time Protocol) and hardware clocks',
    wrong: ['Each server’s local clock alone', 'DNS', 'Sequence numbers only'],
    explanation: 'Measuring microsecond latencies between boxes needs clocks synchronized far better than NTP.',
  },
]

/** The four Computer Science level 4 skills' question pools. */
export const EXECUTION_LESSON: Lesson = {
  keyIdea: [
    'Exchanges publish market data over UDP multicast: one packet reaches every subscriber at once, with no ' +
      'handshakes or retransmits slowing it down. The price is that packets can be lost or arrive out of order, so ' +
      'every message carries a sequence number, and a gap means you missed something.',
    'Feeds are sent twice, on an A line and a B line over separate networks. Arbitrating them means taking each ' +
      'sequence number from whichever line delivers it first and dropping the duplicate; a real gap only exists if ' +
      'both lines miss the same message, and then you recover from a snapshot or a retransmit request.',
    'On the way out, pre-trade risk checks (size limits, price bands, position limits) stop a bug from sending ' +
      'ruinous orders. Execution quality is judged by implementation shortfall, the fill price against the price ' +
      'when you decided to trade, and latency by its tail percentiles rather than its average.',
  ],
  formulas: [
    String.raw`\text{missed} = (\text{last} - \text{first} + 1) - \text{received}`,
    String.raw`\text{tick-to-trade} = \text{receive} + \text{decode} + \text{decide} + \text{risk check} + \text{send}`,
    String.raw`\text{slippage (bps)} = \frac{\text{fill} - \text{arrival}}{\text{arrival}} \times 10{,}000`,
  ],
  example: {
    problem:
      'Line A delivers sequence numbers 101, 102, 104. Line B delivers 101, 103, 104, 105. After arbitration, which ' +
      'messages do you process, from which line, and is there a gap?',
    steps: [
      'Expect every number in order starting from the last one processed, 100. Keep a pointer: next expected = 101.',
      '101 comes on both lines; process whichever arrives first and drop the other copy.',
      '102 only arrives on A, and 103 only on B: each line covers the other’s loss. 104 is duplicated; 105 only ' +
        'comes on B.',
      'The merged stream is 101 through 105 with nothing missing, so no recovery is needed. Had both lines skipped ' +
        '103, you would hold 104 onward and request 103, or rebuild from a snapshot.',
    ],
    answer: '101–105, all processed (102 from A, 103 and 105 from B); no gap',
  },
  trap:
    'Judging latency by its average. A system averaging 5 µs that spikes to 500 µs once in a thousand messages is ' +
    'slow exactly when markets are busy. Watch the 99th and 99.9th percentiles, and the maximum.',
}

export const CONCURRENCY_POOL: QuestionPool = {
  generated: [amdahl, pipelineThroughput, ringBufferSlot, threadPoolTime, interleavings, littlesLaw],
  written: CONCURRENCY_CONCEPTS,
}

export const LOW_LATENCY_POOL: QuestionPool = {
  generated: [cacheLines, structSize, cyclesInTime, fiberLatency, branchMisses],
  written: LOW_LATENCY_CONCEPTS,
}

export const MATCHING_ENGINE_POOL: QuestionPool = {
  generated: [sweepCost, limitCross, timePriority, microprice, bestAfterCancel],
  written: MATCHING_ENGINE_CONCEPTS,
}

export const EXECUTION_POOL: QuestionPool = {
  generated: [latencyBudget, sequenceGaps, messageBudget, slippageBps, p95Latency],
  written: EXECUTION_CONCEPTS,
}

