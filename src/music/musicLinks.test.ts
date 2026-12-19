import { describe, expect, it, vi } from 'vitest'
import { fetchMusicInfo, parseMusicLink, type MusicLink } from './musicLinks'

function linkFrom(input: string): MusicLink {
  const result = parseMusicLink(input)
  if (!result.ok) throw new Error(result.error)
  return result.link
}

function errorFrom(input: string): string {
  const result = parseMusicLink(input)
  if (result.ok) throw new Error(`Expected ${input} to be rejected`)
  return result.error
}

describe('parseMusicLink', () => {
  it('reads every common form of YouTube video link', () => {
    const expected = { source: 'youtube', kind: 'video', videoId: 'M7lc1UVf-VE', url: 'https://www.youtube.com/watch?v=M7lc1UVf-VE' }
    for (const input of [
      'https://www.youtube.com/watch?v=M7lc1UVf-VE',
      'youtube.com/watch?v=M7lc1UVf-VE&t=42s',
      'https://youtu.be/M7lc1UVf-VE?si=abc',
      'https://m.youtube.com/watch?v=M7lc1UVf-VE',
      'https://music.youtube.com/watch?v=M7lc1UVf-VE',
      'https://www.youtube.com/shorts/M7lc1UVf-VE',
      'https://www.youtube.com/live/M7lc1UVf-VE',
      '  http://www.youtube.com/embed/M7lc1UVf-VE  ',
    ]) {
      expect(linkFrom(input)).toEqual(expected)
    }
  })

  it('reads YouTube playlists, but not auto-generated mixes', () => {
    expect(linkFrom('https://www.youtube.com/playlist?list=PLabc123')).toEqual({
      source: 'youtube',
      kind: 'playlist',
      listId: 'PLabc123',
      url: 'https://www.youtube.com/playlist?list=PLabc123',
    })
    expect(linkFrom('https://www.youtube.com/watch?v=M7lc1UVf-VE&list=PLabc123').kind).toBe('playlist')
    expect(linkFrom('https://www.youtube.com/watch?v=M7lc1UVf-VE&list=RDM7lc1UVf-VE').kind).toBe('video')
  })

  it('reads SoundCloud tracks and playlists, dropping tracking parameters', () => {
    expect(linkFrom('https://soundcloud.com/forss/flickermood?utm_source=clipboard')).toEqual({
      source: 'soundcloud',
      kind: 'track',
      url: 'https://soundcloud.com/forss/flickermood',
    })
    expect(linkFrom('m.soundcloud.com/lofi/sets/study').kind).toBe('set')
  })

  it('explains links it cannot use', () => {
    expect(errorFrom('')).toMatch(/Paste a YouTube or SoundCloud link/)
    expect(errorFrom('https://music.apple.com/us/album/x/123')).toMatch(/Apple Music/)
    expect(errorFrom('https://open.spotify.com/track/abc')).toMatch(/Spotify/)
    expect(errorFrom('https://example.com/song.mp3')).toMatch(/Only YouTube and SoundCloud/)
    expect(errorFrom('https://www.youtube.com/@lofigirl')).toMatch(/doesn’t point to a video/)
    expect(errorFrom('https://soundcloud.com/forss')).toMatch(/not a profile/)
    expect(errorFrom('https://on.soundcloud.com/abc')).toMatch(/full soundcloud.com address/)
    expect(errorFrom('not a link at all')).toMatch(/doesn’t look like a link/)
  })
})

describe('fetchMusicInfo', () => {
  const video = linkFrom('https://youtu.be/M7lc1UVf-VE')

  function respondWith(status: number, body: unknown = {}) {
    return vi.fn(async () => ({ ok: status < 400, status, json: async () => body }) as Response)
  }

  it('returns the title and cover from the oEmbed lookup', async () => {
    const fetchFn = respondWith(200, { title: 'Embedded Player Demo', thumbnail_url: 'https://img.example/cover.jpg' })
    expect(await fetchMusicInfo(video, fetchFn)).toEqual({
      ok: true,
      title: 'Embedded Player Demo',
      thumbnailUrl: 'https://img.example/cover.jpg',
    })
    expect(fetchFn).toHaveBeenCalledWith(expect.stringMatching(/^https:\/\/www\.youtube\.com\/oembed\?/))
  })

  it('ignores a cover that is not served over https', async () => {
    const soundcloud = linkFrom('https://soundcloud.com/forss/flickermood')
    const result = await fetchMusicInfo(soundcloud, respondWith(200, { title: 'Flickermood', thumbnail_url: 'http://x/a.jpg' }))
    expect(result).toEqual({ ok: true, title: 'Flickermood', thumbnailUrl: undefined })
  })

  it('rejects private, blocked, or missing links', async () => {
    expect(await fetchMusicInfo(video, respondWith(401))).toEqual({ ok: false, error: expect.stringMatching(/private/) })
    expect(await fetchMusicInfo(video, respondWith(404))).toEqual({ ok: false, error: expect.stringMatching(/Couldn’t find/) })
  })

  it('still adds the link with a generic title when offline', async () => {
    const offline = vi.fn(async () => {
      throw new TypeError('Failed to fetch')
    })
    expect(await fetchMusicInfo(video, offline)).toEqual({
      ok: true,
      title: 'YouTube video',
      thumbnailUrl: 'https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg',
    })
  })
})
