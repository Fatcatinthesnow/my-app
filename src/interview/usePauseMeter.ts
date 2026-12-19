import { useCallback, useEffect, useRef, useState } from 'react'
import { addSample, breakRecording, deliveryFrom, newPauseState, type Delivery } from './pauses'

const SAMPLE_MS = 50

/**
 * Listens to the microphone's loudness (not its words) while `start`ed, timing the pauses in an
 * answer. Does nothing where the browser has no microphone access.
 */
export function usePauseMeter() {
  const stateRef = useRef(newPauseState())
  const [pausesSoFar, setPausesSoFar] = useState<number[]>([])
  const [firstVoiceAt, setFirstVoiceAt] = useState<number | null>(null)
  const wantListeningRef = useRef(false)
  const releaseRef = useRef<(() => void) | null>(null)

  const start = useCallback(async () => {
    if (wantListeningRef.current || !navigator.mediaDevices?.getUserMedia) return
    wantListeningRef.current = true
    let stream: MediaStream
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
    } catch {
      // No microphone or no permission: speech recognition explains that, and the answer just has no pauses.
      wantListeningRef.current = false
      return
    }
    if (!wantListeningRef.current) {
      // Stopped while the browser was still asking for the microphone.
      stream.getTracks().forEach((track) => track.stop())
      return
    }

    const context = new AudioContext()
    const analyser = context.createAnalyser()
    analyser.fftSize = 1024
    context.createMediaStreamSource(stream).connect(analyser)
    const samples = new Float32Array(analyser.fftSize)
    const interval = setInterval(() => {
      analyser.getFloatTimeDomainData(samples)
      const level = Math.sqrt(samples.reduce((sum, sample) => sum + sample * sample, 0) / samples.length)
      // Date.now, not performance.now, so the first word lines up with when the question appeared.
      const next = addSample(stateRef.current, Date.now(), level)
      if (next.pausesMs !== stateRef.current.pausesMs) setPausesSoFar(deliveryFrom(next)?.pauses ?? [])
      if (next.firstVoiceAt !== stateRef.current.firstVoiceAt) setFirstVoiceAt(next.firstVoiceAt)
      stateRef.current = next
    }, SAMPLE_MS)

    releaseRef.current = () => {
      clearInterval(interval)
      stream.getTracks().forEach((track) => track.stop())
      void context.close()
    }
  }, [])

  const stop = useCallback(() => {
    wantListeningRef.current = false
    releaseRef.current?.()
    releaseRef.current = null
    stateRef.current = breakRecording(stateRef.current)
  }, [])

  /** Stops listening and hands over this answer's pauses and thinking time, starting fresh for the next answer. */
  const takeDelivery = useCallback(
    (questionShownAt: number): Delivery | null => {
      stop()
      const delivery = deliveryFrom(stateRef.current, questionShownAt)
      stateRef.current = newPauseState()
      setPausesSoFar([])
      setFirstVoiceAt(null)
      return delivery
    },
    [stop],
  )

  useEffect(() => stop, [stop])

  return { pausesSoFar, firstVoiceAt, start, stop, takeDelivery }
}
