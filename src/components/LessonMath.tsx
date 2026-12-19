import { Fragment, type ReactNode } from 'react'
import { equationPieces, INLINE_MATH, toMathML } from './lessonMarkup'

/** Code inside lesson text is written between backticks, like Markdown. */
const INLINE_CODE = /`([^`]+)`/g

/** Plain text with each `…` shown as code. */
function withCode(text: string, keyPrefix: string): ReactNode[] {
  return text.split(INLINE_CODE).map((part, index) =>
    // split puts the captured code at odd indexes.
    index % 2 === 1 ? (
      <code key={`${keyPrefix}-${index}`} className="lesson-code">
        {part}
      </code>
    ) : (
      part
    ),
  )
}

const TRAILING_PUNCTUATION = /^[.,;:!?)%’”]+/

/**
 * Lesson text where each \( … \) is drawn as math (stacked fractions, italic variables, a spaced
 * "given" bar) and each `…` as code.
 */
export function LessonText({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let end = 0
  for (const match of text.matchAll(INLINE_MATH)) {
    parts.push(...withCode(text.slice(end, match.index), `text-${end}`))
    end = match.index + match[0].length
    // Punctuation right after the math stays on its line instead of wrapping alone.
    const punctuation = TRAILING_PUNCTUATION.exec(text.slice(end))?.[0] ?? ''
    end += punctuation.length
    const pieces = equationPieces(match[1])
    pieces.forEach((piece, index) => {
      // The space between pieces is where the line may wrap.
      if (index > 0) parts.push(' ')
      // The LaTeX comes from the app's own lesson files, never from a user or another site.
      const math = <span dangerouslySetInnerHTML={{ __html: toMathML(piece, false) }} />
      parts.push(
        index === pieces.length - 1 && punctuation ? (
          <span key={`${match.index}-${index}`} className="lesson-nowrap">
            {math}
            {punctuation}
          </span>
        ) : (
          <Fragment key={`${match.index}-${index}`}>{math}</Fragment>
        ),
      )
    })
  }
  parts.push(...withCode(text.slice(end), `text-${end}`))
  return <Fragment>{parts}</Fragment>
}

/** A formula on its own line, written in LaTeX without delimiters. */
export function LessonFormula({ tex }: { tex: string }) {
  return <div className="lesson-formula" dangerouslySetInnerHTML={{ __html: toMathML(tex, true) }} />
}
