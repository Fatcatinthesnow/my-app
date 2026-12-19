import { useCallback, useEffect, useRef, useState } from 'react'
import { BattlePlayback, type Effect } from '../../cynthia/playback'

/** How long each kind of event stays on screen before the next one. */
const PAUSE_MS = { text: 900, turn: 250, enter: 500 }

export interface ShownEffect extends Effect {
  /** Changes every time, so the same animation can play twice in a row. */
  id: number
}

/**
 * Reveals a battle's protocol lines one event at a time. Lines already there when the battle
 * opens (a reload) are shown at once unless `animateStart` is set (a battle that just began).
 */
export function useBattlePlayback(protocol: string[], animateStart: boolean) {
  const [playback] = useState(() => {
    const initial = new BattlePlayback()
    if (!animateStart) for (const line of protocol) initial.step(line)
    return initial
  })
  const [shown, setShown] = useState(animateStart ? 0 : protocol.length)
  const [effect, setEffect] = useState<ShownEffect | null>(null)
  // After a reload, the text box picks up at the battle's latest message.
  const [message, setMessage] = useState<string | null>(
    () => playback.log.filter((line) => line.kind === 'text').at(-1)?.text ?? null,
  )
  const nextPause = useRef(0)
  const effectCount = useRef(0)
  const total = protocol.length

  /** Plays lines until one shows something, so empty bookkeeping lines don't cost a pause. */
  const advance = useCallback(() => {
    let index = shown
    while (index < total) {
      const { lines, effect: lineEffect } = playback.step(protocol[index])
      index += 1
      const text = lines.filter((line) => line.kind === 'text').at(-1)
      if (lineEffect) {
        effectCount.current += 1
        setEffect({ ...lineEffect, id: effectCount.current })
      }
      if (text) setMessage(text.text)
      if (text || lineEffect || lines.length > 0) {
        nextPause.current = text ? PAUSE_MS.text : lineEffect ? PAUSE_MS.enter : PAUSE_MS.turn
        break
      }
    }
    setShown(index)
  }, [playback, protocol, shown, total])

  useEffect(() => {
    if (shown >= total) {
      nextPause.current = 0
      return
    }
    const timer = window.setTimeout(advance, nextPause.current)
    return () => window.clearTimeout(timer)
  }, [advance, shown, total])

  /** Shows everything left in the turn at once. */
  const skip = useCallback(() => {
    for (let index = shown; index < total; index++) {
      const text = playback
        .step(protocol[index])
        .lines.filter((line) => line.kind === 'text')
        .at(-1)
      if (text) setMessage(text.text)
    }
    setEffect(null)
    setShown(total)
  }, [playback, protocol, shown, total])

  return { state: playback.state, log: playback.log, effect, message, busy: shown < total, skip }
}
