export interface DonutSlice {
  key: string
  label: string
  color: string
  value: number
}

interface DonutChartProps {
  slices: DonutSlice[]
  centerValue: string
  centerCaption: string
}

const SIZE = 160
const RADIUS = 64
const STROKE_WIDTH = 18
const CIRCUMFERENCE = 2 * Math.PI * RADIUS
const GAP = 2

export function DonutChart({ slices, centerValue, centerCaption }: DonutChartProps) {
  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const gap = slices.length > 1 ? GAP : 0
  const description = slices
    .map((slice) => `${slice.label} ${Math.round((slice.value / total) * 100)}%`)
    .join(', ')

  let offset = 0
  const arcs = slices.map((slice) => {
    const length = (slice.value / total) * CIRCUMFERENCE
    const arc = { ...slice, length: Math.max(length - gap, 0.5), offset }
    offset += length
    return arc
  })

  return (
    <div className="donut">
      <svg
        viewBox={`0 0 ${SIZE} ${SIZE}`}
        role="img"
        aria-label={total > 0 ? `Study time by class: ${description}` : 'No study time'}
      >
        <circle
          className="donut-track"
          cx={SIZE / 2}
          cy={SIZE / 2}
          r={RADIUS}
          fill="none"
          strokeWidth={STROKE_WIDTH}
        />
        {total > 0 &&
          arcs.map((arc) => (
            <circle
              key={arc.key}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={RADIUS}
              fill="none"
              stroke={arc.color}
              strokeWidth={STROKE_WIDTH}
              strokeDasharray={`${arc.length} ${CIRCUMFERENCE}`}
              strokeDashoffset={-arc.offset}
              transform={`rotate(-90 ${SIZE / 2} ${SIZE / 2})`}
            />
          ))}
      </svg>
      <div className="donut-center" aria-hidden="true">
        <span className="donut-value">{centerValue}</span>
        <span className="donut-caption">{centerCaption}</span>
      </div>
    </div>
  )
}
