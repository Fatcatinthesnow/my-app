import { randomInt, type RandomInt } from '../mentalMath/questions'
import { SCREEN_LINKS } from '../useScreen'
import {
  ALGEBRA_LESSON,
  ALGEBRA_POOL,
  DERIVATIVE_LESSON,
  DERIVATIVE_POOL,
  EXPONENT_LOG_LESSON,
  EXPONENT_LOG_POOL,
  SERIES_LESSON,
  SERIES_POOL,
} from './mathLevel1'
import {
  INTEGRATION_LESSON,
  INTEGRATION_POOL,
  MULTIVARIABLE_LESSON,
  MULTIVARIABLE_POOL,
  OPTIMIZATION_LESSON,
  OPTIMIZATION_POOL,
  TAYLOR_LESSON,
  TAYLOR_POOL,
} from './mathLevel2'
import {
  COVARIANCE_LESSON,
  COVARIANCE_POOL,
  EIGENVALUE_LESSON,
  EIGENVALUES_POOL,
  MATRICES_POOL,
  MATRIX_LESSON,
  PCA_LESSON,
  PCA_POOL,
} from './mathLevel3'
import {
  BLACK_SCHOLES_PDE_LESSON,
  BLACK_SCHOLES_PDE_POOL,
  BROWNIAN_LESSON,
  BROWNIAN_POOL,
  ITO_LESSON,
  ITO_POOL,
  SDE_LESSON,
  SDE_POOL,
} from './mathLevel4'
import {
  BITS_LESSON,
  BITS_POOL,
  COMPLEXITY_LESSON,
  COMPLEXITY_POOL,
  PYTHON_LESSON,
  PYTHON_POOL,
  RECURSION_LESSON,
  RECURSION_POOL,
} from './csLevel1'
import {
  HASH_MAPS_POOL,
  HASH_MAP_LESSON,
  SORTING_LESSON,
  SORTING_POOL,
  STACKS_QUEUES_HEAPS_POOL,
  STACK_QUEUE_HEAP_LESSON,
  TREES_GRAPHS_POOL,
  TREE_GRAPH_LESSON,
} from './csLevel2'
import {
  DP_LESSON,
  DP_POOL,
  GRAPH_ALGORITHMS_POOL,
  GRAPH_ALGORITHM_LESSON,
  MONTE_CARLO_LESSON,
  MONTE_CARLO_POOL,
  NUMERICAL_LESSON,
  NUMERICAL_POOL,
} from './csLevel3'
import {
  CONCURRENCY_LESSON,
  CONCURRENCY_POOL,
  EXECUTION_LESSON,
  EXECUTION_POOL,
  LOW_LATENCY_LESSON,
  LOW_LATENCY_POOL,
  MATCHING_ENGINE_LESSON,
  MATCHING_ENGINE_POOL,
} from './csLevel4'
import {
  INSTRUMENTS_LESSON,
  INSTRUMENTS_POOL,
  ORDER_BOOK_LESSON,
  ORDER_BOOK_POOL,
  PNL_LESSON,
  PNL_POOL,
  TIME_VALUE_LESSON,
  TIME_VALUE_POOL,
} from './marketsLevel1'
import {
  ADVERSE_SELECTION_LESSON,
  ADVERSE_SELECTION_POOL,
  ARBITRAGE_LESSON,
  ARBITRAGE_POOL,
  KELLY_LESSON,
  KELLY_POOL,
  MARKET_MAKING_LESSON,
  MARKET_MAKING_POOL,
} from './marketsLevel2'
import {
  BINOMIAL_LESSON,
  BINOMIAL_POOL,
  BLACK_SCHOLES_LESSON,
  BLACK_SCHOLES_POOL,
  GREEKS_LESSON,
  GREEKS_POOL,
  PAYOFFS_POOL,
  PAYOFF_LESSON,
} from './marketsLevel3'
import {
  MICROSTRUCTURE_LESSON,
  MICROSTRUCTURE_POOL,
  PORTFOLIO_LESSON,
  PORTFOLIO_POOL,
  RISK_LESSON,
  RISK_POOL,
  VOLATILITY_TRADING_LESSON,
  VOLATILITY_TRADING_POOL,
} from './marketsLevel4'
import type { Lesson } from './lesson'
import {
  BAYES_LESSON,
  BAYES_POOL,
  COMBINATORICS_LESSON,
  COMBINATORICS_POOL,
  EXPECTED_VALUE_LESSON,
  EXPECTED_VALUE_POOL,
  PROBABILITY_BASICS_POOL,
  PROBABILITY_LESSON,
} from './probabilityLevel1'
import {
  DISTRIBUTIONS_LESSON,
  DISTRIBUTIONS_POOL,
  EXPECTATION_TRICKS_LESSON,
  EXPECTATION_TRICKS_POOL,
  MARKOV_LESSON,
  MARKOV_POOL,
  VARIANCE_LESSON,
  VARIANCE_POOL,
} from './probabilityLevel2'
import {
  ESTIMATION_LESSON,
  ESTIMATION_POOL,
  LIMIT_THEOREMS_LESSON,
  LIMIT_THEOREMS_POOL,
  REGRESSION_LESSON,
  REGRESSION_POOL,
  TESTING_LESSON,
  TESTING_POOL,
} from './probabilityLevel3'
import {
  MARTINGALE_LESSON,
  MARTINGALES_POOL,
  RANDOM_WALK_LESSON,
  RANDOM_WALKS_POOL,
  TIME_SERIES_LESSON,
  TIME_SERIES_POOL,
  VOLATILITY_LESSON,
  VOLATILITY_POOL,
} from './probabilityLevel4'
import { PASS_SCORE, pickQuestions, QUIZ_LENGTH, TEST_LENGTH, type QuestionPool, type TestQuestion } from './tests'

export type BookId = 'math' | 'probability' | 'cs' | 'markets'

export interface Resource {
  label: string
  url: string
}

export interface Skill {
  /** Unique across all books; used in addresses and saved mastery. */
  id: string
  name: string
  /** A short symbol drawn inside the skill's node. */
  glyph: string
  description: string
  /** Where the skill's quiz and its level's proficiency exam draw questions from. */
  pool: QuestionPool
  /** What to read before the quiz. */
  lesson: Lesson
  /** One of the skills quant trading interviews lean on most, starred in the tree. */
  essential?: boolean
}

export interface Level {
  title: string
  skills: Skill[]
  resources: Resource[]
}

export interface Book {
  id: BookId
  name: string
  subtitle: string
  emblem: 'compass' | 'dice' | 'gears' | 'scales'
  levels: Level[]
}

/** The book (and optionally skill) named in the address: "#/practice/lessons/math/derivatives". */
export interface LessonRef {
  bookId: string
  skillId: string | null
}

/** A finished 20-question skip test, passed or not. */
export interface TestAttempt {
  trackId: BookId
  level: number
  score: number
  total: number
  finishedAt: number
}

/** Mastery points per skill id, from 0 to MASTERY_MAX. */
export type Mastery = Record<string, number>

export type LevelState = 'complete' | 'open'

export const MASTERY_MAX = 100
export const POINTS_PER_RIGHT_ANSWER = 10

const KHAN = 'https://www.khanacademy.org'
const MIT = 'https://ocw.mit.edu/courses'
const WIKIPEDIA = 'https://en.wikipedia.org/wiki'

function wikipedia(title: string, page: string): Resource {
  return { label: `Wikipedia: ${title}`, url: `${WIKIPEDIA}/${page}` }
}

const MIT_PROBABILITY: Resource = {
  label: 'MIT 18.05: Probability and Statistics',
  url: `${MIT}/18-05-introduction-to-probability-and-statistics-spring-2022/`,
}
const MIT_FINANCE_MATH: Resource = {
  label: 'MIT 18.S096: Mathematics with Applications in Finance',
  url: `${MIT}/18-s096-topics-in-mathematics-with-applications-in-finance-fall-2013/`,
}
const MIT_ALGORITHMS: Resource = {
  label: 'MIT 6.006: Introduction to Algorithms',
  url: `${MIT}/6-006-introduction-to-algorithms-spring-2020/`,
}
const NEETCODE: Resource = { label: 'NeetCode roadmap', url: 'https://neetcode.io/roadmap' }
const BRAINTEASERS: Resource = { label: 'Brainteasers tab (Probability filter)', url: SCREEN_LINKS.brainteasers }
const KHAN_SERIES: Resource = { label: 'Khan Academy: Series', url: `${KHAN}/math/ap-calculus-bc/bc-series-new` }

export const BOOKS: Book[] = [
  {
    id: 'math',
    name: 'Mathematics',
    subtitle: 'From algebra to Itô',
    emblem: 'compass',
    levels: [
      {
        title: 'Foundations',
        skills: [
          {
            id: 'algebra',
            name: 'Algebra & functions',
            glyph: 'x²',
            description:
              'Solve linear equations and systems, factor quadratics, and read the discriminant: the fluency every later skill assumes.',
            pool: ALGEBRA_POOL,
            lesson: ALGEBRA_LESSON,
          },
          {
            id: 'exponents-logs',
            name: 'Exponents & logs',
            glyph: 'eˣ',
            description:
              'Fractional and negative powers, log rules, and change of base. Logs turn products into sums, which is why returns are measured with them.',
            pool: EXPONENT_LOG_POOL,
            lesson: EXPONENT_LOG_LESSON,
          },
          {
            id: 'derivatives',
            name: 'Derivatives',
            glyph: 'f′',
            description:
              'Power, product, and chain rules, derivatives of eˣ and ln x, and using them for tangent lines, maxima and minima, and concavity.',
            pool: DERIVATIVE_POOL,
            lesson: DERIVATIVE_LESSON,
          },
          {
            id: 'sequences-series',
            name: 'Sequences & series',
            essential: true,
            glyph: 'Σ',
            description:
              'Arithmetic and geometric sums, telescoping series, and when an infinite series converges. Geometric series hide inside most expected-value puzzles.',
            pool: SERIES_POOL,
            lesson: SERIES_LESSON,
          },
        ],
        resources: [
          { label: 'Khan Academy: Algebra 2', url: `${KHAN}/math/algebra2` },
          { label: 'Khan Academy: Differential Calculus', url: `${KHAN}/math/differential-calculus` },
          { label: '3Blue1Brown: Essence of Calculus', url: 'https://www.3blue1brown.com/topics/calculus' },
          KHAN_SERIES,
          { label: 'Paul’s Online Math Notes', url: 'https://tutorial.math.lamar.edu/' },
        ],
      },
      {
        title: 'Calculus',
        skills: [
          {
            id: 'integration',
            name: 'Integration',
            glyph: '∫',
            description:
              'Antiderivatives, u-substitution, integration by parts, and definite integrals as areas and as probabilities under a density.',
            pool: INTEGRATION_POOL,
            lesson: INTEGRATION_LESSON,
          },
          {
            id: 'taylor-series',
            name: 'Taylor series & limits',
            essential: true,
            glyph: '≈',
            description:
              'Approximate eˣ, ln(1 + x), and √(1 + x) with polynomials, and evaluate limits with expansions and L’Hôpital’s rule. Behind every fast mental estimate.',
            pool: TAYLOR_POOL,
            lesson: TAYLOR_LESSON,
          },
          {
            id: 'multivariable',
            name: 'Multivariable calculus',
            glyph: '∇',
            description:
              'Partial derivatives, gradients, the Hessian, and double integrals, such as the chance one uniform random number beats another.',
            pool: MULTIVARIABLE_POOL,
            lesson: MULTIVARIABLE_LESSON,
          },
          {
            id: 'optimization',
            name: 'Constrained optimization',
            glyph: 'max',
            description:
              'Maximize under constraints with Lagrange multipliers, and see why convex problems have a single answer: the math of building portfolios.',
            pool: OPTIMIZATION_POOL,
            lesson: OPTIMIZATION_LESSON,
          },
        ],
        resources: [
          { label: 'Khan Academy: Integral Calculus', url: `${KHAN}/math/integral-calculus` },
          KHAN_SERIES,
          { label: 'Khan Academy: Multivariable Calculus', url: `${KHAN}/math/multivariable-calculus` },
          { label: 'MIT 18.02SC: Multivariable Calculus', url: `${MIT}/18-02sc-multivariable-calculus-fall-2010/` },
          wikipedia('Lagrange multiplier', 'Lagrange_multiplier'),
        ],
      },
      {
        title: 'Linear algebra',
        skills: [
          {
            id: 'matrices',
            name: 'Matrices & linear systems',
            glyph: 'Ax',
            description: 'Matrix multiplication, determinants, inverses, rank, and solving Ax = b.',
            pool: MATRICES_POOL,
            lesson: MATRIX_LESSON,
          },
          {
            id: 'eigenvalues',
            name: 'Eigenvalues & diagonalization',
            glyph: 'λ',
            description:
              'Eigenvectors, diagonalization, and matrix powers: the long-run behavior of Markov chains and the stability of linear systems.',
            pool: EIGENVALUES_POOL,
            lesson: EIGENVALUE_LESSON,
          },
          {
            id: 'svd-pca',
            name: 'SVD & PCA',
            glyph: 'PCA',
            description:
              'Singular value decomposition and principal component analysis: boiling a yield curve or a thousand stocks down to a few driving factors.',
            pool: PCA_POOL,
            lesson: PCA_LESSON,
          },
          {
            id: 'covariance-matrices',
            name: 'Covariance matrices',
            essential: true,
            glyph: 'Σ⁻¹',
            description:
              'Symmetric positive-definite matrices, Cholesky decomposition for simulating correlated variables, and a portfolio’s variance wᵀΣw.',
            pool: COVARIANCE_POOL,
            lesson: COVARIANCE_LESSON,
          },
        ],
        resources: [
          { label: '3Blue1Brown: Essence of Linear Algebra', url: 'https://www.3blue1brown.com/topics/linear-algebra' },
          { label: 'Khan Academy: Linear Algebra', url: `${KHAN}/math/linear-algebra` },
          { label: 'MIT 18.06: Linear Algebra', url: `${MIT}/18-06-linear-algebra-spring-2010/` },
          wikipedia('Singular value decomposition', 'Singular_value_decomposition'),
          wikipedia('Principal component analysis', 'Principal_component_analysis'),
        ],
      },
      {
        title: 'Stochastic calculus',
        skills: [
          {
            id: 'brownian-motion',
            name: 'Brownian motion',
            glyph: 'Wₜ',
            description:
              'The random walk in continuous time: independent normal increments, variance that grows with time, quadratic variation, and the reflection principle.',
            pool: BROWNIAN_POOL,
            lesson: BROWNIAN_LESSON,
          },
          {
            id: 'ito-lemma',
            name: 'Itô’s lemma',
            glyph: 'dW',
            description:
              'The chain rule for random processes, with the extra ½σ² term ordinary calculus misses: the key step in deriving option prices.',
            pool: ITO_POOL,
            lesson: ITO_LESSON,
          },
          {
            id: 'sdes',
            name: 'SDEs & geometric Brownian motion',
            glyph: 'dS',
            description:
              'Stochastic differential equations, geometric Brownian motion as a model for stock prices, and the Ornstein–Uhlenbeck process for mean reversion.',
            pool: SDE_POOL,
            lesson: SDE_LESSON,
          },
          {
            id: 'black-scholes-pde',
            name: 'Black–Scholes PDE',
            glyph: '∂ₜ',
            description:
              'Derive the Black–Scholes equation from a hedged portfolio, connect it to the heat equation, and solve it numerically with finite differences.',
            pool: BLACK_SCHOLES_PDE_POOL,
            lesson: BLACK_SCHOLES_PDE_LESSON,
          },
        ],
        resources: [
          MIT_FINANCE_MATH,
          wikipedia('Brownian motion', 'Brownian_motion'),
          wikipedia('Itô’s lemma', 'It%C3%B4%27s_lemma'),
          wikipedia('Geometric Brownian motion', 'Geometric_Brownian_motion'),
          wikipedia('Black–Scholes equation', 'Black%E2%80%93Scholes_equation'),
          wikipedia('Finite difference method', 'Finite_difference_method'),
        ],
      },
    ],
  },
  {
    id: 'probability',
    name: 'Probability & Statistics',
    subtitle: 'From dice to GARCH',
    emblem: 'dice',
    levels: [
      {
        title: 'Foundations',
        skills: [
          {
            id: 'combinatorics',
            name: 'Combinatorics',
            essential: true,
            glyph: 'nCk',
            description:
              'Permutations, combinations, stars and bars, and counting the complement. Most dice and card questions start here.',
            pool: COMBINATORICS_POOL,
            lesson: COMBINATORICS_LESSON,
          },
          {
            id: 'probability-basics',
            name: 'Probability & independence',
            glyph: 'P',
            description:
              'Equally likely outcomes, independence versus mutual exclusion, inclusion–exclusion, and the chance of “at least one.”',
            pool: PROBABILITY_BASICS_POOL,
            lesson: PROBABILITY_LESSON,
          },
          {
            id: 'conditional-bayes',
            name: 'Conditional probability & Bayes',
            essential: true,
            glyph: 'P|',
            description:
              'Update on new information: conditional probability, the law of total probability, and Bayes’ theorem (Monty Hall, false positives).',
            pool: BAYES_POOL,
            lesson: BAYES_LESSON,
          },
          {
            id: 'expected-value',
            name: 'Expected value',
            essential: true,
            glyph: 'E',
            description:
              'Price a game by its expected value, decide what you’d pay to play, and choose when to stop: the core of trading interviews.',
            pool: EXPECTED_VALUE_POOL,
            lesson: EXPECTED_VALUE_LESSON,
          },
        ],
        resources: [
          { label: 'Khan Academy: Statistics and Probability', url: `${KHAN}/math/statistics-probability` },
          { label: 'Seeing Theory (visual probability)', url: 'https://seeing-theory.brown.edu/' },
          BRAINTEASERS,
        ],
      },
      {
        title: 'Random variables',
        skills: [
          {
            id: 'distributions',
            name: 'Common distributions',
            glyph: 'μσ',
            description:
              'Binomial, geometric, Poisson, uniform, exponential, and normal: when each one appears, and their means and variances.',
            pool: DISTRIBUTIONS_POOL,
            lesson: DISTRIBUTIONS_LESSON,
          },
          {
            id: 'variance-covariance',
            name: 'Variance & covariance',
            glyph: 'σ²',
            description:
              'Variance, standard deviation, covariance, correlation, and the variance of a sum: why diversification lowers risk.',
            pool: VARIANCE_POOL,
            lesson: VARIANCE_LESSON,
          },
          {
            id: 'expectation-tricks',
            name: 'Expectation tricks',
            essential: true,
            glyph: 'E[Σ]',
            description:
              'Linearity of expectation, indicator variables, symmetry, and conditioning, which crack “expected number of …” puzzles in a line.',
            pool: EXPECTATION_TRICKS_POOL,
            lesson: EXPECTATION_TRICKS_LESSON,
          },
          {
            id: 'markov-chains',
            name: 'Markov chains & waiting times',
            essential: true,
            glyph: '⇄',
            description:
              'Set up states and solve for expected waiting times and hitting probabilities, such as the expected flips until two heads in a row.',
            pool: MARKOV_POOL,
            lesson: MARKOV_LESSON,
          },
        ],
        resources: [
          MIT_PROBABILITY,
          {
            label: 'MIT 6.041SC: Probabilistic Systems Analysis',
            url: `${MIT}/6-041sc-probabilistic-systems-analysis-and-applied-probability-fall-2013/`,
          },
          wikipedia('Markov chain', 'Markov_chain'),
          BRAINTEASERS,
        ],
      },
      {
        title: 'Statistics',
        skills: [
          {
            id: 'limit-theorems',
            name: 'LLN & CLT',
            glyph: 'x̄',
            description:
              'The law of large numbers and the central limit theorem: why averages settle down, why sums look normal, and the standard error.',
            pool: LIMIT_THEOREMS_POOL,
            lesson: LIMIT_THEOREMS_LESSON,
          },
          {
            id: 'estimation',
            name: 'Estimation',
            glyph: 'θ̂',
            description: 'Maximum likelihood, the bias and variance of estimators, and the method of moments.',
            pool: ESTIMATION_POOL,
            lesson: ESTIMATION_LESSON,
          },
          {
            id: 'hypothesis-testing',
            name: 'Hypothesis tests & intervals',
            glyph: 'p',
            description:
              'Confidence intervals, p-values, type I and II errors, and why testing many strategies at once crowns false winners.',
            pool: TESTING_POOL,
            lesson: TESTING_LESSON,
          },
          {
            id: 'regression',
            name: 'Linear regression',
            glyph: 'β',
            description:
              'Least squares, reading coefficients and R², and pitfalls like multicollinearity, overfitting, and look-ahead bias.',
            pool: REGRESSION_POOL,
            lesson: REGRESSION_LESSON,
          },
        ],
        resources: [
          MIT_PROBABILITY,
          { label: 'MIT 18.650: Statistics for Applications', url: `${MIT}/18-650-statistics-for-applications-fall-2016/` },
          wikipedia('Central limit theorem', 'Central_limit_theorem'),
          wikipedia('Maximum likelihood estimation', 'Maximum_likelihood_estimation'),
        ],
      },
      {
        title: 'Stochastic processes',
        skills: [
          {
            id: 'martingales',
            name: 'Martingales & optional stopping',
            essential: true,
            glyph: 'Mₜ',
            description:
              'Fair games made precise: martingales, stopping times, and the optional stopping theorem, which solves many gambling problems in one line.',
            pool: MARTINGALES_POOL,
            lesson: MARTINGALE_LESSON,
          },
          {
            id: 'random-walks',
            name: 'Random walks & gambler’s ruin',
            glyph: '±1',
            description:
              'Ruin probabilities, expected duration, and the reflection principle, for walks with and without drift.',
            pool: RANDOM_WALKS_POOL,
            lesson: RANDOM_WALK_LESSON,
          },
          {
            id: 'time-series',
            name: 'Time series',
            glyph: 'AR',
            description:
              'Stationarity, autocorrelation, and AR, MA, and ARMA models; testing for mean reversion and unit roots.',
            pool: TIME_SERIES_POOL,
            lesson: TIME_SERIES_LESSON,
          },
          {
            id: 'volatility-models',
            name: 'Volatility models',
            glyph: 'σₜ',
            description:
              'Volatility clustering and fat tails, ARCH and GARCH models, and forecasting tomorrow’s volatility from today’s.',
            pool: VOLATILITY_POOL,
            lesson: VOLATILITY_LESSON,
          },
        ],
        resources: [
          MIT_FINANCE_MATH,
          wikipedia('Optional stopping theorem', 'Optional_stopping_theorem'),
          wikipedia('Gambler’s ruin', 'Gambler%27s_ruin'),
          { label: 'Forecasting: Principles and Practice', url: 'https://otexts.com/fpp3/' },
          wikipedia('ARMA models', 'Autoregressive_moving-average_model'),
          wikipedia('ARCH and GARCH', 'Autoregressive_conditional_heteroskedasticity'),
        ],
      },
    ],
  },
  {
    id: 'cs',
    name: 'Computer Science',
    subtitle: 'From Python to microseconds',
    emblem: 'gears',
    levels: [
      {
        title: 'Foundations',
        skills: [
          {
            id: 'python',
            name: 'Python fundamentals',
            glyph: 'py',
            description:
              'Lists, dictionaries, loops, functions, and comprehensions: enough to write a clean solution quickly in an interview.',
            pool: PYTHON_POOL,
            lesson: PYTHON_LESSON,
          },
          {
            id: 'complexity',
            name: 'Big-O',
            essential: true,
            glyph: 'O(n)',
            description: 'Time and space complexity: compare algorithms before writing them, and know what O(n log n) buys you.',
            pool: COMPLEXITY_POOL,
            lesson: COMPLEXITY_LESSON,
          },
          {
            id: 'recursion',
            name: 'Recursion',
            glyph: 'f(f)',
            description: 'Break a problem into smaller copies of itself: base cases, the call stack, and memoization.',
            pool: RECURSION_POOL,
            lesson: RECURSION_LESSON,
          },
          {
            id: 'bits',
            name: 'Bit manipulation',
            glyph: '&',
            description:
              'Binary, two’s complement, masks and shifts, and tricks like x & (x − 1). Common in quant developer screens.',
            pool: BITS_POOL,
            lesson: BITS_LESSON,
          },
        ],
        resources: [
          { label: 'The Python Tutorial', url: 'https://docs.python.org/3/tutorial/' },
          { label: 'Big-O Cheat Sheet', url: 'https://www.bigocheatsheet.com/' },
          { label: 'Khan Academy: Algorithms', url: `${KHAN}/computing/computer-science/algorithms` },
          wikipedia('Bitwise operation', 'Bitwise_operation'),
        ],
      },
      {
        title: 'Data structures',
        skills: [
          {
            id: 'hash-maps',
            name: 'Hash maps & sets',
            essential: true,
            glyph: '#',
            description: 'Constant-time lookup and counting: the answer to a large share of coding questions.',
            pool: HASH_MAPS_POOL,
            lesson: HASH_MAP_LESSON,
          },
          {
            id: 'stacks-queues-heaps',
            name: 'Stacks, queues & heaps',
            glyph: '[ ]',
            description:
              'Last in first out, first in first out, and priority queues. A heap keeps an order book’s best price on top.',
            pool: STACKS_QUEUES_HEAPS_POOL,
            lesson: STACK_QUEUE_HEAP_LESSON,
          },
          {
            id: 'trees-graphs',
            name: 'Trees & graphs',
            glyph: 'BST',
            description: 'Binary search trees, traversal orders, and representing graphs with adjacency lists.',
            pool: TREES_GRAPHS_POOL,
            lesson: TREE_GRAPH_LESSON,
          },
          {
            id: 'sorting-searching',
            name: 'Sorting & binary search',
            glyph: 'log n',
            description: 'Merge sort, quicksort, and binary search, both on sorted data and on the answer itself.',
            pool: SORTING_POOL,
            lesson: SORTING_LESSON,
          },
        ],
        resources: [NEETCODE, MIT_ALGORITHMS],
      },
      {
        title: 'Algorithms',
        skills: [
          {
            id: 'graph-algorithms',
            name: 'Graph algorithms',
            glyph: 'BFS',
            description:
              'BFS, DFS, topological sort, and shortest paths with Dijkstra and Bellman–Ford, which finds currency arbitrage cycles.',
            pool: GRAPH_ALGORITHMS_POOL,
            lesson: GRAPH_ALGORITHM_LESSON,
          },
          {
            id: 'dynamic-programming',
            name: 'Dynamic programming',
            essential: true,
            glyph: 'DP',
            description: 'Turn exponential searches into tables: knapsack, edit distance, and optimal-stopping games.',
            pool: DP_POOL,
            lesson: DP_LESSON,
          },
          {
            id: 'monte-carlo',
            name: 'Monte Carlo & NumPy',
            essential: true,
            glyph: 'MC',
            description:
              'Simulate a puzzle to check your answer, price an option by simulation, and vectorize with NumPy for speed.',
            pool: MONTE_CARLO_POOL,
            lesson: MONTE_CARLO_LESSON,
          },
          {
            id: 'numerical-methods',
            name: 'Numerical methods',
            glyph: '√',
            description:
              'Root finding with bisection and Newton’s method (to back out implied volatility), numerical integration, and floating-point error.',
            pool: NUMERICAL_POOL,
            lesson: NUMERICAL_LESSON,
          },
        ],
        resources: [
          NEETCODE,
          MIT_ALGORITHMS,
          { label: 'NumPy: the absolute basics', url: 'https://numpy.org/doc/stable/user/absolute_beginners.html' },
          wikipedia('Monte Carlo method', 'Monte_Carlo_method'),
        ],
      },
      {
        title: 'Low-latency systems',
        skills: [
          {
            id: 'concurrency',
            name: 'Concurrency & threading',
            glyph: '∥',
            description:
              'Threads, locks, race conditions, deadlock, and lock-free queues for passing market data between threads.',
            pool: CONCURRENCY_POOL,
            lesson: CONCURRENCY_LESSON,
          },
          {
            id: 'low-latency',
            name: 'Memory & low latency',
            glyph: 'μs',
            description:
              'Caches, memory layout, and branch prediction, and why trading systems avoid allocations and system calls on the hot path.',
            pool: LOW_LATENCY_POOL,
            lesson: LOW_LATENCY_LESSON,
          },
          {
            id: 'matching-engine',
            name: 'Matching engine design',
            glyph: '⇆',
            description:
              'Build an order book that adds, cancels, and matches orders by price-time priority, with fast lookups by price and order id.',
            pool: MATCHING_ENGINE_POOL,
            lesson: MATCHING_ENGINE_LESSON,
          },
          {
            id: 'trading-pipelines',
            name: 'Market data & execution',
            glyph: 'I/O',
            description:
              'From exchange feed to order: parsing market data, risk checks, and execution, and measuring latency at every step.',
            pool: EXECUTION_POOL,
            lesson: EXECUTION_LESSON,
          },
        ],
        resources: [
          {
            label: 'MIT 6.172: Performance Engineering',
            url: `${MIT}/6-172-performance-engineering-of-software-systems-fall-2018/`,
          },
          {
            label: 'Carl Cook: When a Microsecond Is an Eternity (CppCon)',
            url: 'https://www.youtube.com/watch?v=NH1Tta7purM',
          },
          { label: 'Python: threading', url: 'https://docs.python.org/3/library/threading.html' },
          wikipedia('CPU cache', 'CPU_cache'),
          wikipedia('Order matching system', 'Order_matching_system'),
        ],
      },
    ],
  },
  {
    id: 'markets',
    name: 'Markets',
    subtitle: 'From the order book to the vol surface',
    emblem: 'scales',
    levels: [
      {
        title: 'Market mechanics',
        skills: [
          {
            id: 'order-book',
            name: 'Order book & spread',
            essential: true,
            glyph: 'bid',
            description: 'Bids, asks, the spread, and the mid; limit versus market orders, and how an order book fills.',
            pool: ORDER_BOOK_POOL,
            lesson: ORDER_BOOK_LESSON,
          },
          {
            id: 'positions-pnl',
            name: 'Positions & P&L',
            glyph: 'P&L',
            description:
              'Long and short positions, realized versus unrealized P&L, and tracking a position through a series of trades.',
            pool: PNL_POOL,
            lesson: PNL_LESSON,
          },
          {
            id: 'time-value',
            name: 'Time value of money',
            glyph: 'PV',
            description:
              'Interest, discounting, present value, and continuous compounding: a dollar later is worth less than a dollar now.',
            pool: TIME_VALUE_POOL,
            lesson: TIME_VALUE_LESSON,
          },
          {
            id: 'instruments',
            name: 'Stocks, bonds & futures',
            glyph: 'F',
            description:
              'What each instrument is, how bond prices move against yields, and how futures are priced from spot with the cost of carry.',
            pool: INSTRUMENTS_POOL,
            lesson: INSTRUMENTS_LESSON,
          },
        ],
        resources: [
          {
            label: 'Zerodha Varsity: Introduction to Stock Markets',
            url: 'https://zerodha.com/varsity/module/introduction-to-stock-markets/',
          },
          wikipedia('Bid–ask spread', 'Bid%E2%80%93ask_spread'),
          wikipedia('Order book', 'Order_book'),
          wikipedia('Time value of money', 'Time_value_of_money'),
          wikipedia('Futures contract', 'Futures_contract'),
        ],
      },
      {
        title: 'Trading',
        skills: [
          {
            id: 'market-making',
            name: 'Making markets',
            essential: true,
            glyph: '±',
            description:
              'Quote a two-sided market around your fair value, choose its width, and earn edge on every trade.',
            pool: MARKET_MAKING_POOL,
            lesson: MARKET_MAKING_LESSON,
          },
          {
            id: 'adverse-selection',
            name: 'Adverse selection & inventory',
            essential: true,
            glyph: '!',
            description:
              'Why the trades you get are often the ones you didn’t want, and how to skew your quotes to manage inventory.',
            pool: ADVERSE_SELECTION_POOL,
            lesson: ADVERSE_SELECTION_LESSON,
          },
          {
            id: 'kelly',
            name: 'Bet sizing & Kelly',
            essential: true,
            glyph: 'f*',
            description:
              'How much to bet when you have an edge: the Kelly criterion, fractional Kelly, and the risk of ruin.',
            pool: KELLY_POOL,
            lesson: KELLY_LESSON,
          },
          {
            id: 'arbitrage',
            name: 'Arbitrage',
            glyph: '$',
            description: 'No-arbitrage pricing, spotting free money in mispriced quotes, and why it disappears so fast.',
            pool: ARBITRAGE_POOL,
            lesson: ARBITRAGE_LESSON,
          },
        ],
        resources: [
          wikipedia('Market maker', 'Market_maker'),
          wikipedia('Adverse selection', 'Adverse_selection'),
          wikipedia('Kelly criterion', 'Kelly_criterion'),
          wikipedia('Arbitrage', 'Arbitrage'),
        ],
      },
      {
        title: 'Options',
        skills: [
          {
            id: 'option-payoffs',
            name: 'Payoffs & put–call parity',
            essential: true,
            glyph: 'C−P',
            description:
              'Calls, puts, spreads, and straddles as payoff diagrams, and put–call parity: C − P = S − K·e^(−rT).',
            pool: PAYOFFS_POOL,
            lesson: PAYOFF_LESSON,
          },
          {
            id: 'binomial-trees',
            name: 'Binomial trees',
            glyph: '⋔',
            description:
              'Price options by replication in one-step and multi-step trees, and watch risk-neutral probabilities appear.',
            pool: BINOMIAL_POOL,
            lesson: BINOMIAL_LESSON,
          },
          {
            id: 'black-scholes',
            name: 'Black–Scholes & implied vol',
            glyph: 'BS',
            description:
              'The Black–Scholes formula and its assumptions, and implied volatility as the market’s price of uncertainty.',
            pool: BLACK_SCHOLES_POOL,
            lesson: BLACK_SCHOLES_LESSON,
          },
          {
            id: 'greeks',
            name: 'The Greeks',
            essential: true,
            glyph: 'Δ',
            description: 'Delta, gamma, theta, and vega: how an option’s value moves, and how to hedge with them.',
            pool: GREEKS_POOL,
            lesson: GREEKS_LESSON,
          },
        ],
        resources: [
          { label: 'Zerodha Varsity: Option Theory', url: 'https://zerodha.com/varsity/module/option-theory/' },
          {
            label: 'Khan Academy: Derivative Securities',
            url: `${KHAN}/economics-finance-domain/core-finance/derivative-securities`,
          },
          wikipedia('Put–call parity', 'Put%E2%80%93call_parity'),
          wikipedia('Binomial options pricing', 'Binomial_options_pricing_model'),
          wikipedia('Greeks', 'Greeks_(finance)'),
          wikipedia('Implied volatility', 'Implied_volatility'),
        ],
      },
      {
        title: 'The desk',
        skills: [
          {
            id: 'volatility-trading',
            name: 'Volatility trading',
            glyph: 'σ',
            description:
              'The volatility smile and skew, term structure, and trading volatility itself with straddles and gamma scalping.',
            pool: VOLATILITY_TRADING_POOL,
            lesson: VOLATILITY_TRADING_LESSON,
          },
          {
            id: 'portfolio-theory',
            name: 'Portfolio theory',
            glyph: 'SR',
            description: 'Mean–variance optimization, the efficient frontier, CAPM and beta, and the Sharpe ratio.',
            pool: PORTFOLIO_POOL,
            lesson: PORTFOLIO_LESSON,
          },
          {
            id: 'risk-management',
            name: 'Risk: VaR & CVaR',
            glyph: 'VaR',
            description:
              'Value at risk, expected shortfall, and stress tests, and why tail risk breaks models built on the normal distribution.',
            pool: RISK_POOL,
            lesson: RISK_LESSON,
          },
          {
            id: 'microstructure',
            name: 'Market microstructure',
            glyph: 'λ',
            description:
              'How prices form from order flow: price impact, informed versus uninformed traders, and the Kyle and Glosten–Milgrom models.',
            pool: MICROSTRUCTURE_POOL,
            lesson: MICROSTRUCTURE_LESSON,
          },
        ],
        resources: [
          wikipedia('Volatility smile', 'Volatility_smile'),
          wikipedia('Modern portfolio theory', 'Modern_portfolio_theory'),
          wikipedia('Value at risk', 'Value_at_risk'),
          wikipedia('Expected shortfall', 'Expected_shortfall'),
          wikipedia('Market microstructure', 'Market_microstructure'),
        ],
      },
    ],
  },
]

export function skillCount(book: Book): number {
  return book.levels.reduce((count, level) => count + level.skills.length, 0)
}

export function essentialCount(book: Book): number {
  return book.levels.reduce((count, level) => count + level.skills.filter((skill) => skill.essential).length, 0)
}

export const SKILL_COUNT = BOOKS.reduce((count, book) => count + skillCount(book), 0)

export function bookLink(bookId: string): string {
  return `${SCREEN_LINKS.lessons}/${bookId}`
}

export function skillLink(bookId: string, skillId: string): string {
  return `${bookLink(bookId)}/${skillId}`
}

export function findBook(bookId: string): Book | null {
  return BOOKS.find((book) => book.id === bookId) ?? null
}

/** A skill and the level (1-based) it sits in, within one book. */
export function findSkill(book: Book, skillId: string): { skill: Skill; levelNumber: number } | null {
  for (const [index, level] of book.levels.entries()) {
    const skill = level.skills.find((candidate) => candidate.id === skillId)
    if (skill) return { skill, levelNumber: index + 1 }
  }
  return null
}

export function masteryOf(mastery: Mastery, skillId: string): number {
  return Math.min(MASTERY_MAX, mastery[skillId] ?? 0)
}

export function isMastered(mastery: Mastery, skillId: string): boolean {
  return masteryOf(mastery, skillId) >= MASTERY_MAX
}

/** Adds a quiz's points to a skill; points never go down or past the maximum. */
export function addMastery(mastery: Mastery, skillId: string, rightAnswers: number): Mastery {
  return { ...mastery, [skillId]: Math.min(MASTERY_MAX, masteryOf(mastery, skillId) + rightAnswers * POINTS_PER_RIGHT_ANSWER) }
}

export function hasPassedTest(attempts: TestAttempt[], bookId: string, level: number): boolean {
  return attempts.some((attempt) => attempt.trackId === bookId && attempt.level === level && attempt.score >= PASS_SCORE)
}

/** A level is complete when every skill in it is mastered, or its skip test was passed. */
export function isLevelComplete(book: Book, levelNumber: number, mastery: Mastery, attempts: TestAttempt[]): boolean {
  const level = book.levels[levelNumber - 1]
  return level.skills.every((skill) => isMastered(mastery, skill.id)) || hasPassedTest(attempts, book.id, levelNumber)
}

/** Every level is open from the start, so a level that's too basic can be skipped; it stays open until complete. */
export function levelState(book: Book, levelNumber: number, mastery: Mastery, attempts: TestAttempt[]): LevelState {
  return isLevelComplete(book, levelNumber, mastery, attempts) ? 'complete' : 'open'
}

export function masteredCount(book: Book, mastery: Mastery): number {
  return book.levels.reduce(
    (count, level) => count + level.skills.filter((skill) => isMastered(mastery, skill.id)).length,
    0,
  )
}

export function buildQuiz(skill: Skill, random: RandomInt = randomInt): TestQuestion[] {
  return pickQuestions(skill.pool, QUIZ_LENGTH, skill.name, random)
}

/** The skip test: the same number of questions from each of the level's skills. */
export function buildLevelTest(level: Level, random: RandomInt = randomInt): TestQuestion[] {
  const perSkill = TEST_LENGTH / level.skills.length
  return level.skills.flatMap((skill) => pickQuestions(skill.pool, perSkill, skill.name, random))
}
