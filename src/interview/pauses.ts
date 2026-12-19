/**
 * Times the pauses in a spoken answer from microphone volume levels: a pause is a silence of
 * PAUSE_SECONDS or more between words. Silence before the first word or after the last one doesn't count.
 */

export const PAUSE_SECONDS = 2
const PAUSE_MS = PAUSE_SECONDS * 1000
/** Shorter gaps between loud samples are the breaks between words, which count as talking. */
const WORD_GAP_MS = 300
/** The quietest level ever counted as speech, for a silent room. */
const MIN_VOICE_LEVEL = 0.01
/** Speech is this many times louder than the room's background noise. */
const NOISE_MULTIPLE = 4
/**
 * The noise estimate starts at a quiet room's level rather than the first sample, which may
 * already be speech; it drops at once when the room is quieter and creeps up when it's louder.
 */
const QUIET_ROOM_LEVEL = 0.002
const NOISE_RISE = 0.01

export interface PauseState {
  /** The background noise level, estimated from the quietest recent samples. */
  noiseLevel: number
  /** When the answer's first word was heard, which ends the thinking time. */
  firstVoiceAt: number | null
  /** When speech was last heard, or null before the first word (or after the microphone was turned off). */
  lastVoiceAt: number | null
  talkingMs: number
  silentMs: number
  pausesMs: number[]
}

export interface Delivery {
  /** Each pause in seconds, to one decimal, in the order they happened. */
  pauses: number[]
  talkingPercent: number
  /** Seconds from the question appearing to the first word; null if that wasn't measured. */
  thinkingSeconds: number | null
}

export function newPauseState(): PauseState {
  return { noiseLevel: QUIET_ROOM_LEVEL, firstVoiceAt: null, lastVoiceAt: null, talkingMs: 0, silentMs: 0, pausesMs: [] }
}

/** Adds one volume sample (the RMS of the microphone signal, 0 to 1) heard at time `at` in milliseconds. */
export function addSample(state: PauseState, at: number, level: number): PauseState {
  const noiseLevel = level < state.noiseLevel ? level : state.noiseLevel + (level - state.noiseLevel) * NOISE_RISE
  if (level <= Math.max(MIN_VOICE_LEVEL, noiseLevel * NOISE_MULTIPLE)) return { ...state, noiseLevel }

  if (state.lastVoiceAt === null) return { ...state, noiseLevel, firstVoiceAt: state.firstVoiceAt ?? at, lastVoiceAt: at }
  const gap = at - state.lastVoiceAt
  return {
    noiseLevel,
    firstVoiceAt: state.firstVoiceAt,
    lastVoiceAt: at,
    talkingMs: gap <= WORD_GAP_MS ? state.talkingMs + gap : state.talkingMs,
    silentMs: gap > WORD_GAP_MS ? state.silentMs + gap : state.silentMs,
    pausesMs: gap >= PAUSE_MS ? [...state.pausesMs, gap] : state.pausesMs,
  }
}

/** The microphone was turned off: the silence until it's back on isn't a pause. */
export function breakRecording(state: PauseState): PauseState {
  return { ...state, lastVoiceAt: null }
}

/**
 * The answer's pauses, share of time spent talking, and (given when the question appeared, on the
 * same clock as the samples) how long it took to start talking; null if no speech was heard.
 */
export function deliveryFrom(state: PauseState, questionShownAt?: number): Delivery | null {
  if (state.talkingMs === 0) return null
  return {
    pauses: state.pausesMs.map((ms) => Math.round(ms / 100) / 10),
    talkingPercent: Math.round((state.talkingMs / (state.talkingMs + state.silentMs)) * 100),
    thinkingSeconds:
      questionShownAt === undefined || state.firstVoiceAt === null
        ? null
        : Math.max(0, Math.round((state.firstVoiceAt - questionShownAt) / 1000)),
  }
}

/** "2 pauses over 2 s, longest 4.1 s, talking 78% of the time". */
export function describeDelivery({ pauses, talkingPercent }: Pick<Delivery, 'pauses' | 'talkingPercent'>): string {
  const talking = `talking ${talkingPercent}% of the time`
  if (pauses.length === 0) return `No pauses over ${PAUSE_SECONDS} s, ${talking}`
  const longest = Math.max(...pauses).toFixed(1)
  return `${pauses.length} ${pauses.length === 1 ? 'pause' : 'pauses'} over ${PAUSE_SECONDS} s, longest ${longest} s, ${talking}`
}
