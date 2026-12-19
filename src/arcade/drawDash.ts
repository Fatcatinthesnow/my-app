import { percentDone, SHIP_CEILING, SPEED, type Level, type LevelTheme, type RunState, type SpeedSetting } from './physics'

const VIEW_HEIGHT_BLOCKS = 10
const GROUND_FROM_BOTTOM_BLOCKS = 2
const PLAYER_FROM_LEFT_BLOCKS = 5

const SUNRISE_COLORS = {
  skyTop: '#140b2b',
  skyBottom: '#4a1d3f',
  sunCore: 'rgba(255, 179, 71, 0.55)',
  sunMiddle: 'rgba(240, 100, 43, 0.25)',
  sunEdge: 'rgba(192, 38, 45, 0)',
  /** A dark disc over the sun's center, for an eclipse. */
  sunDisc: null as string | null,
  /** Whether flames, solar flares, and embers are drawn. */
  burning: false,
  star: 'rgba(255, 244, 230, 0.5)',
  ground: '#110a1e',
  groundLine: '#ff9a3c',
  gridLine: 'rgba(255, 154, 60, 0.12)',
  block: '#1d1233',
  blockEdge: '#ff9a3c',
  blockGrid: 'rgba(255, 154, 60, 0.18)',
  spike: '#160d26',
  spikeEdge: '#ffe0b8',
  bounce: '#ffd23f',
  cubeLight: '#ffb347',
  cubeDark: '#e0542a',
  shipPortal: '#ff5fd2',
  cubePortal: '#5cff9d',
  text: '#fff4e6',
}

const THEME_COLORS: Record<LevelTheme, typeof SUNRISE_COLORS> = {
  sunrise: SUNRISE_COLORS,
  // On fire: a dark red sky over flames, with a flaring white-hot sun and rising embers.
  solarFlare: {
    ...SUNRISE_COLORS,
    burning: true,
    skyTop: '#2a0202',
    skyBottom: '#c92a00',
    sunCore: 'rgba(255, 255, 225, 1)',
    sunMiddle: 'rgba(255, 150, 0, 0.75)',
    sunEdge: 'rgba(255, 40, 0, 0)',
    star: 'rgba(255, 170, 60, 0)',
    ground: '#1c0101',
    groundLine: '#ffd23f',
    gridLine: 'rgba(255, 110, 0, 0.3)',
    block: '#240202',
    blockEdge: '#ff8a00',
    blockGrid: 'rgba(255, 110, 0, 0.35)',
    spike: '#140101',
    spikeEdge: '#fff1b0',
    cubeLight: '#fffbe0',
    cubeDark: '#ffb000',
    text: '#fff6d6',
  },
  // Inverted: a black sky and solid white ground, blocks, and spikes, under a black disc ringed with white light.
  eclipse: {
    ...SUNRISE_COLORS,
    skyTop: '#000000',
    skyBottom: '#000000',
    sunCore: 'rgba(255, 255, 255, 1)',
    sunMiddle: 'rgba(255, 255, 255, 0.3)',
    sunEdge: 'rgba(255, 255, 255, 0)',
    sunDisc: '#000000',
    star: 'rgba(255, 255, 255, 0.7)',
    ground: '#ffffff',
    groundLine: '#ffffff',
    gridLine: 'rgba(0, 0, 0, 0.28)',
    block: '#ffffff',
    blockEdge: '#000000',
    blockGrid: 'rgba(0, 0, 0, 0.28)',
    spike: '#ffffff',
    spikeEdge: '#000000',
    cubeLight: '#ffffff',
    cubeDark: '#a8a8a8',
    text: '#ffffff',
  },
}

/** Each speed has its own color and number of arrows, so a portal reads at a glance. */
const SPEED_PORTALS: Record<SpeedSetting, { color: string; label: string }> = {
  1: { color: '#38bdff', label: '1x' },
  2: { color: '#c77dff', label: '2x' },
  4: { color: '#ff2d55', label: '4x' },
}

export interface Particle {
  x: number
  y: number
  velocityX: number
  velocityY: number
  life: number
}

/** The moment being drawn: the run plus the effects that only exist on screen. */
export interface Scene {
  run: RunState
  /** The cube's spin, in radians. */
  rotation: number
  /** How far the camera has risen to follow the player, in blocks. */
  cameraY: number
  particles: Particle[]
  attemptNumber: number
  /** False while the crash burst plays. */
  showPlayer: boolean
}

/** A wavering value from 0 to 1, different at each place and moment. */
function flicker(place: number, seconds: number): number {
  return 0.5 + 0.25 * Math.sin(place * 1.7 + seconds * 7) + 0.25 * Math.sin(place * 4.3 - seconds * 11)
}

/** Tongues of fire leaping off the sun's edge, and arcs of flame looping out and back. */
function drawSolarFlares(context: CanvasRenderingContext2D, sunX: number, sunY: number, radius: number, seconds: number) {
  const TONGUES = 22
  context.save()
  context.globalCompositeOperation = 'lighter'
  context.fillStyle = 'rgba(255, 120, 0, 0.5)'
  for (let tongue = 0; tongue < TONGUES; tongue++) {
    const angle = (tongue / TONGUES) * Math.PI * 2 + seconds * 0.08
    const reach = radius * (0.72 + 0.55 * flicker(tongue, seconds))
    const halfWidth = 0.13
    context.beginPath()
    context.moveTo(sunX + Math.cos(angle - halfWidth) * radius * 0.5, sunY + Math.sin(angle - halfWidth) * radius * 0.5)
    context.lineTo(sunX + Math.cos(angle) * reach, sunY + Math.sin(angle) * reach)
    context.lineTo(sunX + Math.cos(angle + halfWidth) * radius * 0.5, sunY + Math.sin(angle + halfWidth) * radius * 0.5)
    context.closePath()
    context.fill()
  }
  context.strokeStyle = 'rgba(255, 190, 60, 0.75)'
  context.lineCap = 'round'
  for (let arc = 0; arc < 3; arc++) {
    const angle = arc * 2.1 + seconds * 0.15
    const spread = 0.5
    const height = radius * (1.1 + 0.5 * flicker(arc * 5, seconds * 0.4))
    context.lineWidth = radius * 0.05
    context.beginPath()
    context.moveTo(sunX + Math.cos(angle - spread) * radius * 0.55, sunY + Math.sin(angle - spread) * radius * 0.55)
    context.quadraticCurveTo(
      sunX + Math.cos(angle) * height,
      sunY + Math.sin(angle) * height,
      sunX + Math.cos(angle + spread) * radius * 0.55,
      sunY + Math.sin(angle + spread) * radius * 0.55,
    )
    context.stroke()
  }
  context.restore()
}

/** Flames licking up from the ground, staying low so spikes still stand out, and embers drifting up past them. */
function drawFire(
  context: CanvasRenderingContext2D,
  toScreenX: (x: number) => number,
  groundY: number,
  unit: number,
  width: number,
  cameraX: number,
  seconds: number,
) {
  const FLAME_SPACING = 0.7
  const lastFlame = cameraX + width / unit + 1
  context.save()
  context.globalCompositeOperation = 'lighter'
  const fire = context.createLinearGradient(0, groundY, 0, groundY - unit * 1.2)
  fire.addColorStop(0, 'rgba(255, 200, 40, 0.75)')
  fire.addColorStop(0.5, 'rgba(255, 80, 0, 0.5)')
  fire.addColorStop(1, 'rgba(200, 0, 0, 0)')
  context.fillStyle = fire
  for (let flame = Math.floor(cameraX / FLAME_SPACING) * FLAME_SPACING; flame < lastFlame; flame += FLAME_SPACING) {
    const left = toScreenX(flame)
    const flameWidth = unit * FLAME_SPACING * 1.3
    const flameHeight = unit * (0.45 + 0.75 * flicker(flame, seconds))
    const sway = unit * 0.2 * Math.sin(flame * 2 + seconds * 5)
    context.beginPath()
    context.moveTo(left, groundY)
    context.quadraticCurveTo(left + flameWidth * 0.1, groundY - flameHeight * 0.6, left + flameWidth / 2 + sway, groundY - flameHeight)
    context.quadraticCurveTo(left + flameWidth * 0.9, groundY - flameHeight * 0.6, left + flameWidth, groundY)
    context.closePath()
    context.fill()
  }
  context.fillStyle = 'rgba(255, 190, 80, 0.9)'
  const EMBERS = 45
  for (let ember = 0; ember < EMBERS; ember++) {
    const rise = ((ember * 0.137 + seconds * (0.12 + (ember % 5) * 0.03)) % 1)
    const emberX = (((ember * 61.8) % 100) / 100) * width + Math.sin(seconds * 2 + ember) * unit * 0.4
    const size = 1 + (ember % 3)
    context.globalAlpha = 1 - rise
    context.fillRect(emberX, groundY * (1 - rise), size, size)
  }
  context.restore()
}

/** Draws one frame of Solar Dash, sized to the canvas as it appears on the page. */
export function drawFrame(context: CanvasRenderingContext2D, level: Level, scene: Scene) {
  const { canvas } = context
  const { run, rotation, cameraY, particles, attemptNumber } = scene
  const colors = THEME_COLORS[level.theme]
  const ratio = window.devicePixelRatio || 1
  const width = canvas.clientWidth
  const height = canvas.clientHeight
  if (canvas.width !== Math.round(width * ratio) || canvas.height !== Math.round(height * ratio)) {
    canvas.width = Math.round(width * ratio)
    canvas.height = Math.round(height * ratio)
  }
  context.setTransform(ratio, 0, 0, ratio, 0, 0)

  const unit = height / VIEW_HEIGHT_BLOCKS
  const groundY = height - GROUND_FROM_BOTTOM_BLOCKS * unit + cameraY * unit
  const cameraX = run.x - PLAYER_FROM_LEFT_BLOCKS
  const toScreenX = (x: number) => (x - cameraX) * unit
  const toScreenY = (y: number) => groundY - y * unit

  // Sky, a distant sun, and stars that drift slower than the ground.
  const sky = context.createLinearGradient(0, 0, 0, height)
  sky.addColorStop(0, colors.skyTop)
  sky.addColorStop(1, colors.skyBottom)
  context.fillStyle = sky
  context.fillRect(0, 0, width, height)

  const sunX = width * 0.78 - ((run.x * unit * 0.03) % (width * 1.6))
  const sunY = height * 0.42 + cameraY * unit * 0.2
  const sunRadius = height * 0.24
  const sun = context.createRadialGradient(sunX, sunY, sunRadius * 0.2, sunX, sunY, sunRadius)
  sun.addColorStop(0, colors.sunCore)
  sun.addColorStop(0.7, colors.sunMiddle)
  sun.addColorStop(1, colors.sunEdge)
  context.fillStyle = sun
  context.beginPath()
  context.arc(sunX, sunY, sunRadius, 0, Math.PI * 2)
  context.fill()
  const seconds = performance.now() / 1000
  if (colors.burning) drawSolarFlares(context, sunX, sunY, sunRadius, seconds)
  if (colors.sunDisc) {
    context.fillStyle = colors.sunDisc
    context.beginPath()
    context.arc(sunX, sunY, sunRadius * 0.42, 0, Math.PI * 2)
    context.fill()
  }

  context.fillStyle = colors.star
  for (let star = 0; star < 40; star++) {
    const starX = (((star * 137.5) % 100) / 100) * width * 1.5 - ((run.x * unit * 0.1) % (width * 1.5))
    const wrappedX = starX < 0 ? starX + width * 1.5 : starX
    const starY = (((star * 71.3) % 100) / 100) * (groundY - unit)
    context.fillRect(wrappedX, starY, 1.5, 1.5)
  }

  // The ground and its glowing edge.
  context.fillStyle = colors.ground
  context.fillRect(0, groundY, width, height - groundY)
  context.strokeStyle = colors.gridLine
  context.lineWidth = 1
  for (let line = Math.floor(cameraX / 2) * 2; line < cameraX + width / unit + 2; line += 2) {
    context.beginPath()
    context.moveTo(toScreenX(line), groundY)
    context.lineTo(toScreenX(line), height)
    context.stroke()
  }
  context.shadowColor = colors.groundLine
  context.shadowBlur = 8
  context.strokeStyle = colors.groundLine
  context.lineWidth = 2
  context.beginPath()
  context.moveTo(0, groundY)
  context.lineTo(width, groundY)
  context.stroke()
  context.shadowBlur = 0
  if (colors.burning) drawFire(context, toScreenX, groundY, unit, width, cameraX, seconds)

  // "Attempt 3" floats over the start, like a sign the cube runs past.
  context.fillStyle = colors.text
  context.font = `600 ${Math.round(unit * 0.8)}px Inter, system-ui, sans-serif`
  context.textAlign = 'left'
  context.fillText(`Attempt ${attemptNumber}`, toScreenX(1), toScreenY(5))

  const viewRight = cameraX + width / unit + 1
  level.objects.forEach((object, index) => {
    const objectRight = object.x + (object.kind === 'block' ? object.width : 1)
    if (objectRight < cameraX - 1 || object.x > viewRight) return
    const left = toScreenX(object.x)
    if (object.kind === 'block') {
      const top = toScreenY(object.y + object.height)
      context.fillStyle = colors.block
      context.fillRect(left, top, object.width * unit, object.height * unit)
      context.strokeStyle = colors.blockGrid
      context.lineWidth = 1
      for (let column = 1; column < object.width; column++) {
        context.beginPath()
        context.moveTo(left + column * unit, top)
        context.lineTo(left + column * unit, top + object.height * unit)
        context.stroke()
      }
      for (let row = 1; row < object.height; row++) {
        context.beginPath()
        context.moveTo(left, top + row * unit)
        context.lineTo(left + object.width * unit, top + row * unit)
        context.stroke()
      }
      context.strokeStyle = colors.blockEdge
      context.lineWidth = 2
      context.strokeRect(left + 1, top + 1, object.width * unit - 2, object.height * unit - 2)
    } else if (object.kind === 'spike') {
      const base = toScreenY(object.flipped ? object.y + 1 : object.y)
      const tip = toScreenY(object.flipped ? object.y + 0.1 : object.y + 0.9)
      context.fillStyle = colors.spike
      context.strokeStyle = colors.spikeEdge
      context.lineWidth = 1.5
      context.beginPath()
      context.moveTo(left + unit * 0.06, base)
      context.lineTo(left + unit * 0.5, tip)
      context.lineTo(left + unit * 0.94, base)
      context.closePath()
      context.fill()
      context.stroke()
    } else if (object.kind === 'pad') {
      const bottom = toScreenY(object.y)
      context.fillStyle = colors.bounce
      context.shadowColor = colors.bounce
      context.shadowBlur = run.used.includes(index) ? 0 : 12
      context.beginPath()
      context.ellipse(left + unit / 2, bottom, unit * 0.42, unit * 0.22, 0, Math.PI, 0)
      context.fill()
      context.shadowBlur = 0
    } else if (object.kind === 'speed') {
      const { color, label } = SPEED_PORTALS[object.speed]
      const centerX = left + unit / 2
      const portalHeight = unit * 3.4
      const top = toScreenY(0) - portalHeight
      context.globalAlpha = run.used.includes(index) ? 0.4 : 1
      // A band of light with one arrow per step of speed, pointing the way the player runs.
      const plateWidth = unit * 2.1
      // A dark plate behind the arrows keeps their color true against any sky.
      context.fillStyle = 'rgba(8, 4, 20, 0.82)'
      context.strokeStyle = color
      context.lineWidth = 2
      context.beginPath()
      context.roundRect(centerX - plateWidth / 2, top, plateWidth, portalHeight, unit * 0.3)
      context.fill()
      context.stroke()
      context.strokeStyle = color
      context.shadowColor = color
      context.shadowBlur = 14
      context.lineWidth = unit * 0.16
      context.lineCap = 'round'
      context.lineJoin = 'round'
      const arrowHalfHeight = unit * 0.5
      const arrowDepth = unit * 0.34
      const arrowGap = unit * 0.36
      const firstTip = centerX - ((object.speed - 1) * arrowGap) / 2 + arrowDepth / 2
      const middleY = top + portalHeight * 0.58
      for (let arrow = 0; arrow < object.speed; arrow++) {
        const tip = firstTip + arrow * arrowGap
        context.beginPath()
        context.moveTo(tip - arrowDepth, middleY - arrowHalfHeight)
        context.lineTo(tip, middleY)
        context.lineTo(tip - arrowDepth, middleY + arrowHalfHeight)
        context.stroke()
      }
      context.lineCap = 'butt'
      context.lineJoin = 'miter'
      context.fillStyle = color
      context.font = `700 ${Math.round(unit * 0.62)}px Inter, system-ui, sans-serif`
      context.textAlign = 'center'
      context.fillText(label, centerX, top + unit * 0.55)
      context.textAlign = 'left'
      context.shadowBlur = 0
      context.globalAlpha = 1
    } else if (object.kind === 'portal') {
      const color = object.mode === 'ship' ? colors.shipPortal : colors.cubePortal
      context.strokeStyle = color
      context.fillStyle = `${color}33`
      context.shadowColor = color
      context.shadowBlur = 16
      context.lineWidth = unit * 0.14
      context.beginPath()
      context.ellipse(left + unit / 2, toScreenY(object.y + 1.5), unit * 0.4, unit * 1.5, 0, 0, Math.PI * 2)
      context.fill()
      context.stroke()
      context.shadowBlur = 0
    } else {
      const used = run.used.includes(index)
      context.strokeStyle = colors.bounce
      context.fillStyle = 'rgba(255, 210, 63, 0.25)'
      context.globalAlpha = used ? 0.35 : 1
      context.shadowColor = colors.bounce
      context.shadowBlur = used ? 0 : 14
      context.lineWidth = unit * 0.1
      context.beginPath()
      context.arc(left + unit / 2, toScreenY(object.y + 0.5), unit * 0.36, 0, Math.PI * 2)
      context.fill()
      context.stroke()
      context.shadowBlur = 0
      context.globalAlpha = 1
    }
  })

  // The finish line.
  const finishX = toScreenX(level.length + 1)
  if (finishX < width + unit) {
    const glow = context.createLinearGradient(finishX - unit * 2, 0, finishX, 0)
    glow.addColorStop(0, 'rgba(255, 210, 63, 0)')
    glow.addColorStop(1, 'rgba(255, 210, 63, 0.45)')
    context.fillStyle = glow
    context.fillRect(finishX - unit * 2, 0, unit * 2, groundY)
    context.fillStyle = colors.bounce
    context.fillRect(finishX - 2, 0, 3, groundY)
  }

  // In ship mode, a glowing ceiling marks the top of the flight space.
  if (run.mode === 'ship') {
    const ceilingY = toScreenY(SHIP_CEILING)
    context.fillStyle = colors.ground
    context.fillRect(0, 0, width, ceilingY)
    context.shadowColor = colors.shipPortal
    context.shadowBlur = 8
    context.strokeStyle = colors.shipPortal
    context.lineWidth = 2
    context.beginPath()
    context.moveTo(0, ceilingY)
    context.lineTo(width, ceilingY)
    context.stroke()
    context.shadowBlur = 0
  }

  // The player: a cube spinning in the air, or a ship tilted the way it's flying.
  if (scene.showPlayer) {
    context.save()
    context.translate(toScreenX(run.x + 0.5), toScreenY(run.y + 0.5))
    const body = context.createLinearGradient(-unit / 2, -unit / 2, unit / 2, unit / 2)
    body.addColorStop(0, colors.cubeLight)
    body.addColorStop(1, colors.cubeDark)
    context.fillStyle = body
    context.strokeStyle = colors.skyTop
    context.lineWidth = 2
    context.shadowColor = colors.cubeLight
    context.shadowBlur = 10
    if (run.mode === 'ship') {
      context.rotate(-Math.atan2(run.velocityY, SPEED * run.speed))
      context.beginPath()
      context.moveTo(-unit * 0.5, 0)
      context.lineTo(unit * 0.55, unit * 0.12)
      context.lineTo(unit * 0.25, unit * 0.45)
      context.lineTo(-unit * 0.5, unit * 0.45)
      context.closePath()
      context.fill()
      context.shadowBlur = 0
      context.stroke()
      context.fillRect(-unit * 0.38, -unit * 0.42, unit * 0.42, unit * 0.42)
      context.strokeRect(-unit * 0.38, -unit * 0.42, unit * 0.42, unit * 0.42)
    } else {
      context.rotate(rotation)
      context.fillRect(-unit / 2, -unit / 2, unit, unit)
      context.shadowBlur = 0
      context.strokeRect(-unit / 2 + 1, -unit / 2 + 1, unit - 2, unit - 2)
      context.strokeRect(-unit * 0.22, -unit * 0.22, unit * 0.44, unit * 0.44)
    }
    context.restore()
  }

  for (const particle of particles) {
    context.globalAlpha = Math.max(0, particle.life)
    context.fillStyle = colors.cubeLight
    const size = unit * 0.22
    context.fillRect(toScreenX(particle.x) - size / 2, toScreenY(particle.y) - size / 2, size, size)
  }
  context.globalAlpha = 1

  // Progress bar along the top.
  const barWidth = Math.min(width * 0.5, 320)
  const barX = (width - barWidth) / 2
  const percent = percentDone(level, run)
  context.fillStyle = 'rgba(255, 244, 230, 0.15)'
  context.fillRect(barX, 12, barWidth, 8)
  context.fillStyle = colors.groundLine
  context.fillRect(barX, 12, (barWidth * percent) / 100, 8)
  context.fillStyle = colors.text
  context.font = '600 12px Inter, system-ui, sans-serif'
  context.textAlign = 'left'
  context.fillText(`${percent}%`, barX + barWidth + 8, 21)
}
