import { useEffect, useState, type CSSProperties } from 'react'
import type { GoalProgress, Stage } from '../quant/roadmap'
import { MapSky } from './MapSky'

/** One stage of the roadmap with its goals' progress already worked out. */
export interface MapStage {
  stage: Stage
  goals: GoalProgress[]
  state: 'done' | 'current' | 'upcoming'
}

interface MapNode {
  key: string
  /** Across the map, as a percentage of its width. */
  x: number
  /** Down the map, in pixels. */
  y: number
  done: boolean
  stageIndex: number
  /** Null for a stage's own node. */
  goalIndex: number | null
}

const TOP = 56
const STAGE_GAP = 92
const GOAL_GAP = 58
const BOTTOM = 56
/** How far the road swings from the middle, as a percentage of the width. */
const SWING = 22

/** Places every stage and goal along a road that winds down the page. */
function layOut(stages: MapStage[]): { nodes: MapNode[]; height: number } {
  const nodes: MapNode[] = []
  let y = TOP
  stages.forEach(({ stage, goals, state }, stageIndex) => {
    if (stageIndex > 0) y += STAGE_GAP
    nodes.push({ key: stage.id, x: 0, y, done: state === 'done', stageIndex, goalIndex: null })
    goals.forEach((goal, goalIndex) => {
      y += GOAL_GAP
      nodes.push({ key: `${stage.id}-${goalIndex}`, x: 0, y, done: goal.done, stageIndex, goalIndex })
    })
  })
  nodes.forEach((node, index) => {
    node.x = 50 + SWING * Math.sin(index * 0.7)
  })
  return { nodes, height: y + BOTTOM }
}

/** A smooth curve from `nodes[index]` to the next node (a Catmull-Rom spline as Bézier curves). */
function roadSegment(nodes: MapNode[], index: number): string {
  const p0 = nodes[Math.max(index - 1, 0)]
  const p1 = nodes[index]
  const p2 = nodes[index + 1]
  const p3 = nodes[Math.min(index + 2, nodes.length - 1)]
  const c1 = { x: p1.x + (p2.x - p0.x) / 6, y: p1.y + (p2.y - p0.y) / 6 }
  const c2 = { x: p2.x - (p3.x - p1.x) / 6, y: p2.y - (p3.y - p1.y) / 6 }
  return `M ${p1.x} ${p1.y} C ${c1.x} ${c1.y} ${c2.x} ${c2.y} ${p2.x} ${p2.y}`
}

/** The roadmap as a winding road: big circles for stages, small dots for goals; click one for details. */
export function RoadmapMap({ stages, onToggleCheck }: { stages: MapStage[]; onToggleCheck: (id: string) => void }) {
  const [openKey, setOpenKey] = useState<string | null>(null)
  const { nodes, height } = layOut(stages)
  const openNode = nodes.find((node) => node.key === openKey) ?? null

  useEffect(() => {
    if (!openKey) return
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpenKey(null)
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [openKey])

  const segments = nodes.slice(0, -1).map((node, index) => ({
    key: node.key,
    path: roadSegment(nodes, index),
    done: node.done && nodes[index + 1].done,
  }))

  return (
    <section
      className="card roadmap-map"
      aria-label="Roadmap"
      style={{ height }}
      onClick={(event) => {
        if (!(event.target as Element).closest('.map-node, .map-popover')) setOpenKey(null)
      }}
    >
      <MapSky />
      <svg className="map-road" viewBox={`0 0 100 ${height}`} preserveAspectRatio="none" aria-hidden="true">
        {segments.map((segment) => (
          <path key={segment.key} className="map-road-base" d={segment.path} vectorEffect="non-scaling-stroke" />
        ))}
        {segments.map((segment) => (
          <path key={segment.key} className="map-road-dashes" d={segment.path} vectorEffect="non-scaling-stroke" />
        ))}
        {segments
          .filter((segment) => segment.done)
          .map((segment) => (
            <path key={segment.key} className="map-road-done" d={segment.path} vectorEffect="non-scaling-stroke" />
          ))}
      </svg>

      {nodes.map((node) => {
        const { stage, goals, state } = stages[node.stageIndex]
        const side = node.x < 50 ? 'right' : 'left'
        const position =
          side === 'right' ? { left: `calc(${node.x}% + 34px)` } : { right: `calc(${100 - node.x}% + 34px)` }
        const isOpen = node.key === openKey

        if (node.goalIndex === null) {
          const done = goals.filter((goal) => goal.done).length
          return (
            <div key={node.key}>
              <button
                type="button"
                className={`map-node map-node-stage ${state}`}
                style={{ left: `${node.x}%`, top: node.y }}
                aria-label={`Stage ${node.stageIndex + 1}, ${stage.title}: ${done} of ${goals.length} goals done`}
                aria-expanded={isOpen}
                onClick={() => setOpenKey(isOpen ? null : node.key)}
              >
                <span className="map-node-inner">{state === 'done' ? '✓' : node.stageIndex + 1}</span>
              </button>
              <div className={`map-label map-label-stage map-label-${side}`} style={{ ...position, top: node.y }}>
                {state === 'current' && <span className="map-here">You are here</span>}
                <span className="map-label-title">{stage.title}</span>
                <span className="map-label-value">
                  {state === 'done' ? 'Done' : `${done} of ${goals.length} goals`}
                </span>
              </div>
            </div>
          )
        }

        const goal = goals[node.goalIndex]
        const fraction = goal.target > 0 ? goal.current / goal.target : 0
        return (
          <div key={node.key}>
            <button
              type="button"
              className={goal.done ? 'map-node map-node-goal done' : 'map-node map-node-goal'}
              style={{ left: `${node.x}%`, top: node.y, '--progress': `${fraction * 360}deg` } as CSSProperties}
              aria-label={`${goal.label}: ${goal.current} of ${goal.target}${goal.done ? ', done' : ''}`}
              aria-expanded={isOpen}
              onClick={() => setOpenKey(isOpen ? null : node.key)}
            >
              <span className="map-node-inner">{goal.done ? '✓' : goal.glyph}</span>
            </button>
            <div className={`map-label map-label-${side}`} style={{ ...position, top: node.y }}>
              <span className="map-label-title">{goal.shortLabel}</span>
              {goal.target > 1 && (
                <span className="map-label-value">
                  {goal.current}/{goal.target}
                </span>
              )}
            </div>
          </div>
        )
      })}

      {openNode && (
        <MapPopover
          node={openNode}
          mapHeight={height}
          stage={stages[openNode.stageIndex]}
          onToggleCheck={onToggleCheck}
          onClose={() => setOpenKey(null)}
        />
      )}
    </section>
  )
}

const POPOVER_WIDTH = 280

function MapPopover({
  node,
  mapHeight,
  stage: { stage, goals },
  onToggleCheck,
  onClose,
}: {
  node: MapNode
  mapHeight: number
  stage: MapStage
  onToggleCheck: (id: string) => void
  onClose: () => void
}) {
  // Under the dot, kept inside the map; near the bottom it opens upward instead.
  const above = node.y > mapHeight - 240
  const style = {
    left: `clamp(8px, calc(${node.x}% - ${POPOVER_WIDTH / 2}px), calc(100% - ${POPOVER_WIDTH + 8}px))`,
    top: above ? node.y - 34 : node.y + 34,
    transform: above ? 'translateY(-100%)' : undefined,
  }
  const goal = node.goalIndex === null ? null : goals[node.goalIndex]
  const goalDefinition = node.goalIndex === null ? null : stage.goals[node.goalIndex]

  return (
    <div className="map-popover" role="dialog" aria-label={goal ? goal.label : stage.title} style={style}>
      <button type="button" className="map-popover-close" aria-label="Close" onClick={onClose}>
        ×
      </button>
      {goal && goalDefinition ? (
        <>
          <p className="map-popover-stage">{stage.title}</p>
          <h3 className="map-popover-title">{goal.label}</h3>
          {goalDefinition.kind === 'check' ? (
            <label className="map-popover-check">
              <input type="checkbox" checked={goal.done} onChange={() => onToggleCheck(goalDefinition.id)} />
              Done
            </label>
          ) : (
            <>
              <div className="progress-bar" aria-hidden="true">
                <span className="progress-understood" style={{ width: `${(goal.current / goal.target) * 100}%` }} />
              </div>
              <div className="map-popover-footer">
                <span className="map-popover-value">
                  {goal.current} / {goal.target}
                  {goal.done && ' · Done'}
                </span>
                {goal.link && (
                  <a className="inline-link" href={goal.link.href}>
                    {goal.link.label} →
                  </a>
                )}
              </div>
            </>
          )}
        </>
      ) : (
        <>
          <p className="map-popover-stage">Stage {node.stageIndex + 1}</p>
          <h3 className="map-popover-title">{stage.title}</h3>
          <p className="map-popover-note">{stage.summary}</p>
          <ul className="map-popover-goals">
            {goals.map((stageGoal) => (
              <li key={stageGoal.label} className={stageGoal.done ? 'done' : undefined}>
                <span>{stageGoal.done ? '✓' : '○'}</span>
                {stageGoal.shortLabel}
              </li>
            ))}
          </ul>
        </>
      )}
    </div>
  )
}
