import { useEffect, useState } from 'react'
import { RoadmapMap, type MapStage } from '../components/RoadmapMap'
import {
  currentStageIndex,
  goalProgress,
  STAGES,
  toggleCheck,
  type RoadmapProgressData,
} from '../quant/roadmap'
import {
  loadMentalMathGames,
  loadPuzzleProgress,
  loadRoadmapChecks,
  loadSkillMastery,
  loadTestAttempts,
  saveRoadmapChecks,
} from '../storage'

/** The quant roadmap: stages toward interviews, with goals filled in from the rest of the app. */
export function RoadmapScreen() {
  const [checks, setChecks] = useState(loadRoadmapChecks)
  // Read once per visit: the Practice tabs save as you go, so opening this tab shows their latest.
  const [saved] = useState(() => ({
    games: loadMentalMathGames(),
    puzzles: loadPuzzleProgress(),
    mastery: loadSkillMastery(),
    attempts: loadTestAttempts(),
  }))

  useEffect(() => saveRoadmapChecks(checks), [checks])

  const data: RoadmapProgressData = { ...saved, checks }
  const current = currentStageIndex(data)
  const allGoals = STAGES.flatMap((stage) => stage.goals)
  const goalsDone = allGoals.filter((goal) => goalProgress(goal, data).done).length
  const mapStages: MapStage[] = STAGES.map((stage, index) => {
    const goals = stage.goals.map((goal) => goalProgress(goal, data))
    const state = goals.every((goal) => goal.done) ? 'done' : index === current ? 'current' : 'upcoming'
    return { stage, goals, state }
  })

  return (
    <div className="roadmap">
      <section className="card quant-summary" aria-label="Roadmap progress">
        <div className="quant-summary-text">
          <h2 className="card-title">Quant roadmap</h2>
          <p className="quant-count">
            {current === null ? (
              <strong>Every stage done</strong>
            ) : (
              <>
                <strong>Stage {current + 1}</strong> of {STAGES.length} · {STAGES[current].title}
              </>
            )}
          </p>
          <div
            className="progress-bar"
            role="progressbar"
            aria-label="Roadmap goals done"
            aria-valuemin={0}
            aria-valuemax={allGoals.length}
            aria-valuenow={goalsDone}
          >
            <span className="progress-understood" style={{ width: `${(goalsDone / allGoals.length) * 100}%` }} />
          </div>
          <p className="hint">
            {goalsDone} of {allGoals.length} goals done. Goals fill in by themselves from Mental math, Brainteasers, and
            Lessons. Click any dot on the road for details.
          </p>
        </div>
      </section>

      <RoadmapMap
        stages={mapStages}
        onToggleCheck={(id) => setChecks((currentChecks) => toggleCheck(currentChecks, id))}
      />
    </div>
  )
}

