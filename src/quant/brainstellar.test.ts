import { describe, expect, it } from 'vitest'
import { parsePuzzleHtml } from './brainstellar'

describe('parsePuzzleHtml', () => {
  it('splits a puzzle into its question, hint, answer, and solution', () => {
    const content = parsePuzzleHtml(
      '<h2>Question</h2>\n<p>Switch doors?</p>\n<h2>Hint</h2>\n<p>The host knows.</p>\n<h2>Answer</h2>\n<p>2/3</p>\n<h2>Solution</h2>\n<p>Because…</p>',
    )
    expect(content).toEqual({
      question: '<p>Switch doors?</p>',
      hint: '<p>The host knows.</p>',
      answer: '<p>2/3</p>',
      solution: '<p>Because…</p>',
    })
  })

  it('removes scripts, event handlers, and inline styles from the other site’s HTML', () => {
    const { question } = parsePuzzleHtml(
      '<h2>Question</h2><p style="color:red" onclick="steal()">Hi<script>steal()</script><img src="x" onerror="steal()"></p>',
    )
    expect(question).not.toMatch(/script|onclick|onerror|style=/)
    expect(question).toContain('Hi')
  })

  it('keeps math as MathML and drops KaTeX’s duplicate copy', () => {
    const { answer } = parsePuzzleHtml(
      '<h2>Question</h2><p>Q</p><h2>Answer</h2><p><span class="katex"><span class="katex-mathml"><math><mn>2</mn></math></span><span class="katex-html">2</span></span></p>',
    )
    expect(answer).toContain('<math')
    expect(answer).not.toContain('katex-html')
  })

  it('points images and links back at brainstellar.com, opening links in a new tab', () => {
    const { question } = parsePuzzleHtml(
      '<h2>Question</h2><p><img src="/static/barrel.png" alt="barrel"><a href="/puzzles/2">next</a></p>',
    )
    expect(question).toContain('src="https://brainstellar.com/static/barrel.png"')
    expect(question).toContain('href="https://brainstellar.com/puzzles/2"')
    expect(question).toContain('target="_blank"')
  })

  it('rejects a page with no question', () => {
    expect(() => parsePuzzleHtml('<p>Not a puzzle</p>')).toThrow()
  })
})
