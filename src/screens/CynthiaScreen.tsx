import { useMemo, useState } from 'react'
import { CynthiaBattle } from '../cynthia/battle'
import { dailyTeam, dayKey, ONE_BATTLE_PER_DAY } from '../cynthia/teams'
import { BattleMusic } from '../components/cynthia/BattleMusic'
import { BattleView } from '../components/cynthia/BattleView'
import { CynthiaRecord } from '../components/cynthia/CynthiaRecord'
import { TeamPreview } from '../components/cynthia/TeamPreview'
import { loadCynthiaData, saveCynthiaData, type CynthiaData, type CynthiaResult } from '../storage'

/** Moves the current battle into the history. */
function archive(data: CynthiaData): CynthiaData {
  const { current } = data
  if (!current) return data
  const entry = {
    day: current.day,
    result: current.result ?? ('unfinished' as const),
    team: current.battle.team.map((set) => set.species),
  }
  return { current: null, history: [...data.history, entry] }
}

/** A battle from an earlier day goes into the history, so today starts fresh. */
function startOfDay(data: CynthiaData, today: string): CynthiaData {
  return data.current && data.current.day !== today ? archive(data) : data
}

function randomSeed(): string {
  return Array.from(crypto.getRandomValues(new Uint16Array(4))).join(',')
}

interface CynthiaScreenProps {
  /** Called when Cynthia's theme starts, so the study playlist pauses. */
  onBattleMusic: () => void
}

/** Arcade → Cynthia: battles against Cynthia's Platinum team (one a day when limited), with a new random team daily. */
export default function CynthiaScreen({ onBattleMusic }: CynthiaScreenProps) {
  // Fixed when the screen opens; a battle that runs past midnight still finishes with today's team.
  const [today] = useState(() => dayKey(new Date()))
  const team = useMemo(() => dailyTeam(today), [today])
  const [data, setData] = useState(() => {
    const loaded = startOfDay(loadCynthiaData(), today)
    saveCynthiaData(loaded)
    return loaded
  })
  const [lead, setLead] = useState(0)
  const [choiceFailed, setChoiceFailed] = useState(false)
  const [game, setGame] = useState<CynthiaBattle | null>(() => {
    if (!data.current) return null
    try {
      return CynthiaBattle.resume(data.current.battle)
    } catch {
      return null
    }
  })
  const [startedNow, setStartedNow] = useState(false)
  // The battle theme plays until the last turn has played out and the result appears.
  const [resultShown, setResultShown] = useState(false)
  // The simulator changes in place, so a counter tells React to redraw after each choice.
  const [, setTurnsShown] = useState(0)

  function save(battle: CynthiaBattle) {
    const result: CynthiaResult | null = battle.ended ? (battle.playerWon ? 'win' : 'loss') : null
    const next = { ...data, current: { day: today, battle: battle.saved, result } }
    setData(next)
    saveCynthiaData(next)
  }

  function start() {
    const ordered = [team[lead], ...team.filter((_, index) => index !== lead)].map((member) => member.set)
    const battle = CynthiaBattle.start(ordered, randomSeed())
    setStartedNow(true)
    setResultShown(false)
    setGame(battle)
    save(battle)
  }

  /** With the daily limit off, files the finished battle and goes back to today's team. */
  function battleAgain() {
    const next = archive(data)
    setData(next)
    saveCynthiaData(next)
    setGame(null)
    setStartedNow(false)
  }

  function choose(choice: string) {
    if (!game) return
    try {
      game.choose(choice)
    } catch {
      setChoiceFailed(true)
      return
    }
    setChoiceFailed(false)
    save(game)
    setTurnsShown((count) => count + 1)
  }

  if (data.current && !game) {
    return (
      <section className="card">
        <p className="empty">
          Today’s battle couldn’t be restored, so it counts as played. A new team arrives at midnight.
        </p>
      </section>
    )
  }

  const record = <CynthiaRecord data={data} today={today} />

  if (!game) {
    return (
      <div className="cynthia-screen">
        <TeamPreview team={team} lead={lead} onLeadChange={setLead} onStart={start} />
        {record}
      </div>
    )
  }

  return (
    <div className="cynthia-screen">
      {choiceFailed && <p className="cynthia-error">That choice didn’t go through. Try another move or switch.</p>}
      {/* After a loss, the music just stops, as when you black out in the games. */}
      <BattleMusic track={!resultShown ? 'battle' : game.playerWon ? 'victory' : null} onStart={onBattleMusic} />
      <BattleView
        game={game}
        animateStart={startedNow}
        onChoose={choose}
        onBattleAgain={ONE_BATTLE_PER_DAY ? undefined : battleAgain}
        onResultShownChange={setResultShown}
      />
      {game.ended && record}
    </div>
  )
}
