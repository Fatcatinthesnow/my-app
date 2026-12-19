import type { Book } from '../lessons/books'

/** Points around a gear: teeth alternate between the outer and inner radius. */
function gearPath(cx: number, cy: number, outer: number, inner: number, teeth: number): string {
  const points: string[] = []
  for (let step = 0; step < teeth * 4; step++) {
    const radius = step % 4 < 2 ? outer : inner
    const angle = (step / (teeth * 4)) * 2 * Math.PI
    points.push(`${(cx + radius * Math.cos(angle)).toFixed(1)},${(cy + radius * Math.sin(angle)).toFixed(1)}`)
  }
  return `M${points.join('L')}Z`
}

const BIG_GEAR = gearPath(26, 36, 17, 13, 9)
const SMALL_GEAR = gearPath(47, 19, 10, 7, 7)

/** A book's emblem drawn in a 64 × 64 box, in the current color, for use inside another SVG. */
export function EmblemShapes({ emblem }: { emblem: Book['emblem'] }) {
  return (
    <g fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round">
      {emblem === 'compass' && (
        <>
          <circle cx="32" cy="32" r="27" />
          <circle cx="32" cy="32" r="21" strokeWidth="1" />
          <path d="M32 3 36 28 61 32 36 36 32 61 28 36 3 32 28 28Z" fill="currentColor" fillOpacity="0.25" />
          <path d="M32 3 32 61M3 32 61 32" strokeWidth="1" />
          <circle cx="32" cy="32" r="3" fill="currentColor" />
        </>
      )}
      {emblem === 'dice' && (
        <>
          <g transform="rotate(-12 21 27)">
            <rect x="7" y="13" width="28" height="28" rx="5" />
            <g fill="currentColor" stroke="none">
              <circle cx="14" cy="20" r="2.4" />
              <circle cx="21" cy="27" r="2.4" />
              <circle cx="28" cy="34" r="2.4" />
            </g>
          </g>
          <g transform="rotate(10 43 39)">
            <rect x="29" y="25" width="28" height="28" rx="5" />
            <g fill="currentColor" stroke="none">
              <circle cx="36" cy="32" r="2.4" />
              <circle cx="50" cy="32" r="2.4" />
              <circle cx="43" cy="39" r="2.4" />
              <circle cx="36" cy="46" r="2.4" />
              <circle cx="50" cy="46" r="2.4" />
            </g>
          </g>
        </>
      )}
      {emblem === 'gears' && (
        <>
          <path d={BIG_GEAR} />
          <circle cx="26" cy="36" r="5" />
          <path d={SMALL_GEAR} />
          <circle cx="47" cy="19" r="3" />
        </>
      )}
      {emblem === 'scales' && (
        <>
          <path d="M32 9V55M22 56H42M10 17H54" />
          <circle cx="32" cy="8" r="2.5" fill="currentColor" />
          <path d="M10 17 4 36M10 17 16 36M54 17 48 36M54 17 60 36" strokeWidth="1.2" />
          <path d="M2 36Q10 46 18 36ZM46 36Q54 46 62 36Z" fill="currentColor" fillOpacity="0.25" />
        </>
      )}
    </g>
  )
}

/** A book's emblem on its own, in the book's color. */
export function BookEmblem({ emblem }: { emblem: Book['emblem'] }) {
  return (
    <svg className="book-emblem" viewBox="0 0 64 64" aria-hidden="true">
      <EmblemShapes emblem={emblem} />
    </svg>
  )
}
