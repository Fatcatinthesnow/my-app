import { beforeAll, describe, expect, it } from 'vitest'
import { LEVELS } from './levels'
import { makeLevel, SPEED, startRun, step, TICK_SECONDS, type Level } from './physics'
import { exploreLevel, jumpWindows, orbWindows, padsNeedingAJump, playHolding } from './levelSearch'

/** A jump with a press window this short or shorter counts as tight; full triple spikes sit at 3–4 frames. */
const TIGHT_JUMP_FRAMES = 4
/** The fewest frames any jump in a level may give a player to press in. */
const MIN_JUMP_WINDOW_FRAMES: Record<string, number> = { sunrise: 3, 'solar-flare': 3, eclipse: 2 }
/** The fewest frames a player gets to press on an orb, which has to be hit in the air. */
const MIN_ORB_WINDOW_FRAMES = 3

interface Findings {
  finished: boolean
  furthestX: number
  jumps: Map<number, number>
  orbs: Map<number, number>
  padsNeedingAJump: number[]
}

/** The bot's search of a whole level is too big to keep around for three levels, so only its findings are kept. */
const findings = new Map<string, Findings>()

function studyLevel(id: string, level: Level) {
  const search = exploreLevel(level)
  findings.set(id, {
    finished: search.finished,
    furthestX: search.furthestX,
    jumps: jumpWindows(level, search),
    orbs: orbWindows(level, search),
    padsNeedingAJump: padsNeedingAJump(level, search),
  })
}

beforeAll(() => {
  for (const { id, build } of LEVELS) studyLevel(id, build())
}, 180_000)

describe.each(LEVELS)('$name', ({ id, build }) => {
  it('can be finished', () => {
    const { finished, furthestX } = findings.get(id)!
    expect(finished, `stuck near x = ${furthestX.toFixed(1)}`).toBe(true)
  })

  it('gives enough frames to press for every jump', () => {
    const tight = [...findings.get(id)!.jumps]
      .filter(([, frames]) => frames < MIN_JUMP_WINDOW_FRAMES[id])
      .map(([x, frames]) => `x ≈ ${x}: ${frames} frame${frames === 1 ? '' : 's'}`)
    expect(tight).toEqual([])
  })

  it('launches far enough from every pad just by running into it', () => {
    expect(findings.get(id)!.padsNeedingAJump).toEqual([])
  })

  it(`gives at least ${MIN_ORB_WINDOW_FRAMES} frames to press on every orb`, () => {
    const tight = [...findings.get(id)!.orbs].filter(([, frames]) => frames < MIN_ORB_WINDOW_FRAMES)
    expect(tight).toEqual([])
  })

  it('can’t be beaten by never jumping or by holding jump the whole way', () => {
    const level = build()
    expect(playHolding(level, false).outcome).toBe('crashed')
    expect(playHolding(level, true).outcome).toBe('crashed')
  })
})

describe('level list', () => {
  it('runs from Hard to Easy Demon', () => {
    expect(LEVELS.map((level) => [level.name, level.difficulty])).toEqual([
      ['Sunrise', 'Hard'],
      ['Solar Flare', 'Insane'],
      ['Eclipse', 'Easy Demon'],
    ])
  })

  it('runs Sunrise at 1x, Solar Flare at 2x, and Eclipse through 1x, 2x, and 4x', () => {
    const speeds = LEVELS.map(({ build }) => build().objects.flatMap((object) => (object.kind === 'speed' ? [object.speed] : [])))
    expect(speeds[0]).toEqual([])
    expect(speeds[1]).toEqual([2])
    expect(new Set(speeds[2])).toEqual(new Set([1, 2, 4]))
  })

  it('makes each level’s jumps tighter than the one before', () => {
    const stats = LEVELS.map(({ id }) => {
      const frames = [...findings.get(id)!.jumps.values()]
      return {
        meanWindow: frames.reduce((total, value) => total + value, 0) / frames.length,
        tightJumps: frames.filter((value) => value <= TIGHT_JUMP_FRAMES).length,
      }
    })
    for (let index = 1; index < stats.length; index++) {
      expect(stats[index].meanWindow).toBeLessThan(stats[index - 1].meanWindow)
      expect(stats[index].tightJumps).toBeGreaterThan(stats[index - 1].tightJumps + 5)
    }
  })
})

describe('speed portals', () => {
  it('multiply how far the player runs each tick, once passed', () => {
    const level = makeLevel([{ kind: 'speed', x: 3, y: 0, speed: 4 }], 100)
    const run = startRun()
    while (run.speed === 1) step(level, run, false)
    const before = run.x
    step(level, run, false)
    expect(run.x - before).toBeCloseTo(SPEED * 4 * TICK_SECONDS)
    expect(before).toBeLessThan(3)
  })
})
