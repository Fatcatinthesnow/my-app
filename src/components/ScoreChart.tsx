import { useLayoutEffect, useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import type { MentalMathGame, StatsRange } from '../mentalMath/games'

const HEIGHT = 220
const MARGIN = { top: 12, right: 16, bottom: 28, left: 36 }

/** A round step for the score axis, so ticks read 0 / 10 / 20 rather than 0 / 13 / 26. */
function niceStep(maxScore: number): number {
  for (const step of [1, 2, 5, 10, 20, 25, 50, 100, 200, 500]) {
    if (maxScore / step <= 4) return step
  }
  return 1000
}

function tickFormat(range: StatsRange, spanMs: number): Intl.DateTimeFormat {
  if (range === 'D') return new Intl.DateTimeFormat(undefined, { hour: 'numeric' })
  if (range === 'W') return new Intl.DateTimeFormat(undefined, { weekday: 'short' })
  if (spanMs > 300 * 24 * 60 * 60 * 1000) return new Intl.DateTimeFormat(undefined, { month: 'short', year: 'numeric' })
  return new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' })
}

const tooltipDate = new Intl.DateTimeFormat(undefined, {
  weekday: 'short',
  month: 'short',
  day: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
})

interface ScoreChartProps {
  /** Oldest first. */
  games: MentalMathGame[]
  start: number
  end: number
  range: StatsRange
}

/** Each game's score over time, with a crosshair that snaps to the nearest game. */
export function ScoreChart({ games, start, end, range }: ScoreChartProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const [width, setWidth] = useState(600)
  const [activeIndex, setActiveIndex] = useState<number | null>(null)

  useLayoutEffect(() => {
    const container = containerRef.current
    if (!container) return
    setWidth(container.clientWidth || 600)
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width || 600))
    observer.observe(container)
    return () => observer.disconnect()
  }, [])

  const plotWidth = width - MARGIN.left - MARGIN.right
  const plotHeight = HEIGHT - MARGIN.top - MARGIN.bottom
  const maxScore = Math.max(1, ...games.map((game) => game.score))
  const step = niceStep(maxScore)
  const yMax = step * Math.ceil(maxScore / step)
  const yTicks = Array.from({ length: yMax / step + 1 }, (_, index) => index * step)

  const span = end - start
  const xOf = (time: number) => MARGIN.left + (span > 0 ? ((time - start) / span) * plotWidth : plotWidth / 2)
  const yOf = (score: number) => MARGIN.top + plotHeight - (score / yMax) * plotHeight
  const points = games.map((game) => ({ game, x: xOf(game.playedAt), y: yOf(game.score) }))

  const format = tickFormat(range, span)
  const xTicks = span > 0 ? [0, 1 / 3, 2 / 3, 1].map((fraction) => start + fraction * span) : [start]

  function nearestIndex(x: number): number {
    let best = 0
    points.forEach((point, index) => {
      if (Math.abs(point.x - x) < Math.abs(points[best].x - x)) best = index
    })
    return best
  }

  function handlePointerMove(event: PointerEvent<SVGSVGElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    setActiveIndex(nearestIndex(event.clientX - bounds.left))
  }

  function handleKeyDown(event: KeyboardEvent<SVGSVGElement>) {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    event.preventDefault()
    const current = activeIndex ?? points.length - 1
    const next = current + (event.key === 'ArrowRight' ? 1 : -1)
    setActiveIndex(Math.min(points.length - 1, Math.max(0, next)))
  }

  const active = activeIndex !== null ? points[activeIndex] : null
  const linePath = points.map((point, index) => `${index === 0 ? 'M' : 'L'}${point.x},${point.y}`).join(' ')

  return (
    <div className="score-chart" ref={containerRef}>
      {/* Drawn at the measured width but sized by CSS, so it never pushes the page wider. */}
      <svg
        viewBox={`0 0 ${width} ${HEIGHT}`}
        role="img"
        aria-label={`Scores of ${games.length} ${games.length === 1 ? 'game' : 'games'}. Use the arrow keys to read each one.`}
        tabIndex={0}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setActiveIndex(null)}
        onFocus={() => setActiveIndex(points.length - 1)}
        onBlur={() => setActiveIndex(null)}
        onKeyDown={handleKeyDown}
      >
        {yTicks.map((tick) => (
          <g key={tick}>
            <line className="chart-grid" x1={MARGIN.left} x2={width - MARGIN.right} y1={yOf(tick)} y2={yOf(tick)} />
            <text className="chart-axis-label" x={MARGIN.left - 8} y={yOf(tick)} textAnchor="end" dominantBaseline="middle">
              {tick}
            </text>
          </g>
        ))}
        {xTicks.map((time, index) => (
          <text
            key={time}
            className="chart-axis-label"
            x={xOf(time)}
            y={HEIGHT - 8}
            textAnchor={xTicks.length === 1 ? 'middle' : index === 0 ? 'start' : index === xTicks.length - 1 ? 'end' : 'middle'}
          >
            {format.format(time)}
          </text>
        ))}

        {active && <line className="chart-crosshair" x1={active.x} x2={active.x} y1={MARGIN.top} y2={MARGIN.top + plotHeight} />}
        {points.length > 1 && <path className="chart-line" d={linePath} />}
        {points.map((point, index) => (
          <circle
            key={point.game.id}
            className={index === activeIndex ? 'chart-dot active' : 'chart-dot'}
            cx={point.x}
            cy={point.y}
            r={index === activeIndex ? 5 : 4}
          />
        ))}
      </svg>

      {active && (
        <div
          className="chart-tooltip"
          role="status"
          style={{
            left: Math.min(Math.max(active.x, 70), width - 70),
            top: Math.max(active.y - 12, 0),
          }}
        >
          <strong>{active.game.score}</strong>
          <span>{tooltipDate.format(active.game.playedAt)}</span>
        </div>
      )}
    </div>
  )
}
