import { copyRun, hitbox, SPEED, startRun, step, TICK_SECONDS, type Level, type RunState } from './physics'

/**
 * A bot for checking levels: it tries every press-or-release choice each frame, so a level it can't finish is
 * impossible, and it measures how many frames a player has to press in for each jump. Used by the level tests.
 */

/** A player who presses or releases at most once per frame (60 times a second). */
export const TICKS_PER_FRAME = 4
/** How far ahead to look for the next jump a player must make. */
const LOOKAHEAD_FRAMES = 60

interface SearchNode {
  state: RunState
  parents: SearchNode[]
  /** True if some way of playing on from here reaches the finish. */
  wins: boolean
}

export interface Search {
  /** Every reachable state, frame by frame, by `stateKey`. */
  frames: Map<string, SearchNode>[]
  finished: boolean
  /** The furthest the cube got, so a failed search says where the level is impossible. */
  furthestX: number
}

function stateKey(state: RunState): string {
  // A ship can be at nearly any height and speed, so its states are merged on a coarser grid
  // (a tenth of a block) to keep the search small.
  if (state.mode === 'ship') {
    return ['ship', Math.round(state.y * 10), Math.round(state.velocityY), state.held, state.used.join('.')].join(',')
  }
  return [
    state.mode,
    Math.round(state.y * 1000),
    Math.round(state.velocityY * 100),
    state.onGround,
    state.held,
    state.freshPress,
    state.used.join('.'),
  ].join(',')
}

function playFrame(level: Level, state: RunState, held: boolean): RunState {
  const run = copyRun(state)
  for (let tick = 0; tick < TICKS_PER_FRAME; tick++) step(level, run, held)
  return run
}

/**
 * Tries every press-or-release choice each frame (merging identical states), then marks
 * every state that can still go on to finish.
 */
export function exploreLevel(level: Level): Search {
  const start = startRun()
  const frames = [new Map([[stateKey(start), { state: start, parents: [], wins: false } as SearchNode]])]
  const finishers: SearchNode[] = []
  let furthestX = 0
  while (frames[frames.length - 1].size > 0) {
    const next = new Map<string, SearchNode>()
    for (const node of frames[frames.length - 1].values()) {
      for (const held of [false, true]) {
        const run = playFrame(level, node.state, held)
        furthestX = Math.max(furthestX, run.x)
        if (run.outcome === 'complete') finishers.push(node)
        if (run.outcome !== 'running') continue
        const key = stateKey(run)
        const existing = next.get(key)
        if (existing) existing.parents.push(node)
        else next.set(key, { state: run, parents: [node], wins: false })
      }
    }
    frames.push(next)
  }

  const toMark = [...finishers]
  while (toMark.length > 0) {
    const node = toMark.pop()!
    if (node.wins) continue
    node.wins = true
    toMark.push(...node.parents)
  }
  return { frames, finished: finishers.length > 0, furthestX }
}

/**
 * For every jump the cube is forced to make from the ground, the number of frames a player
 * could press in and still finish, keyed by where the last possible press happens.
 */
export function jumpWindows(level: Level, search: Search): Map<number, number> {
  const canWin = (frame: number, state: RunState) =>
    state.outcome === 'running' && search.frames[frame]?.get(stateKey(state))?.wins === true
  const windows = new Map<number, number>()

  search.frames.forEach((nodes, frame) => {
    for (const { state, wins } of nodes.values()) {
      if (!wins || state.mode !== 'cube' || !state.onGround || state.held) continue
      // Wait 0, 1, 2… frames, then press; find the last frame waiting still works.
      const pressWorks: boolean[] = []
      let waiting = state
      let lastPress = -1
      for (let wait = 0; wait < LOOKAHEAD_FRAMES; wait++) {
        pressWorks.push(canWin(frame + wait + 1, playFrame(level, waiting, true)))
        waiting = playFrame(level, waiting, false)
        if (waiting.outcome === 'complete') break
        if (!canWin(frame + wait + 1, waiting)) {
          lastPress = wait
          break
        }
      }
      if (lastPress < 0) continue
      let windowFrames = 0
      for (let wait = lastPress; wait >= 0 && pressWorks[wait]; wait--) windowFrames++
      const pressX = Math.round(state.x + lastPress * TICKS_PER_FRAME * TICK_SECONDS * SPEED * state.speed)
      // States earlier on the ground see more of the window, so keep the widest view.
      windows.set(pressX, Math.max(windows.get(pressX) ?? 0, windowFrames))
    }
  })
  return windows
}

/**
 * Pads that can't be used by simply running into them: every way through needs a jump before the pad, which no
 * player would think to do. Returns their x positions.
 */
export function padsNeedingAJump(level: Level, search: Search): number[] {
  const padIndexes = level.objects.flatMap((object, index) => (object.kind === 'pad' ? [index] : []))
  const works = new Set<number>()
  search.frames.forEach((nodes, frame) => {
    for (const { state, wins } of nodes.values()) {
      if (!wins || state.mode !== 'cube' || !state.onGround || state.held) continue
      for (const padIndex of padIndexes) {
        const pad = level.objects[padIndex]
        if (works.has(padIndex) || state.used.includes(padIndex) || state.x > pad.x || state.x < pad.x - 6) continue
        let run = state
        for (let wait = 1; wait < LOOKAHEAD_FRAMES && run.outcome === 'running' && !run.used.includes(padIndex); wait++) {
          run = playFrame(level, run, false)
          if (run.used.includes(padIndex) && search.frames[frame + wait]?.get(stateKey(run))?.wins) works.add(padIndex)
        }
      }
    }
  })
  return padIndexes.filter((index) => !works.has(index)).map((index) => level.objects[index].x)
}

/**
 * For every orb, the widest stretch of frames a player could press in and still finish, by orb x. Orbs nobody can
 * win from don't show up; those are caught as a level that can't be finished.
 */
export function orbWindows(level: Level, search: Search): Map<number, number> {
  const canWin = (frame: number, state: RunState) =>
    state.outcome === 'running' && search.frames[frame]?.get(stateKey(state))?.wins === true
  const orbIndexes = level.objects.flatMap((object, index) => (object.kind === 'orb' ? [index] : []))
  const windows = new Map<number, number>()
  search.frames.forEach((nodes, frame) => {
    for (const { state, wins } of nodes.values()) {
      if (!wins || state.mode !== 'cube' || state.onGround || state.held) continue
      const frameDistance = TICKS_PER_FRAME * TICK_SECONDS * SPEED * state.speed
      // Only start just as the cube comes level with an orb; earlier states just follow the same arcs.
      const orbIndex = orbIndexes.find((index) => {
        const distanceToOrb = hitbox(level.objects[index]).left - (state.x + 1)
        return !state.used.includes(index) && distanceToOrb >= 0 && distanceToOrb < frameDistance * 2
      })
      if (orbIndex === undefined) continue
      let waiting = state
      let streak = 0
      for (let wait = 0; wait < LOOKAHEAD_FRAMES && waiting.x < hitbox(level.objects[orbIndex]).right; wait++) {
        const pressed = playFrame(level, waiting, true)
        if (pressed.used.includes(orbIndex) && canWin(frame + wait + 1, pressed)) {
          streak++
          const { x } = level.objects[orbIndex]
          windows.set(x, Math.max(windows.get(x) ?? 0, streak))
        } else {
          streak = 0
        }
        waiting = playFrame(level, waiting, false)
        if (waiting.outcome !== 'running') break
      }
    }
  })
  return windows
}

/** Plays the level with the same input every frame. */
export function playHolding(level: Level, held: boolean): RunState {
  const run = startRun()
  while (run.outcome === 'running') step(level, run, held)
  return run
}
