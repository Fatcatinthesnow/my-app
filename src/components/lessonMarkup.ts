import katex from 'katex'

/** Math inside lesson text is written as \( … \) in LaTeX, which leaves $ free for dollar amounts. */
export const INLINE_MATH = /\\\((.+?)\\\)/gs

/** LaTeX as MathML, which the browser draws in the text's own color in both themes. */
export function toMathML(tex: string, displayMode: boolean): string {
  return katex.renderToString(tex, { displayMode, output: 'mathml', throwOnError: true })
}

/**
 * Splits inline math before each "=" outside braces and \left…\right, so a long equation can wrap
 * there on a phone: math itself never breaks across lines.
 */
export function equationPieces(tex: string): string[] {
  const pieces: string[] = []
  let depth = 0
  let start = 0
  for (let index = 0; index < tex.length; index++) {
    const rest = tex.slice(index)
    if (tex[index] === '{' || rest.startsWith('\\left')) depth++
    else if (tex[index] === '}' || rest.startsWith('\\right')) depth--
    else if (tex[index] === '=' && depth === 0 && index > start) {
      pieces.push(tex.slice(start, index).trim())
      start = index
    }
  }
  pieces.push(tex.slice(start).trim())
  return pieces
}
