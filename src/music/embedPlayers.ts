import type { MusicLink } from './musicLinks'

export interface PlaybackProgress {
  /** Seconds into the current video or track. */
  position: number
  /** Its length in seconds, or 0 if not known yet. */
  duration: number
}

/** What the app needs from any embedded player, whichever service it comes from. */
export interface EmbedController {
  setPlaying(playing: boolean): void
  /**
   * Switches to another link from the same service (or restarts this one) in the player that's
   * already open. Reusing it matters: a browser won't let a brand-new player start in a
   * background tab, so the next song would wait until you came back.
   */
  load(link: MusicLink): void
  /** Resolves to null until the player is ready. */
  getProgress(): Promise<PlaybackProgress | null>
  seekTo(seconds: number): void
  destroy(): void
}

export interface EmbedCallbacks {
  /** The link finished (the last video or track, for a playlist). */
  onEnded(): void
  onError(message: string): void
}

interface SoundCloudWidget {
  bind(event: string, listener: () => void): void
  load(url: string, options: Record<string, unknown> & { callback?: () => void }): void
  play(): void
  pause(): void
  seekTo(milliseconds: number): void
  getPosition(callback: (milliseconds: number) => void): void
  getDuration(callback: (milliseconds: number) => void): void
  getSounds(callback: (sounds: unknown[]) => void): void
  getCurrentSoundIndex(callback: (index: number) => void): void
}

declare global {
  interface Window {
    YT?: typeof YT
    onYouTubeIframeAPIReady?: () => void
    SC?: { Widget: (iframe: HTMLIFrameElement) => SoundCloudWidget }
  }
}

const loadedScripts = new Map<string, Promise<void>>()

function loadScript(src: string, isReady: () => boolean): Promise<void> {
  if (isReady()) return Promise.resolve()
  let promise = loadedScripts.get(src)
  if (!promise) {
    promise = new Promise<void>((resolve, reject) => {
      const script = document.createElement('script')
      script.src = src
      script.async = true
      script.onload = () => resolve()
      script.onerror = () => {
        loadedScripts.delete(src)
        script.remove()
        reject(new Error(`Couldn't load ${src}`))
      }
      document.head.append(script)
    })
    loadedScripts.set(src, promise)
  }
  return promise
}

function loadYouTubeApi(): Promise<void> {
  if (window.YT?.Player) return Promise.resolve()
  // YouTube's script finishes setting up after it loads, then calls this global.
  const ready = new Promise<void>((resolve) => {
    const previous = window.onYouTubeIframeAPIReady
    window.onYouTubeIframeAPIReady = () => {
      previous?.()
      resolve()
    }
  })
  return loadScript('https://www.youtube.com/iframe_api', () => false).then(() => ready)
}

function youTubeErrorMessage(code: number): string {
  // YouTube reports both "embedding blocked" and some unavailable videos this way.
  if (code === 101 || code === 150) return 'YouTube won’t play it here: it may be blocked from other sites or no longer available.'
  if (code === 100) return 'It was removed or made private.'
  return 'YouTube couldn’t play it.'
}

type YouTubeLink = Extract<MusicLink, { source: 'youtube' }>
type SoundCloudLink = Extract<MusicLink, { source: 'soundcloud' }>

function createYouTubeController(container: HTMLElement, initialLink: YouTubeLink, callbacks: EmbedCallbacks): EmbedController {
  let player: YT.Player | null = null
  let ready = false
  let wantPlaying = false
  let destroyed = false
  let link = initialLink
  // Set when a new link arrives before the player is ready to take it.
  let loadPending = false

  function apply() {
    if (!player || !ready) return
    if (wantPlaying) player.playVideo()
    else player.pauseVideo()
  }

  function loadLink() {
    if (!player || !ready) {
      loadPending = true
      return
    }
    loadPending = false
    // "load" starts playing right away; "cue" only gets it ready.
    if (link.kind === 'video') {
      if (wantPlaying) player.loadVideoById(link.videoId)
      else player.cueVideoById(link.videoId)
    } else {
      const playlist = { list: link.listId, listType: 'playlist' as const }
      if (wantPlaying) player.loadPlaylist(playlist)
      else player.cuePlaylist(playlist)
    }
  }

  function isLastInPlaylist(target: YT.Player) {
    const videos = target.getPlaylist()
    return !videos || target.getPlaylistIndex() >= videos.length - 1
  }

  // YouTube replaces the element it's given with an iframe, so give it one React doesn't own.
  const target = document.createElement('div')
  container.append(target)

  loadYouTubeApi()
    .then(() => {
      if (destroyed || !window.YT) return
      player = new window.YT.Player(target, {
        width: '100%',
        height: '100%',
        videoId: link.kind === 'video' ? link.videoId : undefined,
        playerVars: {
          playsinline: 1,
          rel: 0,
          ...(link.kind === 'playlist' ? { listType: 'playlist', list: link.listId } : {}),
        },
        events: {
          onReady: () => {
            ready = true
            if (loadPending) loadLink()
            else if (wantPlaying) apply()
          },
          onStateChange: (event) => {
            if (event.data === window.YT?.PlayerState.ENDED && (link.kind === 'video' || isLastInPlaylist(event.target))) {
              callbacks.onEnded()
            }
          },
          onError: (event) => {
            // Inside a playlist, skip just the broken video.
            if (link.kind === 'playlist' && !isLastInPlaylist(event.target)) {
              event.target.nextVideo()
            } else {
              callbacks.onError(youTubeErrorMessage(event.data))
            }
          },
        },
      })
    })
    .catch(() => {
      if (!destroyed) callbacks.onError('Couldn’t load YouTube. Check your internet connection.')
    })

  return {
    setPlaying(playing) {
      wantPlaying = playing
      apply()
    },
    load(nextLink) {
      if (nextLink.source !== 'youtube') throw new Error('The YouTube player can only load YouTube links.')
      link = nextLink
      loadLink()
    },
    async getProgress() {
      if (!player || !ready) return null
      return { position: player.getCurrentTime(), duration: player.getDuration() }
    },
    seekTo(seconds) {
      if (player && ready) player.seekTo(seconds, true)
    },
    destroy() {
      destroyed = true
      player?.destroy()
      container.replaceChildren()
    },
  }
}

const SOUNDCLOUD_OPTIONS = { visual: false, show_comments: false, color: '#5e6ad2' }

function soundCloudHeight(link: SoundCloudLink): string {
  return link.kind === 'set' ? '300' : '166'
}

function createSoundCloudController(
  container: HTMLElement,
  initialLink: SoundCloudLink,
  callbacks: EmbedCallbacks,
): EmbedController {
  let widget: SoundCloudWidget | null = null
  let ready = false
  let wantPlaying = false
  let destroyed = false
  let link = initialLink
  // Set when a new link arrives before the widget is ready to take it.
  let loadPending = false

  function apply() {
    if (!widget || !ready) return
    if (wantPlaying) widget.play()
    else widget.pause()
  }

  function loadLink() {
    if (!widget || !ready) {
      loadPending = true
      return
    }
    loadPending = false
    ready = false
    iframe.height = soundCloudHeight(link)
    widget.load(link.url, {
      ...SOUNDCLOUD_OPTIONS,
      auto_play: wantPlaying,
      callback: () => {
        ready = true
        // Play or pause may have been pressed while it was loading.
        apply()
      },
    })
  }

  const iframe = document.createElement('iframe')
  iframe.title = 'SoundCloud player'
  iframe.allow = 'autoplay'
  iframe.width = '100%'
  iframe.height = soundCloudHeight(link)
  iframe.src =
    `https://w.soundcloud.com/player/?url=${encodeURIComponent(link.url)}&auto_play=false&` +
    new URLSearchParams(Object.entries(SOUNDCLOUD_OPTIONS).map(([key, value]) => [key, String(value)])).toString()
  container.append(iframe)

  loadScript('https://w.soundcloud.com/player/api.js', () => Boolean(window.SC))
    .then(() => {
      if (destroyed || !window.SC) return
      widget = window.SC.Widget(iframe)
      widget.bind('ready', () => {
        ready = true
        if (loadPending) loadLink()
        else if (wantPlaying) apply()
      })
      widget.bind('finish', () => {
        if (link.kind === 'track') {
          callbacks.onEnded()
          return
        }
        widget?.getSounds((sounds) =>
          widget?.getCurrentSoundIndex((index) => {
            if (index >= sounds.length - 1) callbacks.onEnded()
          }),
        )
      })
      widget.bind('error', () => callbacks.onError('SoundCloud couldn’t play it.'))
    })
    .catch(() => {
      if (!destroyed) callbacks.onError('Couldn’t load SoundCloud. Check your internet connection.')
    })

  return {
    setPlaying(playing) {
      wantPlaying = playing
      apply()
    },
    load(nextLink) {
      if (nextLink.source !== 'soundcloud') throw new Error('The SoundCloud player can only load SoundCloud links.')
      link = nextLink
      loadLink()
    },
    async getProgress() {
      const current = widget
      if (!current || !ready) return null
      const [position, duration] = await Promise.all([
        new Promise<number>((resolve) => current.getPosition(resolve)),
        new Promise<number>((resolve) => current.getDuration(resolve)),
      ])
      return { position: position / 1000, duration: duration / 1000 }
    },
    seekTo(seconds) {
      if (widget && ready) widget.seekTo(seconds * 1000)
    },
    destroy() {
      destroyed = true
      container.replaceChildren()
    },
  }
}

/** Puts the right service's player inside `container`. */
export function createEmbedController(
  container: HTMLElement,
  link: MusicLink,
  callbacks: EmbedCallbacks,
): EmbedController {
  return link.source === 'youtube'
    ? createYouTubeController(container, link, callbacks)
    : createSoundCloudController(container, link, callbacks)
}
