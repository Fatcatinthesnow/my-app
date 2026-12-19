import type { RandomInt } from '../mentalMath/questions'
import { num, numberQuestion, pick } from './questionHelpers'
import type { Lesson } from './lesson'
import { shuffle, type QuestionPool, type TestQuestion, type WrittenChoice } from './tests'

/** Computer Science level 2: hash maps, stacks and heaps, trees and graphs, and sorting and searching. */

function randomList(length: number, low: number, high: number, random: RandomInt): number[] {
  return Array.from({ length }, () => random(low, high))
}

/** `count` different values from 1 to `high`, in random order. */
function distinctValues(count: number, high: number, random: RandomInt): number[] {
  return shuffle(
    Array.from({ length: high }, (_, index) => index + 1),
    random,
  ).slice(0, count)
}

function listText(values: number[]): string {
  return `[${values.map(num).join(', ')}]`
}

// Hash maps & sets

function twoSumPairs(random: RandomInt): TestQuestion {
  const nums = randomList(random(6, 9), 1, 9, random)
  const target = random(6, 14)
  let pairs = 0
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (nums[i] + nums[j] === target) pairs++
  return numberQuestion(
    'Hash maps & sets',
    `nums = ${listText(nums)}. How many index pairs i < j have nums[i] + nums[j] == ${target}?`,
    pairs,
    `Scan once with a dict counting values seen so far; at each x, add count[${target} − x]. That finds ${pairs} pairs in O(n) instead of O(n^{2}).`,
  )
}

function distinctAndFrequent(random: RandomInt): TestQuestion {
  const nums = randomList(random(7, 12), 1, 6, random)
  const counts = new Map<number, number>()
  for (const value of nums) counts.set(value, (counts.get(value) ?? 0) + 1)
  if (random(0, 1) === 0) {
    const answer = counts.size
    return numberQuestion(
      'Hash maps & sets',
      `What is len(set(${listText(nums)}))?`,
      answer,
      `A set keeps one copy of each value: {${[...counts.keys()].sort((a, b) => a - b).join(', ')}} has ${answer} elements.`,
    )
  }
  const answer = Math.max(...counts.values())
  return numberQuestion(
    'Hash maps & sets',
    `What is max(Counter(${listText(nums)}).values())?`,
    answer,
    `Counter counts each value: ${[...counts.entries()]
      .sort((a, b) => a[0] - b[0])
      .map(([value, count]) => `${value}: ${count}`)
      .join(', ')}. The most frequent appears ${answer} times.`,
  )
}

const SET_OPERATIONS: { symbol: string; name: string; apply: (a: Set<number>, b: Set<number>) => number[] }[] = [
  { symbol: '&', name: 'intersection', apply: (a, b) => [...a].filter((value) => b.has(value)) },
  { symbol: '|', name: 'union', apply: (a, b) => [...new Set([...a, ...b])] },
  { symbol: '-', name: 'difference (in A, not B)', apply: (a, b) => [...a].filter((value) => !b.has(value)) },
  { symbol: '^', name: 'symmetric difference (in exactly one)', apply: (a, b) => [...a, ...b].filter((value) => !(a.has(value) && b.has(value))) },
]

function setOperation(random: RandomInt): TestQuestion {
  const a = new Set(randomList(6, 1, 12, random))
  const b = new Set(randomList(6, 1, 12, random))
  const { symbol, name, apply } = pick(SET_OPERATIONS, random)
  const result = apply(a, b).sort((x, y) => x - y)
  const sortedA = [...a].sort((x, y) => x - y)
  const sortedB = [...b].sort((x, y) => x - y)
  return numberQuestion(
    'Hash maps & sets',
    `A = {${sortedA.join(', ')}} and B = {${sortedB.join(', ')}}. What is len(A ${symbol} B)?`,
    result.length,
    `The ${name} is {${result.join(', ')}}, which has ${result.length} elements.`,
  )
}

const WORDS = ['level', 'banana', 'swiss', 'abacus', 'trader', 'stress', 'option', 'access', 'hedges', 'market']

function firstUnique(random: RandomInt): TestQuestion {
  const word = pick(WORDS, random)
  const counts = new Map<string, number>()
  for (const letter of word) counts.set(letter, (counts.get(letter) ?? 0) + 1)
  const index = [...word].findIndex((letter) => counts.get(letter) === 1)
  return numberQuestion(
    'Hash maps & sets',
    `What is the index of the first character in "${word}" that appears exactly once? (Index from 0; −1 if none.)`,
    index,
    index === -1
      ? `Count letters in one pass, then scan again: every letter of "${word}" repeats, so −1.`
      : `Count letters in one pass, then scan again: "${word[index]}" at index ${index} is the first with count 1.`,
  )
}

function subarraySums(random: RandomInt): TestQuestion {
  const nums = randomList(random(5, 8), -2, 5, random)
  const target = random(2, 6)
  let count = 0
  for (let start = 0; start < nums.length; start++) {
    let total = 0
    for (let end = start; end < nums.length; end++) {
      total += nums[end]
      if (total === target) count++
    }
  }
  return numberQuestion(
    'Hash maps & sets',
    `nums = ${listText(nums)}. How many contiguous subarrays sum to ${target}?`,
    count,
    `Track prefix sums in a dict: at each prefix p, add how many earlier prefixes equal p − ${target}. That gives ${count}, in O(n).`,
  )
}

const ANAGRAM_GROUPS = [
  ['listen', 'silent', 'enlist'],
  ['rat', 'tar', 'art'],
  ['evil', 'vile', 'live'],
  ['stop', 'pots', 'tops'],
  ['night', 'thing'],
  ['dusty', 'study'],
]

function anagramGroups(random: RandomInt): TestQuestion {
  const groups = shuffle(ANAGRAM_GROUPS, random).slice(0, random(2, 4))
  const words = shuffle(
    groups.flatMap((group) => group.slice(0, random(1, group.length))),
    random,
  )
  const answer = new Set(words.map((word) => [...word].sort().join(''))).size
  return numberQuestion(
    'Hash maps & sets',
    `Group these words by anagram, using sorted letters as the dict key: ${words.join(', ')}. How many groups are there?`,
    answer,
    `Words with the same sorted letters share a key; there are ${answer} distinct keys.`,
  )
}

export const HASH_MAP_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Which can be a key in a Python dict?',
    correct: 'A tuple of numbers',
    wrong: ['A list', 'A dict', 'A set'],
    explanation: 'Keys must be hashable, which means immutable built-ins like tuples, strings, and numbers.',
  },
  {
    prompt: 'Checking x in my_list versus x in my_set for n items:',
    correct: 'O(n) for the list, O(1) average for the set',
    wrong: ['Both O(1)', 'Both O(n)', 'O(log n) for both'],
    explanation: 'Converting a list to a set once is often the fix for a slow nested loop.',
  },
  {
    prompt: 'A hash table resizes when it gets too full in order to',
    correct: 'Keep collisions rare so lookups stay O(1) on average',
    wrong: ['Save memory', 'Keep keys sorted', 'Remove duplicate values'],
    explanation: 'The load factor (items/buckets) is kept below a limit by doubling and rehashing.',
  },
  {
    prompt: 'The classic O(n) solution to two-sum uses',
    correct: 'A dict from value to index of values seen so far',
    wrong: ['Sorting and nested loops', 'A heap of all pairs', 'Recursion on halves'],
    explanation: 'For each x, check whether target − x was already seen.',
  },
]

export const HASH_MAP_LESSON: Lesson = {
  keyIdea: [
    'A hash map (`dict`) or set turns a key into an array position with a hash function, so looking up, adding, ' +
      'and removing take O(1) on average, whatever the size. When it fills up it doubles its array and moves ' +
      'everything, which keeps chains short and still averages O(1) per insert.',
    'Keys must be hashable, which in Python means immutable: numbers, strings, and tuples work, lists and dicts ' +
      'don’t. Because order of insertion has nothing to do with where a key lands, hashing gives up sorted order: ' +
      'there is no fast “next largest key”.',
    'Most interview speedups are the same move: instead of searching the data again for each item, remember what ' +
      'you have seen in a dict or set. Counting with `Counter`, grouping under a computed key, and storing prefix ' +
      'sums all turn an O(n²) search into one O(n) pass.',
  ],
  formulas: [
    String.raw`\text{lookup, insert, delete} = O(1) \text{ on average}`,
    String.raw`\text{worst case (every key collides)} = O(n)`,
    String.raw`\text{one pass with a dict} = n \cdot O(1) = O(n)`,
  ],
  example: {
    problem:
      'Given an unsorted list `nums = [100, 4, 200, 1, 3, 2]`, find the length of the longest run of consecutive ' +
      'whole numbers (here 1, 2, 3, 4). Do it in O(n), without sorting.',
    steps: [
      'Sorting first would work, but costs O(n log n). Put every number in a set instead: `seen = set(nums)`, O(n).',
      'Only start counting at the bottom of a run: x starts one exactly when `x - 1 not in seen`. Here that is 100, ' +
        '200, and 1.',
      'From each start, step up while the next number is in the set: from 1 you reach 2, 3, 4, then stop at 5. ' +
        'That run has length 4; 100 and 200 are runs of 1.',
      'Each number is stepped over at most once, inside the one run it belongs to, so all the walking adds up to ' +
        'O(n), plus O(n) to build the set.',
    ],
    answer: '4, in O(n) time using a set',
  },
  trap:
    'Using a list where you meant a set. `if x in seen` costs O(n) when `seen` is a list, so a loop around it is ' +
    'O(n²) even though the code looks identical. And a list can’t be a dict key: convert it to a tuple first, as ' +
    'in `groups[tuple(sorted(word))]`.',
}

// Stacks, queues & heaps

function stackOperations(random: RandomInt): TestQuestion {
  const stack: number[] = []
  const steps: string[] = []
  let next = random(1, 5)
  for (let index = 0; index < 8; index++) {
    if (stack.length > 0 && random(0, 2) === 0) {
      stack.pop()
      steps.push('pop')
    } else {
      stack.push(next)
      steps.push(`push ${next}`)
      next += random(1, 4)
    }
  }
  if (stack.length === 0) {
    stack.push(next)
    steps.push(`push ${next}`)
  }
  const top = stack[stack.length - 1]
  return numberQuestion(
    'Stacks, queues & heaps',
    `Starting from an empty stack: ${steps.join(', ')}. What value is on top?`,
    top,
    `Each pop removes the most recent push. The stack ends as [${stack.join(', ')}] (bottom to top), so the top is ${top}.`,
  )
}

function queueOperations(random: RandomInt): TestQuestion {
  const queue: number[] = []
  const steps: string[] = []
  let next = random(1, 5)
  for (let index = 0; index < 8; index++) {
    if (queue.length > 1 && random(0, 2) === 0) {
      queue.shift()
      steps.push('dequeue')
    } else {
      queue.push(next)
      steps.push(`enqueue ${next}`)
      next += random(1, 4)
    }
  }
  const front = queue[0]
  return numberQuestion(
    'Stacks, queues & heaps',
    `Starting from an empty queue: ${steps.join(', ')}. What value is at the front?`,
    front,
    `Each dequeue removes the oldest item. The queue ends as [${queue.join(', ')}] (front to back), so the front is ${front}.`,
  )
}

function nestingDepth(random: RandomInt): TestQuestion {
  let text = ''
  let depth = 0
  let deepest = 0
  const length = random(6, 12)
  for (let index = 0; index < length; index++) {
    if (depth > 0 && random(0, 1) === 0) {
      text += ')'
      depth--
    } else {
      text += '('
      depth++
      deepest = Math.max(deepest, depth)
    }
  }
  text += ')'.repeat(depth)
  return numberQuestion(
    'Stacks, queues & heaps',
    `What is the maximum nesting depth of ${text}?`,
    deepest,
    `Push on “(” and pop on “)”; the stack is deepest at ${deepest}.`,
  )
}

function heapPops(random: RandomInt): TestQuestion {
  const values = [...new Set(randomList(7, 1, 40, random))]
  const k = random(1, Math.min(3, values.length))
  const isMax = random(0, 1) === 0
  const sorted = [...values].sort((a, b) => (isMax ? b - a : a - b))
  const answer = sorted[k - 1]
  const kind = isMax ? 'max-heap' : 'min-heap'
  const ordinal = ['first', 'second', 'third'][k - 1]
  return numberQuestion(
    'Stacks, queues & heaps',
    `Push ${values.join(', ')} onto an empty ${kind}, then pop ${k} ${k === 1 ? 'time' : 'times'}. What is the ${ordinal} value popped?`,
    answer,
    `A ${kind} always pops the ${isMax ? 'largest' : 'smallest'} remaining value: ${sorted.slice(0, k).join(', ')}. The ${ordinal} is ${answer}.`,
  )
}

function heapIndex(random: RandomInt): TestQuestion {
  const index = random(1, 60)
  if (random(0, 1) === 0) {
    const answer = Math.floor((index - 1) / 2)
    return numberQuestion(
      'Stacks, queues & heaps',
      `A binary heap is stored in an array from index 0. What is the index of the parent of index ${index}?`,
      answer,
      `Children of i sit at 2i + 1 and 2i + 2, so the parent of i is (i − 1) // 2 = ${answer}.`,
    )
  }
  const answer = 2 * index + 2
  return numberQuestion(
    'Stacks, queues & heaps',
    `A binary heap is stored in an array from index 0. What is the index of the right child of index ${index}?`,
    answer,
    `Children of i sit at 2i + 1 (left) and 2i + 2 (right): 2 · ${index} + 2 = ${answer}.`,
  )
}

function noGreaterToRight(random: RandomInt): TestQuestion {
  const nums = randomList(random(6, 9), 1, 20, random)
  const leaders = nums.filter((value, index) => nums.slice(index + 1).every((other) => other <= value))
  return numberQuestion(
    'Stacks, queues & heaps',
    `In ${listText(nums)}, how many elements have nothing strictly greater anywhere to their right?`,
    leaders.length,
    `Scan from the right keeping the running max (or use a monotonic stack): ${leaders.join(', ')}. That’s ${leaders.length}.`,
  )
}

export const STACK_QUEUE_HEAP_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Reading the top of a heap and pushing to it cost',
    correct: 'O(1) to read the top, O(log n) to push or pop',
    wrong: ['O(1) for all three', 'O(log n) for all three', 'O(n) to read the top'],
    explanation: 'The best element sits at the root; pushes and pops sift along one root-to-leaf path.',
  },
  {
    prompt: 'In Python, a fast FIFO queue should use',
    correct: 'collections.deque',
    wrong: ['list.pop(0)', 'A dict', 'A sorted list'],
    explanation: 'list.pop(0) shifts every element (O(n)); deque pops from either end in O(1).',
  },
  {
    prompt: 'heapq in Python is a min-heap. To get a max-heap of numbers, you can',
    correct: 'Push negated values',
    wrong: ['Reverse the list after each push', 'Use heapq.maxheap()', 'Sort descending once'],
    explanation: 'Store −x and negate when popping; the smallest −x is the largest x.',
  },
  {
    prompt: 'An order book’s bids are often kept in a max-heap so that',
    correct: 'The best (highest) bid is available instantly',
    wrong: ['Orders are matched first-in-first-out across prices', 'Cancels are O(1)', 'Prices stay sorted in memory order'],
    explanation: 'The top of the heap is the best price; cancels need an extra index (or lazy deletion).',
  },
]

export const STACK_QUEUE_HEAP_LESSON: Lesson = {
  keyIdea: [
    'A stack is last in, first out: the newest item comes off first. It fits anything nested or undone in reverse, ' +
      'like matching brackets, undo, and depth-first search. A Python list is a fine stack: `append` and `pop` are ' +
      'O(1) at the end.',
    'A queue is first in, first out, for processing in arrival order and for breadth-first search. Use ' +
      '`collections.deque`, whose `popleft` is O(1); `list.pop(0)` shifts every item and is O(n).',
    String.raw`A heap keeps the smallest item on top: reading it is O(1), and pushing or popping is \(O(\log n)\). ` +
      'It is stored in an array where the children of index i sit at 2i + 1 and 2i + 2. Python’s `heapq` is a ' +
      'min-heap; push negated numbers to get a max-heap.',
  ],
  formulas: [
    String.raw`\text{stack, queue: push and pop} = O(1)`,
    String.raw`\text{heap: peek} = O(1), \quad \text{push and pop} = O(\log n)`,
    String.raw`\text{top } k \text{ of } n \text{ with a size-}k\text{ heap} = O(n \log k)`,
  ],
  example: {
    problem:
      'Prices stream in one at a time: 5, 1, 9, 3, 7, 6. Keep the 3 largest seen so far without storing the whole ' +
      'stream. Which three are kept at the end, and what does it cost for n prices?',
    steps: [
      'Keep a min-heap of at most 3 prices. Its top is the smallest of the current top three: the bar a new price ' +
        'must beat.',
      'Push 5, 1, 9 while the heap has room. It holds {1, 5, 9} with 1 on top.',
      '3 beats the top 1: pop 1, push 3, giving {3, 5, 9}. 7 beats 3: swap it in for {5, 7, 9}. 6 beats 5: swap ' +
        'in for {6, 7, 9}.',
      String.raw`Each price costs at most one push and one pop on a heap of size \(k\): \(O(\log k)\). Over \(n\) ` +
        String.raw`prices that is \(O(n \log k)\), and memory stays \(O(k)\).`,
    ],
    answer: String.raw`\{6, 7, 9\}, in \(O(n \log k)\) time and \(O(k)\) memory`,
  },
  trap:
    'Reaching for a max-heap to keep the largest k. A max-heap’s top is the biggest, but the one you need to compare ' +
    'and evict is the smallest of your current top k, so the right tool is a min-heap of size k (and the reverse ' +
    'for the k smallest).',
}

// Trees & graphs

interface TreeNode {
  value: number
  left: TreeNode | null
  right: TreeNode | null
}

function insert(root: TreeNode | null, value: number): TreeNode {
  if (!root) return { value, left: null, right: null }
  if (value < root.value) root.left = insert(root.left, value)
  else root.right = insert(root.right, value)
  return root
}

function height(root: TreeNode | null): number {
  return root ? 1 + Math.max(height(root.left), height(root.right)) : 0
}

function preorder(root: TreeNode | null): number[] {
  return root ? [root.value, ...preorder(root.left), ...preorder(root.right)] : []
}

function bstHeight(random: RandomInt): TestQuestion {
  const values = distinctValues(7, 30, random)
  let root: TreeNode | null = null
  for (const value of values) root = insert(root, value)
  const answer = height(root) - 1
  return numberQuestion(
    'Trees & graphs',
    `Insert ${values.join(', ')} in that order into an empty binary search tree. What is its height (edges on the longest root-to-leaf path)?`,
    answer,
    `Each value goes left if smaller, right if larger. The longest path from the root ${values[0]} has ${answer} edges.`,
  )
}

function preorderValue(random: RandomInt): TestQuestion {
  const values = distinctValues(6, 30, random)
  let root: TreeNode | null = null
  for (const value of values) root = insert(root, value)
  const order = preorder(root)
  const position = random(2, order.length)
  const answer = order[position - 1]
  return numberQuestion(
    'Trees & graphs',
    `Insert ${values.join(', ')} in that order into an empty binary search tree. In a preorder traversal (node, left, right), which value comes ${position}${position === 2 ? 'nd' : position === 3 ? 'rd' : 'th'}?`,
    answer,
    `Preorder visits ${order.join(', ')}, so position ${position} is ${answer}. (An inorder traversal would list them sorted.)`,
  )
}

function treeCounts(random: RandomInt): TestQuestion {
  const kind = random(0, 2)
  if (kind === 0) {
    const levels = random(2, 11)
    const answer = 2 ** levels - 1
    return numberQuestion(
      'Trees & graphs',
      `How many nodes does a perfect binary tree with ${levels} levels have?`,
      answer,
      `Level k holds 2^{k} nodes: 1 + 2 + … + 2^{${levels - 1}} = 2^{${levels}} − 1 = ${answer}.`,
    )
  }
  if (kind === 1) {
    const nodes = random(5, 90)
    return numberQuestion(
      'Trees & graphs',
      `How many edges does a tree with ${nodes} nodes have?`,
      nodes - 1,
      `Every node except the root has exactly one edge to its parent: ${nodes} − 1 = ${nodes - 1}.`,
    )
  }
  const nodes = random(4, 90)
  const answer = (nodes * (nodes - 1)) / 2
  return numberQuestion(
    'Trees & graphs',
    `How many edges does the complete graph on ${nodes} vertices have?`,
    answer,
    `One edge per pair: ${nodes} choose 2 = ${answer}.`,
  )
}

function components(random: RandomInt): TestQuestion {
  const nodes = random(6, 9)
  const edgeCount = random(2, nodes - 1)
  const allPairs: [number, number][] = []
  for (let a = 0; a < nodes; a++) for (let b = a + 1; b < nodes; b++) allPairs.push([a, b])
  const edges = shuffle(allPairs, random)
    .slice(0, edgeCount)
    .sort((x, y) => x[0] - y[0] || x[1] - y[1])
  const parent = Array.from({ length: nodes }, (_, index) => index)
  const find = (x: number): number => (parent[x] === x ? x : (parent[x] = find(parent[x])))
  for (const [a, b] of edges) parent[find(a)] = find(b)
  const answer = new Set(parent.map((_, index) => find(index))).size
  return numberQuestion(
    'Trees & graphs',
    `A graph has vertices 0–${nodes - 1} and edges ${edges.map(([a, b]) => `${a}–${b}`).join(', ')}. How many connected components does it have?`,
    answer,
    `Run BFS/DFS (or union–find) from each unvisited vertex; each run finds one component. There are ${answer}, counting isolated vertices.`,
  )
}

function minimumHeight(random: RandomInt): TestQuestion {
  const nodes = random(2, 3000)
  const answer = Math.floor(Math.log2(nodes))
  return numberQuestion(
    'Trees & graphs',
    `What is the smallest possible height (in edges) of a binary tree with ${nodes} nodes?`,
    answer,
    `A tree of height h holds at most 2^{h+1} − 1 nodes, so h must be at least ⌊log₂ ${nodes}⌋ = ${answer}.`,
  )
}

export const TREE_GRAPH_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'An inorder traversal of a binary search tree visits the values',
    correct: 'In sorted order',
    wrong: ['In insertion order', 'Level by level', 'In reverse sorted order'],
    explanation: 'Left subtree (smaller), node, right subtree (larger), at every node.',
  },
  {
    prompt: 'Breadth-first search explores nodes using',
    correct: 'A queue, finding shortest paths in unweighted graphs',
    wrong: ['A stack, finding shortest paths', 'A heap, finding cycles', 'Recursion only'],
    explanation: 'It finishes each distance before the next. DFS uses a stack (or recursion).',
  },
  {
    prompt: 'For a sparse graph with V vertices and E edges, an adjacency list uses',
    correct: 'O(V + E) space',
    wrong: ['O(V^{2}) space', 'O(E^{2}) space', 'O(V · E) space'],
    explanation: 'An adjacency matrix always takes V^{2}, wasteful when E is much smaller.',
  },
  {
    prompt: 'A BST built by inserting already-sorted values becomes',
    correct: 'A chain with O(n) height',
    wrong: ['Perfectly balanced', 'Height O(log n)', 'Empty'],
    explanation: 'Each value goes to the right of the last. Balanced trees (AVL, red–black) prevent this.',
  },
]

export const TREE_GRAPH_LESSON: Lesson = {
  keyIdea: [
    'A tree is a connected graph with no cycles, so n nodes have exactly n − 1 edges. In a binary search tree (BST) ' +
      'every value in a node’s left subtree is smaller than it and every value in its right subtree is larger, so ' +
      'an inorder traversal (left, node, right) lists the values in sorted order.',
    String.raw`Search, insert, and delete in a BST take time proportional to its height: \(O(\log n)\) when it is ` +
      'balanced, but O(n) when it degrades into a chain, as it does if you insert sorted values. Self-balancing ' +
      'trees (red–black, AVL) keep the height logarithmic.',
    'Store a general graph as an adjacency list, a dict from each vertex to its neighbors, which takes O(V + E) ' +
      'space. Breadth-first search uses a queue and finds shortest paths by edge count; depth-first search uses a ' +
      'stack (or recursion) and suits cycles, components, and anything you explore all the way down.',
  ],
  formulas: [
    String.raw`\text{edges in a tree} = n - 1`,
    String.raw`\text{BST operations} = O(h), \quad \log_2 n \le h + 1 \le n`,
    String.raw`\text{BFS, DFS} = O(V + E)`,
  ],
  example: {
    problem:
      'A binary tree has root 10, with left child 5 and right child 15; 15 has a left child 6. Every node is ' +
      'bigger than its left child and smaller than its right child. Is it a valid BST?',
    steps: [
      'Checking each node only against its own children passes: 5 < 10 < 15, and 6 < 15.',
      'But the rule is about whole subtrees: 6 sits in the right subtree of 10, so it must be larger than 10. It ' +
        'isn’t, so this is not a BST. A search for 6 would go right at 10 and never find it.',
      'The fix is to pass bounds down. Start the root with (−∞, ∞). Going left narrows the upper bound to the ' +
        'parent; going right narrows the lower bound.',
      'Node 15 gets (10, ∞), so its left child 6 gets (10, 15), and 6 < 10 fails. Each node is checked once: O(n).',
      'Equivalently, an inorder traversal must come out strictly increasing. Here it gives 5, 10, 6, 15, and 10 > 6 ' +
        'gives it away.',
    ],
    answer: 'No: 6 is in the right subtree of 10 but smaller than 10',
  },
  trap:
    'Comparing a node only with its children. The BST rule bounds every node by all of its ancestors, so pass a ' +
    '(low, high) range down the recursion, or check that the inorder traversal is sorted.',
}

// Sorting & binary search

function inversions(random: RandomInt): TestQuestion {
  const nums = shuffle(
    Array.from({ length: random(4, 7) }, (_, index) => index + 1),
    random,
  )
  let count = 0
  for (let i = 0; i < nums.length; i++) for (let j = i + 1; j < nums.length; j++) if (nums[i] > nums[j]) count++
  return numberQuestion(
    'Sorting & binary search',
    `How many swaps of neighbors does bubble sort make to sort ${listText(nums)}?`,
    count,
    `Each swap fixes exactly one inversion (a pair out of order), and there are ${count}. Merge sort can count them in O(n log n).`,
  )
}

function binarySearchProbes(random: RandomInt): TestQuestion {
  const nums = [...new Set(randomList(random(7, 15), 1, 60, random))].sort((a, b) => a - b)
  const target = pick(nums, random)
  let low = 0
  let high = nums.length - 1
  const probes: number[] = []
  while (low <= high) {
    const middle = Math.floor((low + high) / 2)
    probes.push(nums[middle])
    if (nums[middle] === target) break
    if (nums[middle] < target) low = middle + 1
    else high = middle - 1
  }
  return numberQuestion(
    'Sorting & binary search',
    `Binary search (mid = (lo + hi) // 2) looks for ${target} in ${listText(nums)}. How many elements does it compare against, including the match?`,
    probes.length,
    `It checks ${probes.join(', ')}: ${probes.length} ${probes.length === 1 ? 'comparison' : 'comparisons'}.`,
  )
}

function bisectLeft(random: RandomInt): TestQuestion {
  const nums = randomList(random(6, 10), 1, 30, random).sort((a, b) => a - b)
  const target = random(0, 32)
  const answer = nums.filter((value) => value < target).length
  return numberQuestion(
    'Sorting & binary search',
    `What does bisect_left(${listText(nums)}, ${target}) return?`,
    answer,
    `It’s the first index whose value is ≥ ${target}, i.e. the count of values below ${target}: ${answer}.`,
  )
}

function searchOnAnswer(random: RandomInt): TestQuestion {
  if (random(0, 1) === 0) {
    const n = random(10, 4000)
    const answer = Math.ceil(Math.sqrt(n))
    return numberQuestion(
      'Sorting & binary search',
      `Binary search on x finds the smallest whole number x with x * x >= ${n}. What is it?`,
      answer,
      `x * x grows with x, so binary search works: ${answer - 1}^{2} = ${(answer - 1) ** 2} < ${n} ≤ ${answer}^{2} = ${answer ** 2}. So x = ${answer}.`,
    )
  }
  const weights = randomList(random(5, 7), 1, 9, random)
  const days = random(2, 3)
  const fits = (capacity: number) => {
    let used = 1
    let load = 0
    for (const weight of weights) {
      if (load + weight > capacity) {
        used++
        load = 0
      }
      load += weight
    }
    return used <= days
  }
  let capacity = Math.max(...weights)
  while (!fits(capacity)) capacity++
  return numberQuestion(
    'Sorting & binary search',
    `Packages ${listText(weights)} ship in order, filling each day up to a capacity before starting the next. What is the smallest capacity that ships them in ${days} days?`,
    capacity,
    `Binary search the capacity between max = ${Math.max(...weights)} and sum = ${weights.reduce((a, b) => a + b, 0)}, ` +
      `checking each guess greedily. The smallest that works is ${capacity}.`,
  )
}

function kthSmallest(random: RandomInt): TestQuestion {
  const nums = randomList(random(5, 9), 1, 50, random)
  const sorted = [...nums].sort((a, b) => a - b)
  const k = random(1, nums.length)
  const answer = sorted[k - 1]
  return numberQuestion(
    'Sorting & binary search',
    `What is the ${k}${k === 1 ? 'st' : k === 2 ? 'nd' : k === 3 ? 'rd' : 'th'} smallest value in ${listText(nums)}?`,
    answer,
    `Sorted: ${sorted.join(', ')}. Position ${k} is ${answer}. Quickselect finds it in O(n) on average without a full sort.`,
  )
}

export const SORTING_CONCEPTS: WrittenChoice[] = [
  {
    prompt: 'Quicksort with the first element as pivot, on already-sorted input, takes',
    correct: 'O(n^{2})',
    wrong: ['O(n log n)', 'O(n)', 'O(log n)'],
    explanation: 'Every partition is lopsided. Random or median-of-three pivots avoid this.',
  },
  {
    prompt: 'A stable sort guarantees that',
    correct: 'Equal elements keep their original relative order',
    wrong: ['It uses O(1) extra memory', 'It runs in O(n log n) always', 'It never swaps neighbors'],
    explanation: 'Python’s sort is stable, so sorting by time then by price keeps time order within each price.',
  },
  {
    prompt: 'Merge sort’s main cost compared with heapsort is',
    correct: 'O(n) extra memory',
    wrong: ['O(n^{2}) worst-case time', 'Instability', 'Needing sorted input'],
    explanation: 'Both are O(n log n) worst case, but merging needs a buffer; heapsort sorts in place (unstably).',
  },
  {
    prompt: 'Binary search requires the data to be',
    correct: 'Sorted (or the condition monotonic)',
    wrong: ['Unique', 'Of even length', 'Stored in a linked list'],
    explanation: 'Each comparison must rule out half; that needs order, or a yes/no test that flips only once.',
  },
]

/** The four Computer Science level 2 skills' question pools. */
export const SORTING_LESSON: Lesson = {
  keyIdea: [
    String.raw`Sorting by comparisons can’t beat \(O(n \log n)\) in the worst case. Merge sort always hits it but ` +
      String.raw`needs O(n) extra memory; quicksort is usually fastest in practice but degrades to \(O(n^2)\) with ` +
      'bad pivots, such as the first element of sorted input. Python’s built-in `sorted` (Timsort) is ' +
      String.raw`\(O(n \log n)\) and stable: equal items keep their original order.`,
    String.raw`Binary search finds a value in sorted data in \(O(\log n)\) by halving the range each step: about 20 ` +
      'comparisons for a million items. The `bisect` module does it for you: `bisect_left(a, x)` is the first ' +
      'index with a value ≥ x, and `bisect_right(a, x)` the first with a value > x.',
    'Binary search works on more than lists. Whenever a yes/no question flips once as a number grows, such as ' +
      '“does capacity c ship everything in time?”, you can binary search for the first yes.',
  ],
  formulas: [
    String.raw`\text{comparison sort} \ge O(n \log n)`,
    String.raw`\text{binary search} = O(\log n), \quad \lceil \log_2 10^6 \rceil = 20`,
    String.raw`\text{count of } x = \text{bisect\_right}(a, x) - \text{bisect\_left}(a, x)`,
  ],
  example: {
    problem:
      'In the sorted list `a = [1, 2, 2, 2, 3, 5, 5, 8]`, count how many times 2 appears, in O(log n) rather than ' +
      'by scanning.',
    steps: [
      'Equal values in a sorted list sit together, so the count is the width of that block: where it ends minus ' +
        'where it starts.',
      '`bisect_left(a, 2)` returns 1: the first index whose value is at least 2.',
      '`bisect_right(a, 2)` returns 4: the first index whose value is more than 2 (the 3).',
      'The count is 4 − 1 = 3. Each call is one binary search, so the whole thing is O(log n) however many 2s ' +
        'there are.',
    ],
    answer: '3, from bisect_right − bisect_left = 4 − 1',
  },
  trap:
    'Off-by-one loops in a hand-written binary search. Pick one convention and keep it, such as a half-open range ' +
    '`lo, hi = 0, len(a)` with `while lo < hi`, and check the loop on a list of length 0, 1, and 2. Better still, ' +
    'use `bisect`.',
}

export const HASH_MAPS_POOL: QuestionPool = {
  generated: [twoSumPairs, distinctAndFrequent, setOperation, firstUnique, subarraySums, anagramGroups],
  written: HASH_MAP_CONCEPTS,
}

export const STACKS_QUEUES_HEAPS_POOL: QuestionPool = {
  generated: [stackOperations, queueOperations, nestingDepth, heapPops, heapIndex, noGreaterToRight],
  written: STACK_QUEUE_HEAP_CONCEPTS,
}

export const TREES_GRAPHS_POOL: QuestionPool = {
  generated: [bstHeight, preorderValue, treeCounts, components, minimumHeight],
  written: TREE_GRAPH_CONCEPTS,
}

export const SORTING_POOL: QuestionPool = {
  generated: [inversions, binarySearchProbes, bisectLeft, searchOnAnswer, kthSmallest],
  written: SORTING_CONCEPTS,
}
