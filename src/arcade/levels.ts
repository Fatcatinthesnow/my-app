import { makeLevel, type Level, type LevelObject, type LevelTheme, type Mode, type SpeedSetting } from './physics'
import { PLAYTEST_MODE } from './playtest'

export type Difficulty = 'Hard' | 'Insane' | 'Easy Demon'

export interface LevelInfo {
  id: string
  name: string
  difficulty: Difficulty
  build: () => Level
}

export interface LevelProgress {
  attempts: number
  /** The furthest percent reached in any attempt. */
  bestPercent: number
  completed: boolean
}

const SLAB_THICKNESS = 0.4
/** How far apart a merged triple's spikes sit: closer than 1, so they overlap into a narrower group. */
const MERGED_SPIKE_SPACING = 0.75

/**
 * Small helpers so a level reads like a map: x is how far along and y how high, in blocks at normal speed. After a
 * speed portal, x counts for more (at 2x, one x is two real blocks), so a section takes the same time at any speed,
 * and widths and spike rows grow to match.
 */
class LevelBuilder {
  readonly objects: LevelObject[] = []
  private speed: SpeedSetting = 1
  private speedFromX = 0
  private speedFromRealX = 0

  private readonly theme: LevelTheme

  constructor(theme: LevelTheme = 'sunrise') {
    this.theme = theme
  }

  private realX(x: number): number {
    return this.speedFromRealX + (x - this.speedFromX) * this.speed
  }

  spikes(x: number, count = 1, y = 0) {
    const left = this.realX(x)
    for (let i = 0; i < count * this.speed; i++) this.objects.push({ kind: 'spike', x: left + i, y })
    return this
  }

  /** Three spikes squeezed together, so the group is narrower than three full blocks. */
  mergedTriple(x: number, y = 0) {
    const left = this.realX(x)
    for (let i = 0; i < 3; i++) this.objects.push({ kind: 'spike', x: left + i * MERGED_SPIKE_SPACING, y })
    return this
  }

  hangingSpikes(x: number, count: number, y: number) {
    const left = this.realX(x)
    for (let i = 0; i < count * this.speed; i++) this.objects.push({ kind: 'spike', x: left + i, y, flipped: true })
    return this
  }

  block(x: number, y: number, width = 1, height = 1) {
    this.objects.push({ kind: 'block', x: this.realX(x), y, width: width * this.speed, height })
    return this
  }

  pad(x: number, y = 0) {
    this.objects.push({ kind: 'pad', x: this.realX(x), y })
    return this
  }

  orb(x: number, y: number) {
    this.objects.push({ kind: 'orb', x: this.realX(x), y })
    return this
  }

  /** A spike floor from `from` up to `to`, with a one-block stone at each x in `stones`. */
  stones(from: number, to: number, stones: number[]) {
    for (let x = from; x < to; x++) {
      if (stones.includes(x)) this.block(x, 0)
      else this.spikes(x)
    }
    return this
  }

  /** A thin floating platform whose top is at `top`. */
  slab(x: number, top: number, width: number) {
    return this.block(x, top - SLAB_THICKNESS, width, SLAB_THICKNESS)
  }

  portal(x: number, y: number, mode: Mode) {
    this.objects.push({ kind: 'portal', x: this.realX(x), y, mode })
    return this
  }

  /** A portal that sets the speed from here on. */
  speedPortal(x: number, speed: SpeedSetting) {
    const realX = this.realX(x)
    this.objects.push({ kind: 'speed', x: realX, y: 0, speed })
    this.speed = speed
    this.speedFromX = x
    this.speedFromRealX = realX
    return this
  }

  /** Puts the finish line at `x` and builds the level. */
  finish(x: number): Level {
    return makeLevel(this.objects, this.realX(x), this.theme)
  }
}

/**
 * Level 1 (Hard): spikes up to three wide, block stairs, pads, orb chains, thin floating platforms,
 * a ship flight between pillars, and a low ceiling.
 */
export function buildSunrise(): Level {
  const level = new LevelBuilder()

  // Warm-up: one, two, then three spikes.
  level.spikes(14).spikes(24, 2).mergedTriple(34)

  // Hop across blocks with spikes between them.
  level.block(44, 0, 2).spikes(46, 2).block(48, 0, 2).mergedTriple(50)
  level.mergedTriple(58)

  // A staircase up and a long drop.
  level.block(68, 0, 2, 1).spikes(70, 2)
  level.block(72, 0, 2, 2).spikes(74, 2)
  level.block(76, 0, 3, 3).spikes(79, 4)

  // Pads.
  level.pad(90).mergedTriple(92)
  level.pad(102).block(106, 0, 6, 4).spikes(112, 4)

  // Orb chain over a spike pit.
  level.spikes(124, 9).orb(127, 1).orb(130, 1)

  // Into the air: a pad onto thin platforms that climb over a spike floor.
  level.pad(140).spikes(142, 38)
  level.slab(143, 3, 5)
  level.slab(151, 4, 4)
  level.slab(158, 5, 4)
  level.orb(165, 5)
  level.slab(169, 7, 6)

  // Ship: hold to rise, let go to fall, between pillars and through a spiked tunnel.
  level.portal(186, 0, 'ship')
  level.block(196, 0, 2, 4)
  level.block(205, 4, 2, 4)
  level.block(214, 0, 2, 4)
  level.block(223, 4, 2, 4)
  level.block(232, 0, 10, 2).block(232, 6, 10, 2)
  level.spikes(236, 2, 2).hangingSpikes(239, 2, 5)
  level.portal(246, 2, 'cube')

  // A raised floor with a low ceiling: don't hold jump under the hanging spikes.
  level.block(256, 0, 30, 2)
  level.spikes(262, 1, 2)
  level.block(268, 5, 7).hangingSpikes(268, 7, 4)
  level.spikes(278, 2, 2)
  level.mergedTriple(286)

  // Stepping stones over a spike floor.
  level.stones(297, 324, [300, 305, 310, 315, 320])

  // Spike rhythm with a pad and orb.
  level.spikes(334).spikes(340, 2).mergedTriple(347)
  level.block(356, 0, 2, 1).mergedTriple(358).block(361, 0, 2, 2)
  level.mergedTriple(363)
  level.pad(372).spikes(374, 7).orb(376, 1)

  // Orbs climbing over a long spike floor to a thin, high ledge.
  level.spikes(390, 22).orb(393, 1).orb(397, 2).orb(401, 3)
  level.slab(404, 5, 5)

  // Final triples.
  level.mergedTriple(422).mergedTriple(432).mergedTriple(442)

  return level.finish(458)
}

/**
 * Level 2 (Insane): the whole level runs at 2x, with full triple spikes back to back, stones only a jump apart, long
 * orb chains, and a ship course with narrower gaps.
 */
export function buildSolarFlare(): Level {
  const level = new LevelBuilder('solarFlare')

  level.speedPortal(6, 2)

  // Full triples, with barely any ground between them.
  level.spikes(14, 2).spikes(21, 3).spikes(29, 3).spikes(37, 3)

  // Stones a single jump apart over a spike floor.
  level.stones(46, 72, [48, 53, 58, 63, 68])

  // A steeper staircase, then a long drop.
  level.block(78, 0, 2, 1).spikes(80, 2)
  level.block(82, 0, 2, 2).spikes(84, 2)
  level.block(86, 0, 2, 3).spikes(88, 2)
  level.block(90, 0, 2, 4).spikes(92, 5)

  // Pads straight into spikes.
  level.pad(103).spikes(105, 3)
  level.pad(113).spikes(115, 3).spikes(124, 3)

  // A long orb chain over a spike pit.
  level.spikes(134, 17).orb(137, 1).orb(141, 1).orb(145, 1).orb(148, 2)

  // Thin platforms, each smaller and higher, over a spike floor.
  level.pad(158).spikes(160, 34)
  level.slab(161, 3, 3)
  level.slab(168, 4, 3)
  level.slab(175, 5, 3)
  level.orb(181, 5)
  level.slab(185, 7, 4)

  // Ship: narrower gaps, closer together, then a tight spiked tunnel.
  level.portal(200, 0, 'ship')
  level.block(209, 0, 2, 5)
  level.block(219, 3, 2, 5)
  level.block(229, 0, 2, 5)
  level.block(239, 3, 2, 5)
  level.block(249, 0, 12, 2).block(249, 5, 12, 3)
  level.spikes(253, 2, 2).hangingSpikes(257, 2, 4)
  level.portal(265, 2, 'cube')

  // A raised floor with full triples and a low ceiling.
  level.block(275, 0, 34, 2)
  level.spikes(281, 3, 2)
  level.block(289, 5, 7).hangingSpikes(289, 7, 4)
  level.spikes(299, 3, 2)
  level.spikes(309, 3)

  // Narrow stones, closer together.
  level.stones(318, 342, [320, 325, 330, 335, 340])

  // Blocks with spikes on both sides, then a pad into an orb on the way down.
  level.block(350, 0, 2, 1).spikes(352, 3).block(355, 0, 2, 2).spikes(357, 3)
  level.pad(366).spikes(368, 7).orb(371.5, 1)

  // Final run: full triples.
  level.spikes(385, 3).spikes(393, 3).spikes(401, 3).spikes(409, 3)

  // Block to block over full triples, then two last triples.
  level.block(418, 0, 2).spikes(420, 3).block(423, 0, 2).spikes(425, 3).block(428, 0, 2).spikes(430, 3)
  level.spikes(440, 3).spikes(448, 3)

  return level.finish(464)
}

/**
 * Level 3 (Easy Demon): the speed keeps changing between 1x, 2x, and 4x. Full triples spaced so jump can't just be held
 * through them, narrow platforms, orb chains that climb and fall, and a ship course with gaps of two and a half blocks.
 * The 4x stretches stay short and simple, with no orbs: at that speed there's little time to react.
 */
export function buildEclipse(): Level {
  const level = new LevelBuilder('eclipse')

  // 1x: full triples, six blocks apart: land, wait a moment, and go again.
  level.spikes(12, 3).spikes(18, 3).spikes(24, 3).spikes(30, 3)

  // 2x: stones alternately four and five apart over a spike floor (a jump carries about four and a half), then a pad.
  level.speedPortal(36, 2)
  level.stones(40, 66, [42, 46, 51, 55, 60, 64])
  level.pad(70).spikes(72, 3)

  // 1x: a staircase with full triples between its steps.
  level.speedPortal(78, 1)
  level.block(82, 0, 2, 1).spikes(84, 3)
  level.block(87, 0, 2, 2).spikes(89, 3)
  level.block(92, 0, 2, 3).spikes(94, 3)
  level.block(97, 0, 2, 4).spikes(99, 6)

  // 4x: a short, simple burst.
  level.speedPortal(110, 4)
  level.spikes(114, 2).spikes(120, 2).spikes(126, 2)
  level.pad(132).spikes(134, 3)

  // 1x: an orb chain that climbs and falls.
  level.speedPortal(140, 1)
  level.spikes(146, 20).orb(149, 1).orb(153, 2).orb(157, 1).orb(161, 2)

  // Platforms two blocks wide, with orbs between the last ones.
  level.pad(176).spikes(178, 36)
  level.slab(179, 3, 2)
  level.slab(185, 4, 2)
  level.slab(191, 5, 2)
  level.orb(198, 5).orb(201, 5)
  level.slab(205, 6, 3)

  // 2x ship: gaps of two and a half blocks, then a spiked tunnel no wider.
  level.speedPortal(219, 2)
  level.portal(224, 0, 'ship')
  level.block(233, 0, 2, 5.5)
  level.block(242, 2.5, 2, 5.5)
  level.block(251, 0, 2, 5.5)
  level.block(260, 2.5, 2, 5.5)
  level.block(269, 0, 14, 2.5).block(269, 5, 14, 3)
  level.spikes(273, 1, 2.5).hangingSpikes(278, 1, 4)
  level.portal(287, 2, 'cube')

  // 1x: a raised floor with full triples under a low ceiling.
  level.speedPortal(292, 1)
  level.block(297, 0, 32, 2)
  level.spikes(303, 3, 2)
  level.block(310, 5, 7).hangingSpikes(310, 7, 4)
  level.spikes(320, 3, 2)
  level.spikes(329, 3)

  // 4x: another short burst.
  level.speedPortal(336, 4)
  level.spikes(340, 2).spikes(346, 2).spikes(352, 2).spikes(358, 2)

  // 2x: the same stones again, longer this time.
  level.speedPortal(364, 2)
  level.stones(368, 402, [370, 374, 379, 383, 388, 392, 397, 401])

  // 1x: more triples, then pad, orb, orb, orb.
  level.speedPortal(406, 1)
  level.spikes(410, 3).spikes(415, 3).spikes(420, 3)
  level.pad(428).spikes(430, 11).orb(432, 1).orb(436, 1).orb(439, 2)

  // Final run: full triples, five blocks apart, on the ground, up on a step, and on the ground again.
  level.spikes(450, 3).spikes(455, 3).spikes(460, 3).spikes(465, 3).spikes(470, 3).spikes(475, 3)
  level.block(483, 0, 30, 1)
  level.spikes(488, 3, 1).spikes(493, 3, 1).spikes(498, 3, 1).spikes(503, 3, 1)
  level.spikes(518, 3).spikes(523, 3).spikes(528, 3)

  return level.finish(543)
}

/** From Hard to Easy Demon; a level opens once the one before it is finished. */
export const LEVELS: LevelInfo[] = [
  { id: 'sunrise', name: 'Sunrise', difficulty: 'Hard', build: buildSunrise },
  { id: 'solar-flare', name: 'Solar Flare', difficulty: 'Insane', build: buildSolarFlare },
  { id: 'eclipse', name: 'Eclipse', difficulty: 'Easy Demon', build: buildEclipse },
]

/** The first level is always open; each later one opens when the one before it is finished. */
export function isUnlocked(index: number, progress: Record<string, LevelProgress>): boolean {
  return PLAYTEST_MODE || index === 0 || progress[LEVELS[index - 1].id]?.completed === true
}

/** "Easy Demon" → "difficulty-easy-demon", for the difficulty badge's color. */
export function difficultyClass(difficulty: Difficulty): string {
  return `difficulty-${difficulty.toLowerCase().replace(' ', '-')}`
}
