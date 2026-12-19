/**
 * Solar Dash physics. Distances are in blocks (one block = 1) and time in seconds.
 * The player runs right at a constant speed; the only input is whether jump is held.
 * As a cube, holding jumps; as a ship, holding rises and letting go falls.
 * The world advances in fixed ticks, so a run plays out the same at any frame rate.
 */

export const SPEED = 10.4
export const GRAVITY = 88
export const JUMP_VELOCITY = 19.2
export const PAD_VELOCITY = 27
export const ORB_VELOCITY = 19.2
export const MAX_FALL_SPEED = 26
export const SHIP_LIFT = 42
export const SHIP_FALL = 36
export const SHIP_MAX_SPEED = 9.5
/** The ship flies between the ground and this height. */
export const SHIP_CEILING = 8
export const TICK_SECONDS = 1 / 240
/** Landing this far below a block's top still counts as landing on it, instead of hitting its side. */
const LANDING_TOLERANCE = 0.35
const EPSILON = 1e-6

export type LevelObject =
  /** A spike sitting in cell (x, y); a flipped spike hangs from the cell above it. */
  | { kind: 'spike'; x: number; y: number; flipped?: boolean }
  | { kind: 'block'; x: number; y: number; width: number; height: number }
  /** Launches the cube high when touched. */
  | { kind: 'pad'; x: number; y: number }
  /** Jumps the cube again if jump is pressed while touching it. */
  | { kind: 'orb'; x: number; y: number }
  /** Turns the player into a ship or back into a cube when it passes, at any height. */
  | { kind: 'portal'; x: number; y: number; mode: Mode }
  /** Changes how fast the player runs when it passes, at any height. Gravity stays the same, so jumps carry further. */
  | { kind: 'speed'; x: number; y: number; speed: SpeedSetting }

export type Mode = 'cube' | 'ship'
export type SpeedSetting = 1 | 2 | 4
/** Which colors a level is drawn in. */
export type LevelTheme = 'sunrise' | 'solarFlare' | 'eclipse'

export interface Level {
  /** Objects sorted by x. */
  objects: LevelObject[]
  /** The finish line's x. */
  length: number
  /** The widest object, so collision checks know how far back to look. */
  maxWidth: number
  theme: LevelTheme
}

export type Outcome = 'running' | 'crashed' | 'complete'

export interface RunState {
  mode: Mode
  speed: SpeedSetting
  /** Left edge of the cube. */
  x: number
  /** Bottom edge of the cube. */
  y: number
  velocityY: number
  onGround: boolean
  held: boolean
  /** A press that hasn't jumped yet; only a fresh press can use an orb. */
  freshPress: boolean
  /** Indexes of pads, orbs, and portals already used this attempt. */
  used: number[]
  outcome: Outcome
}

interface Box {
  left: number
  right: number
  bottom: number
  top: number
}

export function makeLevel(objects: LevelObject[], length: number, theme: LevelTheme = 'sunrise'): Level {
  const sorted = [...objects].sort((a, b) => a.x - b.x)
  const maxWidth = Math.max(1, ...sorted.map((object) => (object.kind === 'block' ? object.width : 1)))
  return { objects: sorted, length, maxWidth, theme }
}

export function startRun(): RunState {
  return { mode: 'cube', speed: 1, x: 0, y: 0, velocityY: 0, onGround: true, held: false, freshPress: false, used: [], outcome: 'running' }
}

export function copyRun(state: RunState): RunState {
  return { ...state, used: [...state.used] }
}

/** The part of an object that touches the cube. Spikes are forgiving: only their middle is deadly. */
export function hitbox(object: LevelObject): Box {
  switch (object.kind) {
    case 'block':
      return { left: object.x, right: object.x + object.width, bottom: object.y, top: object.y + object.height }
    case 'spike':
      return object.flipped
        ? { left: object.x + 0.38, right: object.x + 0.62, bottom: object.y + 0.45, top: object.y + 0.95 }
        : { left: object.x + 0.38, right: object.x + 0.62, bottom: object.y + 0.05, top: object.y + 0.55 }
    case 'pad':
      return { left: object.x + 0.1, right: object.x + 0.9, bottom: object.y, top: object.y + 0.3 }
    case 'orb':
      return { left: object.x - 0.15, right: object.x + 1.15, bottom: object.y - 0.15, top: object.y + 1.15 }
    case 'portal':
    case 'speed':
      return { left: object.x + 0.5, right: object.x + 0.5, bottom: -Infinity, top: Infinity }
  }
}

function overlaps(a: Box, b: Box): boolean {
  return a.left < b.right - EPSILON && a.right > b.left + EPSILON && a.bottom < b.top - EPSILON && a.top > b.bottom + EPSILON
}

/** Indexes of objects that could touch a cube whose left edge is at `x`. */
function nearbyIndexes(level: Level, x: number): number[] {
  const { objects } = level
  const from = x - level.maxWidth - 0.5
  let low = 0
  let high = objects.length
  while (low < high) {
    const middle = (low + high) >> 1
    if (objects[middle].x < from) low = middle + 1
    else high = middle
  }
  const indexes: number[] = []
  for (let index = low; index < objects.length && objects[index].x < x + 1.5; index++) indexes.push(index)
  return indexes
}

function isStandingOn(level: Level, state: RunState, nearby: number[]): boolean {
  if (state.y <= EPSILON) return true
  return nearby.some((index) => {
    const object = level.objects[index]
    if (object.kind !== 'block') return false
    const box = hitbox(object)
    return Math.abs(box.top - state.y) < EPSILON && state.x < box.right - EPSILON && state.x + 1 > box.left + EPSILON
  })
}

/** Advances the run by one tick with jump held or not. Changes `state` in place. */
export function step(level: Level, state: RunState, held: boolean): void {
  if (state.outcome !== 'running') return

  if (held && !state.held) state.freshPress = true
  if (!held) state.freshPress = false
  state.held = held

  if (state.mode === 'cube' && state.onGround && held) {
    state.velocityY = JUMP_VELOCITY
    state.onGround = false
    state.freshPress = false
  }

  state.x += SPEED * state.speed * TICK_SECONDS
  if (state.mode === 'ship') {
    const acceleration = held ? SHIP_LIFT : -SHIP_FALL
    const velocity = state.velocityY + acceleration * TICK_SECONDS
    state.velocityY = Math.min(SHIP_MAX_SPEED, Math.max(-SHIP_MAX_SPEED, velocity))
    state.y += state.velocityY * TICK_SECONDS
  } else if (!state.onGround) {
    state.velocityY = Math.max(state.velocityY - GRAVITY * TICK_SECONDS, -MAX_FALL_SPEED)
    state.y += state.velocityY * TICK_SECONDS
  }

  const nearby = nearbyIndexes(level, state.x)
  const cube = (): Box => ({ left: state.x, right: state.x + 1, bottom: state.y, top: state.y + 1 })

  for (const index of nearby) {
    const object = level.objects[index]
    if (object.kind === 'portal' && !state.used.includes(index) && state.x + 1 > object.x + 0.5) {
      state.used.push(index)
      state.mode = object.mode
      state.onGround = false
      continue
    }
    if (object.kind === 'speed' && !state.used.includes(index) && state.x + 1 > object.x + 0.5) {
      state.used.push(index)
      state.speed = object.speed
      continue
    }
    if (state.mode !== 'cube' || (object.kind !== 'pad' && object.kind !== 'orb') || state.used.includes(index)) continue
    if (!overlaps(cube(), hitbox(object))) continue
    if (object.kind === 'pad') {
      state.velocityY = PAD_VELOCITY
    } else if (state.freshPress) {
      state.velocityY = ORB_VELOCITY
      state.freshPress = false
    } else {
      continue
    }
    state.used.push(index)
    state.onGround = false
  }

  if (state.y <= 0 && state.velocityY <= 0) {
    state.y = 0
    state.velocityY = 0
    state.onGround = state.mode === 'cube'
  }
  if (state.mode === 'ship' && state.y + 1 >= SHIP_CEILING && state.velocityY >= 0) {
    state.y = SHIP_CEILING - 1
    state.velocityY = 0
  }

  for (const index of nearby) {
    const object = level.objects[index]
    if (object.kind !== 'block') continue
    const box = hitbox(object)
    if (!overlaps(cube(), box)) continue
    if (state.y >= box.top - LANDING_TOLERANCE) {
      // Clipping a block's top edge lands on it, or, on the way up, carries on over it.
      if (state.velocityY <= 0) {
        state.y = box.top
        state.velocityY = 0
        state.onGround = state.mode === 'cube'
      }
    } else if (state.mode === 'ship' && state.y + 1 <= box.bottom + LANDING_TOLERANCE && state.velocityY >= 0) {
      // The ship slides along a block's underside instead of crashing into it.
      state.y = box.bottom - 1
      state.velocityY = 0
    } else {
      state.outcome = 'crashed'
      return
    }
  }

  if (state.onGround && !isStandingOn(level, state, nearby)) state.onGround = false

  for (const index of nearby) {
    const object = level.objects[index]
    if (object.kind === 'spike' && overlaps(cube(), hitbox(object))) {
      state.outcome = 'crashed'
      return
    }
  }

  if (state.x >= level.length) state.outcome = 'complete'
}

/** How far through the level the cube is, from 0 to 100. */
export function percentDone(level: Level, state: RunState): number {
  return Math.min(100, Math.max(0, Math.floor((state.x / level.length) * 100)))
}
