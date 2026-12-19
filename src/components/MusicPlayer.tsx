import { useEffect, useRef, type RefObject } from 'react'
import { createEmbedController, type EmbedCallbacks, type EmbedController } from '../music/embedPlayers'
import type { MusicLink } from '../music/musicLinks'

interface MusicPlayerProps extends EmbedCallbacks {
  link: MusicLink
  /** Changes whenever a song should start from the top, even the same song again. */
  trackKey: string
  playing: boolean
  /** Filled with the player's controller, so the parent can read progress and seek. */
  controllerRef: RefObject<EmbedController | null>
}

/**
 * The hidden YouTube or SoundCloud player; the playlist card draws its own controls. It's
 * created once per mount and loads each new `trackKey` in place, so the parent only gives it
 * a new `key` when switching between services.
 */
export function MusicPlayer({ link, trackKey, playing, controllerRef, onEnded, onError }: MusicPlayerProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const initialRef = useRef({ link, playing })
  const callbacksRef = useRef<EmbedCallbacks>({ onEnded, onError })
  const linkRef = useRef(link)
  const loadedTrackKeyRef = useRef(trackKey)

  useEffect(() => {
    callbacksRef.current = { onEnded, onError }
    linkRef.current = link
  })

  useEffect(() => {
    const container = containerRef.current
    if (!container) return
    const controller = createEmbedController(container, initialRef.current.link, {
      onEnded: () => callbacksRef.current.onEnded(),
      onError: (message) => callbacksRef.current.onError(message),
    })
    controller.setPlaying(initialRef.current.playing)
    controllerRef.current = controller
    return () => {
      controller.destroy()
      if (controllerRef.current === controller) controllerRef.current = null
    }
  }, [controllerRef])

  useEffect(() => {
    if (trackKey === loadedTrackKeyRef.current) return
    loadedTrackKeyRef.current = trackKey
    controllerRef.current?.load(linkRef.current)
  }, [controllerRef, trackKey])

  useEffect(() => {
    controllerRef.current?.setPlaying(playing)
  }, [controllerRef, playing])

  return <div ref={containerRef} className="music-embed" aria-hidden="true" />
}
