import DOMPurify from 'dompurify'

const SITE = 'https://brainstellar.com'

export function puzzlePageUrl(id: number): string {
  return `${SITE}/puzzles/${id}`
}

/** The JSON Brainstellar's own pages load; it allows requests from other sites. */
function puzzleDataUrl(id: number): string {
  return `${SITE}/page-data/puzzles/${id}/page-data.json`
}

/** Each part of a puzzle as sanitized HTML, ready to display. */
export interface PuzzleContent {
  question: string
  hint: string
  answer: string
  solution: string
}

type Section = keyof PuzzleContent

const SECTIONS: Section[] = ['question', 'hint', 'answer', 'solution']

function sectionNamed(heading: string): Section | undefined {
  return SECTIONS.find((section) => section === heading.trim().toLowerCase())
}

/**
 * Splits a puzzle's HTML at its "Question", "Hint", "Answer", and "Solution" headings.
 * The HTML comes from another site, so it is sanitized first: no scripts, event handlers,
 * or inline styles. Math is kept as MathML (which browsers draw) and KaTeX's duplicate
 * styled copy is dropped. Images and links are pointed back at brainstellar.com.
 */
export function parsePuzzleHtml(html: string): PuzzleContent {
  const fragment = DOMPurify.sanitize(html, {
    FORBID_ATTR: ['style', 'srcset', 'sizes'],
    RETURN_DOM_FRAGMENT: true,
  })
  fragment.querySelectorAll('.katex-html, annotation').forEach((element) => element.remove())
  fragment.querySelectorAll('img').forEach((image) => {
    image.src = new URL(image.getAttribute('src') ?? '', SITE).href
    image.loading = 'lazy'
  })
  fragment.querySelectorAll('a').forEach((link) => {
    link.href = new URL(link.getAttribute('href') ?? '', SITE).href
    link.target = '_blank'
    link.rel = 'noopener noreferrer'
  })

  const sections: Partial<Record<Section, HTMLElement>> = {}
  let current: HTMLElement | null = null
  for (const node of Array.from(fragment.childNodes)) {
    const section =
      node instanceof HTMLHeadingElement && node.tagName === 'H2' ? sectionNamed(node.textContent ?? '') : undefined
    if (section) {
      current = document.createElement('div')
      sections[section] = current
    } else {
      current?.append(node)
    }
  }

  if (!sections.question) throw new Error('This puzzle has no question section.')
  return {
    question: sections.question.innerHTML.trim(),
    hint: sections.hint?.innerHTML.trim() ?? '',
    answer: sections.answer?.innerHTML.trim() ?? '',
    solution: sections.solution?.innerHTML.trim() ?? '',
  }
}

interface PageData {
  result?: { data?: { markdownRemark?: { html?: unknown } } }
}

const loaded = new Map<number, PuzzleContent>()

/** Loads a puzzle from Brainstellar, keeping it in memory for the rest of the visit. */
export async function fetchPuzzleContent(id: number, signal?: AbortSignal): Promise<PuzzleContent> {
  const cached = loaded.get(id)
  if (cached) return cached

  const response = await fetch(puzzleDataUrl(id), { signal })
  if (!response.ok) throw new Error(`Brainstellar answered ${response.status}.`)
  const data = (await response.json()) as PageData
  const html = data.result?.data?.markdownRemark?.html
  if (typeof html !== 'string') throw new Error('Brainstellar sent a page without a puzzle.')

  const content = parsePuzzleHtml(html)
  loaded.set(id, content)
  return content
}
