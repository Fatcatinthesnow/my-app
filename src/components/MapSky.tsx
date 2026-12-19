import { type CSSProperties } from 'react'

/** A tiny seeded random generator (mulberry32), so the stars sit in the same places on every visit. */
function seededRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (state + 0x6d2b79f5) | 0
    let mixed = Math.imul(state ^ (state >>> 15), 1 | state)
    mixed = (mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed)) ^ mixed
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296
  }
}

interface Star {
  left: number
  top: number
  size: number
  delay: number
  duration: number
}

function makeStars(count: number, seed: number, minSize: number, maxSize: number): Star[] {
  const random = seededRandom(seed)
  return Array.from({ length: count }, () => ({
    left: random() * 100,
    top: random() * 100,
    size: minSize + random() * (maxSize - minSize),
    delay: random() * 6,
    duration: 3 + random() * 4,
  }))
}

const DUST = makeStars(110, 7, 1, 2)
const SPARKLES = makeStars(9, 42, 10, 16)

/** Shooting stars spread down the map, each on its own slow loop so one appears every few seconds. */
const SHOOTING_STARS = [
  { top: 4, left: 78, duration: 9, delay: 1 },
  { top: 27, left: 64, duration: 11, delay: 4 },
  { top: 51, left: 88, duration: 8, delay: 6 },
  { top: 74, left: 70, duration: 13, delay: 2 },
  { top: 92, left: 82, duration: 10, delay: 8 },
]

function starStyle(star: Star): CSSProperties {
  return {
    left: `${star.left}%`,
    top: `${star.top}%`,
    width: star.size,
    height: star.size,
    animationDelay: `${star.delay}s`,
    animationDuration: `${star.duration}s`,
  }
}

/** The roadmap's night sky: faint star dust, a few shiny four-point stars, and the odd shooting star. */
export function MapSky() {
  return (
    <div className="map-sky" aria-hidden="true">
      {DUST.map((star, index) => (
        <span key={`dust-${index}`} className="sky-dust" style={starStyle(star)} />
      ))}
      {SPARKLES.map((star, index) => (
        <span key={`sparkle-${index}`} className="sky-sparkle" style={starStyle(star)} />
      ))}
      {SHOOTING_STARS.map((star, index) => (
        <span
          key={`shooting-${index}`}
          className="sky-shooting"
          style={{
            top: `${star.top}%`,
            left: `${star.left}%`,
            animationDuration: `${star.duration}s`,
            animationDelay: `${star.delay}s`,
          }}
        />
      ))}
    </div>
  )
}
