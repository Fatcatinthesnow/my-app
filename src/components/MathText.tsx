import { Fragment, type ReactNode } from 'react'

const MARKUP = /([\^_])\{([^{}]*)\}/g

/** Text where ^{…} is a superscript and _{…} a subscript, for exponents and log bases. */
export function MathText({ text }: { text: string }) {
  const parts: ReactNode[] = []
  let end = 0
  for (const match of text.matchAll(MARKUP)) {
    parts.push(text.slice(end, match.index))
    const Tag = match[1] === '^' ? 'sup' : 'sub'
    parts.push(<Tag key={match.index}>{match[2]}</Tag>)
    end = match.index + match[0].length
  }
  parts.push(text.slice(end))
  return <Fragment>{parts}</Fragment>
}
