import { useEffect, useRef, useState, type FormEvent } from 'react'
import type { EmbedController, PlaybackProgress } from '../music/embedPlayers'
import {
  activePlaylist,
  createPlaylist,
  deletePlaylist,
  nextRepeatMode,
  renamePlaylist,
  updateActive,
  type PlaylistLibrary,
  type RepeatMode,
} from '../music/library'
import { fetchMusicInfo, parseMusicLink, type MusicLink } from '../music/musicLinks'
import {
  addItem,
  containsLink,
  coverUrl,
  currentItem,
  moveItem,
  removeItem,
  step,
  type Playlist,
  type PlaylistItem,
} from '../music/playlist'
import { loadPlaylistCollapsed, loadPlaylistLibrary, savePlaylistCollapsed, savePlaylistLibrary } from '../storage'
import { ChevronDownIcon, MusicNoteIcon, NextIcon, PauseIcon, PlayIcon, PreviousIcon, RepeatIcon } from './icons'
import { MusicPlayer } from './MusicPlayer'
import { PlaylistTabs } from './PlaylistTabs'

interface PlaylistCardProps {
  /** Whether the music should be playing; Start and Stop on the timer set it too. */
  playing: boolean
  onPlayingChange: (playing: boolean) => void
  timerRunning: boolean
  /** Show the link list and add form (on the Timer screen), or only the now-playing bar. */
  showEditor: boolean
}

interface Notice {
  kind: 'info' | 'error'
  text: string
}

const PROGRESS_POLL_MS = 500
/** Like most music players, "previous" restarts the song unless it just started. */
const RESTART_THRESHOLD_SECONDS = 3

const REPEAT_LABELS: Record<RepeatMode, string> = {
  all: 'Repeat playlist',
  one: 'Repeat one song',
  off: 'Repeat off',
}

function sourceLabel(link: MusicLink): string {
  if (link.source === 'youtube') return link.kind === 'playlist' ? 'YouTube playlist' : 'YouTube'
  return link.kind === 'set' ? 'SoundCloud playlist' : 'SoundCloud'
}

/** Formats seconds as "3:07" or "1:02:07". */
function formatTime(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = String(seconds % 60).padStart(2, '0')
  return hours > 0 ? `${hours}:${String(minutes).padStart(2, '0')}:${rest}` : `${minutes}:${rest}`
}

function Cover({ item, size }: { item: PlaylistItem; size: 'large' | 'small' | 'mini' }) {
  const url = coverUrl(item)
  const [failedUrl, setFailedUrl] = useState<string | null>(null)
  return (
    <span className={`cover cover-${size}`}>
      {url && failedUrl !== url ? (
        <img src={url} alt="" loading="lazy" onError={() => setFailedUrl(url)} />
      ) : (
        <MusicNoteIcon />
      )}
    </span>
  )
}

export function PlaylistCard({ playing, onPlayingChange, timerRunning, showEditor }: PlaylistCardProps) {
  const [library, setLibrary] = useState<PlaylistLibrary>(loadPlaylistLibrary)
  // Bumped whenever playback should restart, so the player remounts even for the same link.
  const [playCount, setPlayCount] = useState(0)
  // Links that failed to play during this visit; they get another chance after a reload.
  const [unplayableIds, setUnplayableIds] = useState<ReadonlySet<string>>(new Set())
  const [notice, setNotice] = useState<Notice | null>(null)
  const [linkText, setLinkText] = useState('')
  const [formError, setFormError] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)
  const [collapsed, setCollapsed] = useState(loadPlaylistCollapsed)
  const controllerRef = useRef<EmbedController | null>(null)
  // Tagged with the player it came from, so a new link never shows the old link's time.
  const [progress, setProgress] = useState<{ playerKey: string; value: PlaybackProgress } | null>(null)

  useEffect(() => savePlaylistLibrary(library), [library])
  useEffect(() => savePlaylistCollapsed(collapsed), [collapsed])

  const playlist = activePlaylist(library)
  const current = currentItem(playlist)
  const playerKey = current ? `${current.id}:${playCount}` : ''
  const visible = showEditor || ((playing || timerRunning) && current !== null)
  const shownProgress = progress?.playerKey === playerKey ? progress.value : null

  useEffect(() => {
    if (!playerKey || !visible) return
    const intervalId = setInterval(() => {
      controllerRef.current?.getProgress().then((value) => {
        if (value) setProgress({ playerKey, value })
      })
    }, PROGRESS_POLL_MS)
    return () => clearInterval(intervalId)
  }, [playerKey, visible])

  /** Changes the songs of the playlist that's showing. */
  function setPlaylist(update: (playlist: Playlist) => Playlist) {
    setLibrary((previous) => updateActive(previous, update))
  }

  function restartPlayer() {
    setPlayCount((count) => count + 1)
  }

  function selectPlaylist(id: string) {
    setLibrary((previous) => ({ ...previous, activeId: id }))
    restartPlayer()
    setNotice(null)
  }

  function handleEnded() {
    if (library.repeat === 'one') {
      restartPlayer()
      return
    }
    const isLast = current !== null && playlist.items.indexOf(current) === playlist.items.length - 1
    if (library.repeat === 'off' && isLast) {
      // Stop at the end, ready to start from the top next time.
      setPlaylist((previous) => ({ ...previous, currentId: previous.items[0]?.id ?? null }))
      restartPlayer()
      onPlayingChange(false)
      setNotice({ kind: 'info', text: `Finished “${playlist.name}”.` })
      return
    }
    stepTo(1)
  }

  function stepTo(direction: 1 | -1) {
    setPlaylist((previous) => step(previous, direction))
    restartPlayer()
  }

  function goBack() {
    if ((shownProgress?.position ?? 0) > RESTART_THRESHOLD_SECONDS) {
      seek(0)
    } else {
      stepTo(-1)
    }
  }

  function handleError(message: string) {
    if (!current) return
    const unplayable = new Set(unplayableIds).add(current.id)
    setUnplayableIds(unplayable)
    const title = `“${current.title}”`
    if (playlist.items.every((item) => unplayable.has(item.id))) {
      setNotice({ kind: 'error', text: `${title} couldn’t play. ${message} None of your links could play right now.` })
    } else {
      setNotice({ kind: 'error', text: `Skipped ${title}. ${message}` })
      stepTo(1)
    }
  }

  function playItem(id: string) {
    setPlaylist((previous) => ({ ...previous, currentId: id }))
    restartPlayer()
    // Choosing a link that failed gives it another try.
    setUnplayableIds((ids) => new Set([...ids].filter((unplayableId) => unplayableId !== id)))
    setNotice(null)
    onPlayingChange(true)
  }

  function seek(seconds: number) {
    controllerRef.current?.seekTo(seconds)
    if (shownProgress) setProgress({ playerKey, value: { ...shownProgress, position: seconds } })
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    const parsed = parseMusicLink(linkText)
    if (!parsed.ok) {
      setFormError(parsed.error)
      return
    }
    if (containsLink(playlist, parsed.link)) {
      setFormError(`That link is already in “${playlist.name}”.`)
      return
    }
    setAdding(true)
    const result = await fetchMusicInfo(parsed.link)
    setAdding(false)
    if (!result.ok) {
      setFormError(result.error)
      return
    }
    const { title, thumbnailUrl } = result
    setPlaylist((previous) => addItem(previous, { id: crypto.randomUUID(), title, thumbnailUrl, link: parsed.link }))
    setLinkText('')
    setNotice({ kind: 'info', text: `Added “${title}”.` })
  }

  const status = playing ? 'Playing' : timerRunning ? 'Paused' : 'Plays when you start the timer'
  const duration = shownProgress?.duration ?? 0
  const playButtonLabel = playing ? 'Pause music' : 'Play music'

  const repeatButton = (
    <button
      type="button"
      className={library.repeat === 'off' ? 'icon-button repeat-button' : 'icon-button repeat-button active'}
      aria-label={REPEAT_LABELS[library.repeat]}
      title={`${REPEAT_LABELS[library.repeat]}. Click for: ${REPEAT_LABELS[nextRepeatMode(library.repeat)].toLowerCase()}`}
      onClick={() => setLibrary((previous) => ({ ...previous, repeat: nextRepeatMode(previous.repeat) }))}
    >
      <RepeatIcon one={library.repeat === 'one'} />
    </button>
  )
  const previousButton = (
    <button
      type="button"
      className="icon-button"
      aria-label="Previous"
      title="Restart the song, or go to the previous one"
      onClick={goBack}
    >
      <PreviousIcon />
    </button>
  )
  const nextButton = (
    <button type="button" className="icon-button" aria-label="Next" title="Skip to the next song" onClick={() => stepTo(1)}>
      <NextIcon />
    </button>
  )

  const smallPlayButton = (
    <button
      type="button"
      className="play-button play-button-small"
      aria-label={playButtonLabel}
      onClick={() => onPlayingChange(!playing)}
    >
      {playing ? <PauseIcon /> : <PlayIcon />}
    </button>
  )

  return (
    <section
      className={`card music-card${showEditor ? '' : ' mini'}${collapsed ? ' collapsed' : ''}${visible ? '' : ' hidden'}`}
      aria-labelledby={showEditor ? 'playlist-heading' : undefined}
      aria-label={showEditor ? undefined : 'Music'}
    >
      {/* Off the Timer screen, a small corner player: just enough to pause or skip. */}
      {!showEditor ? (
        <div className="mini-player">
          {current && (
            <>
              <a className="mini-player-info" href="#/study/timer" title="Open the playlist">
                <Cover item={current} size="mini" />
                <span className="mini-player-title">{current.title}</span>
              </a>
              <div className="transport">
                {previousButton}
                {smallPlayButton}
                {nextButton}
              </div>
            </>
          )}
        </div>
      ) : (
        <div className="music-header">
          <h2 id="playlist-heading" className="card-title">
            <button
              type="button"
              className="collapse-toggle"
              aria-expanded={!collapsed}
              aria-controls="playlist-body"
              title={collapsed ? 'Show playlist' : 'Hide playlist (music keeps playing)'}
              onClick={() => setCollapsed(!collapsed)}
            >
              <ChevronDownIcon />
              Playlist
            </button>
          </h2>
          {collapsed && current && (
            <>
              <span className="collapsed-title">
                <span className="collapsed-playlist">{playlist.name} · </span>
                {current.title}
              </span>
              <div className="transport">
                {repeatButton}
                {previousButton}
                {smallPlayButton}
                {nextButton}
              </div>
            </>
          )}
        </div>
      )}

      {current && (
        <MusicPlayer
          key={current.link.source}
          link={current.link}
          trackKey={playerKey}
          playing={playing}
          controllerRef={controllerRef}
          onEnded={handleEnded}
          onError={handleError}
        />
      )}

      {/* Folding hides only the controls; the player above stays loaded, so music keeps playing. */}
      <div id="playlist-body" className="music-body" hidden={collapsed || !showEditor}>
        {showEditor && (
          <PlaylistTabs
            playlists={library.playlists}
            activeId={playlist.id}
            onSelect={selectPlaylist}
            onCreate={() => {
              setLibrary(createPlaylist)
              restartPlayer()
              setNotice(null)
            }}
            onRename={(id, name) => setLibrary((previous) => renamePlaylist(previous, id, name))}
            onDelete={(id) => {
              const name = library.playlists.find((entry) => entry.id === id)?.name
              setLibrary((previous) => deletePlaylist(previous, id))
              restartPlayer()
              setNotice({ kind: 'info', text: `Deleted “${name}”.` })
            }}
          />
        )}
        {current ? (
          <>
            <div className="now-playing">
              <Cover item={current} size="large" />
              <button
                type="button"
                className="play-button"
                aria-label={playButtonLabel}
                onClick={() => onPlayingChange(!playing)}
              >
                {playing ? <PauseIcon /> : <PlayIcon />}
              </button>
              <div className="now-playing-text">
                <span className="now-playing-title">{current.title}</span>
                <span className="now-playing-status">
                  {sourceLabel(current.link)} · {status}
                </span>
              </div>
              <div className="transport">
                {repeatButton}
                {previousButton}
                {nextButton}
              </div>
            </div>

            <div className="music-progress">
              <span className="music-time">{formatTime(shownProgress?.position ?? 0)}</span>
              <input
                type="range"
                aria-label="Position in song"
                min={0}
                max={Math.max(duration, 1)}
                step={1}
                value={Math.min(shownProgress?.position ?? 0, Math.max(duration, 1))}
                disabled={duration === 0}
                onChange={(event) => seek(Number(event.target.value))}
              />
              <span className="music-time">{duration > 0 ? formatTime(duration) : '–:––'}</span>
            </div>
          </>
        ) : (
          <p className="empty">
            {library.playlists.length > 1 ? `“${playlist.name}” is empty. ` : ''}
            Add YouTube or SoundCloud links, and they’ll play while the timer runs.
          </p>
        )}

        {notice && (
          <p className={notice.kind === 'error' ? 'hint notice-error' : 'hint'} role="status">
            {notice.text}
          </p>
        )}

        {showEditor && current && (
          <ol className="music-list" aria-label="Playlist links">
            {playlist.items.map((item, index) => {
              const isCurrent = item.id === current.id
              return (
                <li key={item.id} className={isCurrent ? 'music-item current' : 'music-item'}>
                  <button
                    type="button"
                    className="music-item-main"
                    aria-current={isCurrent ? 'true' : undefined}
                    aria-label={`Play ${item.title}`}
                    onClick={() => playItem(item.id)}
                  >
                    <Cover item={item} size="small" />
                    <span className="music-item-text">
                      <span className="music-item-title">{item.title}</span>
                      <span className="music-item-source">
                        {sourceLabel(item.link)}
                        {unplayableIds.has(item.id) && <span className="music-item-problem"> · Can’t play here</span>}
                      </span>
                    </span>
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move ${item.title} up`}
                    disabled={index === 0}
                    onClick={() => setPlaylist((previous) => moveItem(previous, item.id, -1))}
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    className="icon-button"
                    aria-label={`Move ${item.title} down`}
                    disabled={index === playlist.items.length - 1}
                    onClick={() => setPlaylist((previous) => moveItem(previous, item.id, 1))}
                  >
                    ↓
                  </button>
                  <button
                    type="button"
                    className="icon-button icon-button-danger"
                    aria-label={`Remove ${item.title}`}
                    onClick={() => {
                      setPlaylist((previous) => removeItem(previous, item.id))
                      if (isCurrent) setPlayCount((count) => count + 1)
                      setNotice({ kind: 'info', text: `Removed “${item.title}”.` })
                    }}
                  >
                    ×
                  </button>
                </li>
              )
            })}
          </ol>
        )}

        {showEditor && (
          <form className="music-add" onSubmit={handleAdd} noValidate>
            <label className="field">
              <span className="field-label">Add a link</span>
              <input
                type="url"
                inputMode="url"
                placeholder="Paste a YouTube or SoundCloud link"
                value={linkText}
                aria-invalid={formError !== null}
                aria-describedby={formError ? 'music-add-error' : undefined}
                onChange={(event) => {
                  setLinkText(event.target.value)
                  setFormError(null)
                }}
              />
            </label>
            <button type="submit" className="button button-primary" disabled={adding}>
              {adding ? 'Adding…' : 'Add'}
            </button>
            {formError && (
              <p id="music-add-error" className="field-error music-add-error" role="alert">
                {formError}
              </p>
            )}
          </form>
        )}
      </div>
    </section>
  )
}
