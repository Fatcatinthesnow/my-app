import { describe, expect, it } from 'vitest'
import { addSample, breakRecording, deliveryFrom, describeDelivery, newPauseState, type PauseState } from './pauses'

const SPEECH = 0.1
const ROOM_NOISE = 0.005

/** Feeds a sample every 50 ms from `from` up to (not including) `to`. */
function feed(state: PauseState, from: number, to: number, level: number): PauseState {
  let next = state
  for (let at = from; at < to; at += 50) next = addSample(next, at, level)
  return next
}

describe('pause timing', () => {
  it('times a silence between words, but not the short breaks between them', () => {
    let state = newPauseState()
    state = feed(state, 0, 1000, SPEECH)
    state = feed(state, 1000, 1200, ROOM_NOISE) // a breath between words
    state = feed(state, 1200, 2000, SPEECH)
    state = feed(state, 2000, 5000, ROOM_NOISE) // a three-second pause
    state = feed(state, 5000, 6000, SPEECH)

    const delivery = deliveryFrom(state)
    expect(delivery?.pauses).toEqual([3.1])
    // Loud samples run from 0 to 5950 ms; the 250 ms breath counts as talking and the 3050 ms pause doesn't.
    expect(delivery?.talkingPercent).toBe(Math.round((2900 / (2900 + 3050)) * 100))
  })

  it('ignores silence before the first word and after the last one', () => {
    let state = feed(newPauseState(), 0, 4000, ROOM_NOISE)
    state = feed(state, 4000, 5000, SPEECH)
    state = feed(state, 5000, 9000, ROOM_NOISE)
    expect(deliveryFrom(state)).toEqual({ pauses: [], talkingPercent: 100, thinkingSeconds: null })
  })

  it('counts the thinking time from the question appearing to the first word', () => {
    let state = feed(newPauseState(), 20000, 32000, ROOM_NOISE)
    state = feed(state, 32000, 40000, SPEECH)
    state = breakRecording(state)
    state = feed(state, 50000, 51000, SPEECH)
    expect(deliveryFrom(state, 20000)?.thinkingSeconds).toBe(12)
  })

  it('doesn’t count the time the microphone was off as a pause', () => {
    let state = feed(newPauseState(), 0, 1000, SPEECH)
    state = breakRecording(state)
    state = feed(state, 10000, 11000, SPEECH)
    expect(deliveryFrom(state)?.pauses).toEqual([])
  })

  it('treats a steady loud room as background, not speech', () => {
    let state = feed(newPauseState(), 0, 1000, 0.02)
    state = feed(state, 1000, 2000, 0.2)
    state = feed(state, 2000, 5000, 0.02)
    state = feed(state, 5000, 6000, 0.2)
    expect(deliveryFrom(state)?.pauses).toEqual([3.1])
  })

  it('has no delivery when nothing was said', () => {
    expect(deliveryFrom(feed(newPauseState(), 0, 3000, ROOM_NOISE))).toBeNull()
  })

  it('describes the pauses in a sentence', () => {
    expect(describeDelivery({ pauses: [2.4, 4.1], talkingPercent: 78 })).toBe(
      '2 pauses over 2 s, longest 4.1 s, talking 78% of the time',
    )
    expect(describeDelivery({ pauses: [3], talkingPercent: 80 })).toBe('1 pause over 2 s, longest 3.0 s, talking 80% of the time')
    expect(describeDelivery({ pauses: [], talkingPercent: 95 })).toBe('No pauses over 2 s, talking 95% of the time')
  })
})
