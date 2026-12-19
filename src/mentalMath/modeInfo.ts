import type { GameMode } from './questions'

export interface ModeInfo {
  /** What the mode drills and why it matters for trading tests. */
  summary: string
  /** The kinds of questions it asks, with an example of each. */
  questions: string[]
  /** Shortcuts that make those questions fast. */
  tips: string[]
}

/** Shown behind each mode's (i) button. Written from trading-test prep guides (see PLAN.md). */
export const MODE_INFO: Record<GameMode, ModeInfo> = {
  zetamac: {
    summary:
      'The default game from arithmetic.zetamac.com, the standard warm-up for trading interviews. Prep guides commonly treat a 2-minute score under 40 as unprepared and 70+ as safe.',
    questions: [
      'Addition and subtraction with numbers from 2 to 100: 47 + 38, 85 − 47',
      'Multiplication and division with one number from 2 to 12 and the other from 2 to 100: 9 × 64, 576 ÷ 9',
    ],
    tips: [
      'Add left to right: 47 + 38 = 77 + 8 = 85.',
      'Treat division as multiplication backwards: 576 ÷ 9 asks what times 9 is 576.',
      'Subtract by counting up: 85 − 47 is 3 up to 50, then 35 more, so 38.',
    ],
  },
  fractions: {
    summary:
      'Switching between fractions, decimals, and percents without thinking. Flow Traders’ test leans on this heavily, and it’s how prices and odds get quoted on a desk.',
    questions: [
      'Fraction → decimal: 7/8 = 0.875, and repeating ones to 3 decimal places (2/3 ≈ 0.667)',
      'Fraction → percent: 3/8 = 37.5%, and repeating ones to 1 decimal place (1/6 ≈ 16.7%)',
      'Fraction of a number: 3/8 of 64 = 24',
      'Adding, subtracting, and multiplying fractions: 1/3 + 1/6 = 1/2',
    ],
    tips: [
      'Know the eighths cold: 1/8 = 0.125, 3/8 = 0.375, 5/8 = 0.625, 7/8 = 0.875.',
      'Sixteenths are half an eighth: 1/16 = 0.0625, 3/16 = 0.1875.',
      'Sixths and twelfths come from thirds: 1/6 ≈ 0.167, 1/12 ≈ 0.083, 5/12 ≈ 0.417.',
      'Sevenths cycle through the digits 142857: 1/7 ≈ 0.143, 2/7 ≈ 0.286, 3/7 ≈ 0.429.',
      'Ninths repeat their numerator: 4/9 = 0.444…; elevenths are multiples of 0.0909…',
    ],
  },
  percentages: {
    summary:
      'The arithmetic behind returns, P&L, and edges: what a percent of something is, how much a price moved, and working backwards from a percent.',
    questions: [
      'Percent of: 15% of 240 = 36, including swap-trick ones like 16% of 25',
      'Percent change: 80 → 92 is +15%',
      'What percent: 45 is what % of 180? 25%',
      'Reverse percent: 45 is 15% of ? 300',
    ],
    tips: [
      'x% of y is y% of x: 16% of 25 = 25% of 16 = 4.',
      'Build from 10% and 1%: 15% of 240 is 24 + 12 = 36.',
      'Percent change is (new − old) ÷ old: (92 − 80) ÷ 80 = 15%.',
      'Reverse percent divides: 45 ÷ 0.15 = 300.',
    ],
  },
  decimals: {
    summary:
      'Decimal arithmetic in the style of Optiver’s 80-in-8 and Flow Traders’ decimal section, including Optiver’s missing-number questions, which many candidates find the hardest.',
    questions: [
      'Decimal multiplication: 8.5 × 14.4, 0.25 × 48, 6.5 × 7',
      'Decimal division: 3.6 ÷ 0.4 = 9',
      'Missing numbers: 66 × ? = 138.6, ? ÷ 0.4 = 9',
      'Decimal addition and subtraction: 12.75 + 3.6',
    ],
    tips: [
      'Multiply as whole numbers, then place the point: 8.5 × 14.4 = 85 × 144 ÷ 100 = 122.4.',
      'Shift both numbers to divide by a decimal: 3.6 ÷ 0.4 = 36 ÷ 4.',
      'A missing factor is a division: 66 × ? = 138.6 means 138.6 ÷ 66 = 2.1.',
      'Quarters are easy: × 0.25 is ÷ 4, × 0.75 is ÷ 4 × 3.',
    ],
  },
  big: {
    summary:
      'The slower multi-step questions that separate scores: two-digit products, squares, and long division, as in Optiver’s harder questions and Flow Traders’ large-number section.',
    questions: [
      'Two-digit × two-digit and three-digit × one-digit: 47 × 23, 368 × 7',
      'Squares from 11² to 30², and ones ending in 5 up to 95²',
      'Long division that comes out even: 1872 ÷ 48 = 39',
    ],
    tips: [
      'Split one factor: 84 × 26 = 84 × 25 + 84 = 2100 + 84 = 2184.',
      'Square from a round number: 28² = 30² − 2·2·30 + 4 = 784.',
      'Ending in 5: for 65², multiply 6 × 7 = 42 and append 25: 4225.',
      'Near-squares: 47 × 53 = 50² − 3² = 2491.',
    ],
  },
  combined: {
    summary:
      'Every question type from the other five modes, mixed at random. It’s the closest to a real test, where you can’t settle into one kind of question.',
    questions: ['Anything from Zetamac, Fractions, Percentages, Decimals, and Big × and squares'],
    tips: ['Watch the format hint under the answer box: it says when a decimal, percent, or fraction is expected.'],
  },
}
