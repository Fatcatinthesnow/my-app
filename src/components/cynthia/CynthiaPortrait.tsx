import { useEffect, useRef, useState } from 'react'
import { CYNTHIA_SPRITE_URL } from '../../cynthia/display'

const FRAME_SIZE = 80

/**
 * Cynthia's Platinum battle sprite: the first animation frame, with the game's green
 * background color (the top-left pixel) made transparent.
 */
export function CynthiaPortrait({ size = FRAME_SIZE }: { size?: number }) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const image = new Image()
    image.crossOrigin = 'anonymous'
    image.onload = () => {
      const context = canvasRef.current?.getContext('2d', { willReadFrequently: true })
      if (!context) return
      context.drawImage(image, 0, 0, FRAME_SIZE, FRAME_SIZE, 0, 0, FRAME_SIZE, FRAME_SIZE)
      const pixels = context.getImageData(0, 0, FRAME_SIZE, FRAME_SIZE)
      const [red, green, blue] = pixels.data
      for (let i = 0; i < pixels.data.length; i += 4) {
        if (pixels.data[i] === red && pixels.data[i + 1] === green && pixels.data[i + 2] === blue) pixels.data[i + 3] = 0
      }
      context.putImageData(pixels, 0, 0)
    }
    image.onerror = () => setFailed(true)
    image.src = CYNTHIA_SPRITE_URL
  }, [])

  if (failed) return null
  return (
    <canvas
      ref={canvasRef}
      className="cynthia-portrait"
      width={FRAME_SIZE}
      height={FRAME_SIZE}
      style={{ width: size, height: size }}
      role="img"
      aria-label="Champion Cynthia"
    />
  )
}
