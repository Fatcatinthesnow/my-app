import { useEffect, useRef, useState } from 'react'
import type { EmbedController } from '../../music/embedPlayers'
import type { MusicLink } from '../../music/musicLinks'
import { loadCynthiaMusicOn, saveCynthiaMusicOn } from '../../storage'
import { MusicPlayer } from '../MusicPlayer'

export type BattleTrack = 'battle' | 'victory'

/** Played from YouTube (the app doesn't host them). */
const TRACKS: Record<BattleTrack, MusicLink> = {
  // "Battle! Champion Cynthia" from Diamond, Pearl & Platinum.
  battle: { source: 'youtube', kind: 'video', videoId: 'rXefFHRgyE0', url: 'https://www.youtube.com/watch?v=rXefFHRgyE0' },
  // "Victory! (Gym Leader)", which Platinum also plays after beating the Champion.
  victory: { source: 'youtube', kind: 'video', videoId: 'pF8SRlktnuc', url: 'https://www.youtube.com/watch?v=pF8SRlktnuc' },
}

interface BattleMusicProps {
  /** What to loop: Cynthia's theme during the battle, the victory theme after a win, or nothing. */
  track: BattleTrack | null
  /** Called when a theme starts, so the app can pause the study playlist. */
  onStart: () => void
}

/** Cynthia's battle theme, then the victory theme if you win, on a loop, with a button to turn it off. */
export function BattleMusic({ track, onStart }: BattleMusicProps) {
  const [musicOn, setMusicOn] = useState(loadCynthiaMusicOn)
  // Tagged with its track, so the victory theme still gets a try if the battle theme couldn't play.
  const [error, setError] = useState<{ track: BattleTrack; message: string } | null>(null)
  const controllerRef = useRef<EmbedController | null>(null)
  const trackError = error && error.track === track ? error.message : null
  const playing = track !== null && musicOn && !trackError

  useEffect(() => saveCynthiaMusicOn(musicOn), [musicOn])
  useEffect(() => {
    if (playing) onStart()
  }, [playing, onStart])

  function restart() {
    controllerRef.current?.seekTo(0)
    controllerRef.current?.setPlaying(true)
  }

  if (!track) return null
  const link = TRACKS[track]
  return (
    <div className="battle-music">
      <MusicPlayer
        link={link}
        trackKey={link.url}
        playing={playing}
        controllerRef={controllerRef}
        onEnded={restart}
        onError={(message) => setError({ track, message })}
      />
      <button type="button" className="button button-secondary" aria-pressed={musicOn} onClick={() => setMusicOn(!musicOn)}>
        {musicOn ? '♪ Music on' : '♪ Music off'}
      </button>
      {trackError && <span className="hint">{trackError}</span>}
    </div>
  )
}
