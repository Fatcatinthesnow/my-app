export type MusicLink =
  | { source: 'youtube'; kind: 'video'; videoId: string; url: string }
  | { source: 'youtube'; kind: 'playlist'; listId: string; url: string }
  | { source: 'soundcloud'; kind: 'track' | 'set'; url: string }

export type ParseResult = { ok: true; link: MusicLink } | { ok: false; error: string }

const YOUTUBE_HOSTS = ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'music.youtube.com']
const SOUNDCLOUD_HOSTS = ['soundcloud.com', 'www.soundcloud.com', 'm.soundcloud.com']
const VIDEO_ID = /^[A-Za-z0-9_-]{11}$/
const LIST_ID = /^[A-Za-z0-9_-]{2,64}$/

function youtubeVideo(videoId: string): MusicLink {
  return { source: 'youtube', kind: 'video', videoId, url: `https://www.youtube.com/watch?v=${videoId}` }
}

function youtubePlaylist(listId: string): MusicLink {
  return { source: 'youtube', kind: 'playlist', listId, url: `https://www.youtube.com/playlist?list=${listId}` }
}

function parseYouTube(url: URL): ParseResult {
  const listId = url.searchParams.get('list')
  // "RD…" lists are YouTube's auto-generated mixes, which can't be embedded.
  if (listId && LIST_ID.test(listId) && !listId.startsWith('RD')) {
    return { ok: true, link: youtubePlaylist(listId) }
  }
  const [first, second] = url.pathname.split('/').filter(Boolean)
  const videoId =
    url.hostname === 'youtu.be'
      ? first
      : first === 'watch'
        ? url.searchParams.get('v')
        : ['shorts', 'embed', 'live'].includes(first)
          ? second
          : null
  if (videoId && VIDEO_ID.test(videoId)) return { ok: true, link: youtubeVideo(videoId) }
  return { ok: false, error: 'That YouTube link doesn’t point to a video or playlist.' }
}

function parseSoundCloud(url: URL): ParseResult {
  const parts = url.pathname.split('/').filter(Boolean)
  if (parts.length < 2) {
    return { ok: false, error: 'Paste a link to a SoundCloud track or playlist, not a profile.' }
  }
  const kind = parts[1] === 'sets' ? 'set' : 'track'
  if (kind === 'set' && parts.length < 3) {
    return { ok: false, error: 'Paste a link to one SoundCloud playlist, not the list of them.' }
  }
  return { ok: true, link: { source: 'soundcloud', kind, url: `https://soundcloud.com/${parts.join('/')}` } }
}

/** Reads a pasted YouTube or SoundCloud link, or explains why it can't be used. */
export function parseMusicLink(input: string): ParseResult {
  const text = input.trim()
  if (!text) return { ok: false, error: 'Paste a YouTube or SoundCloud link.' }

  let url: URL
  try {
    url = new URL(/^https?:\/\//i.test(text) ? text : `https://${text}`)
  } catch {
    return { ok: false, error: 'That doesn’t look like a link. Paste a YouTube or SoundCloud link.' }
  }
  if (url.protocol !== 'https:' && url.protocol !== 'http:') {
    return { ok: false, error: 'Paste a YouTube or SoundCloud link.' }
  }

  const host = url.hostname.toLowerCase()
  if (host === 'youtu.be' || YOUTUBE_HOSTS.includes(host)) return parseYouTube(url)
  if (SOUNDCLOUD_HOSTS.includes(host)) return parseSoundCloud(url)
  if (host === 'on.soundcloud.com') {
    return { ok: false, error: 'Open that short link first, then copy the full soundcloud.com address.' }
  }
  if (host.endsWith('music.apple.com')) {
    return { ok: false, error: 'Apple Music can’t be started automatically yet. Use YouTube or SoundCloud.' }
  }
  if (host.endsWith('spotify.com')) {
    return { ok: false, error: 'Spotify isn’t supported yet. Use YouTube or SoundCloud.' }
  }
  return { ok: false, error: 'Only YouTube and SoundCloud links are supported.' }
}

/** Two links are the same if they play the same thing, however they were pasted. */
export function isSameLink(a: MusicLink, b: MusicLink): boolean {
  return a.url === b.url
}

export function fallbackTitle(link: MusicLink): string {
  if (link.source === 'youtube') return link.kind === 'video' ? 'YouTube video' : 'YouTube playlist'
  return link.kind === 'track' ? 'SoundCloud track' : 'SoundCloud playlist'
}

export interface MusicInfo {
  title: string
  /** Cover art; only https images are kept. */
  thumbnailUrl?: string
}

export type InfoResult = ({ ok: true } & MusicInfo) | { ok: false; error: string }

/** YouTube serves a cover for every video at a predictable address. */
export function youtubeThumbnail(videoId: string): string {
  return `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`
}

function httpsUrlOrUndefined(value: unknown): string | undefined {
  return typeof value === 'string' && value.startsWith('https://') ? value : undefined
}

/**
 * Looks up the title and cover with the service's public oEmbed endpoint. This also catches
 * links that are private, deleted, or blocked from playing on other sites before they're saved.
 */
export async function fetchMusicInfo(link: MusicLink, fetchFn: typeof fetch = fetch): Promise<InfoResult> {
  const fallback: InfoResult = {
    ok: true,
    title: fallbackTitle(link),
    thumbnailUrl: link.source === 'youtube' && link.kind === 'video' ? youtubeThumbnail(link.videoId) : undefined,
  }
  const endpoint =
    link.source === 'youtube' ? 'https://www.youtube.com/oembed' : 'https://soundcloud.com/oembed'
  let response: Response
  try {
    response = await fetchFn(`${endpoint}?format=json&url=${encodeURIComponent(link.url)}`)
  } catch {
    // Offline or the lookup is blocked: still save the link, just without its real title.
    return fallback
  }
  if (response.status === 401 || response.status === 403) {
    return { ok: false, error: 'That one is private or its owner doesn’t allow it to play on other sites.' }
  }
  if (!response.ok) {
    return { ok: false, error: 'Couldn’t find that link. Check that it’s public and copied in full.' }
  }
  try {
    const data = (await response.json()) as { title?: unknown; thumbnail_url?: unknown }
    return {
      ok: true,
      title: typeof data.title === 'string' && data.title ? data.title : fallback.title,
      thumbnailUrl: httpsUrlOrUndefined(data.thumbnail_url) ?? fallback.thumbnailUrl,
    }
  } catch {
    return fallback
  }
}
