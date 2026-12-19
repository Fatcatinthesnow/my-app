import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import type { EmbedCallbacks } from './music/embedPlayers'
import type { MusicLink } from './music/musicLinks'
import { saveCourses } from './storage'

/** Stands in for a real YouTube/SoundCloud player and records what the app asks of it. */
interface FakePlayer {
  link: MusicLink
  callbacks: EmbedCallbacks
  playing: boolean
  position: number
  destroyed: boolean
  /** How many times the app loaded a song into this same player after creating it. */
  loads: number
}

const SONG_SECONDS = 200

const players: FakePlayer[] = []

vi.mock('./music/embedPlayers', () => ({
  createEmbedController: (_container: HTMLElement, link: MusicLink, callbacks: EmbedCallbacks) => {
    const player: FakePlayer = { link, callbacks, playing: false, position: 0, destroyed: false, loads: 0 }
    players.push(player)
    return {
      setPlaying: (playing: boolean) => {
        player.playing = playing
      },
      load: (nextLink: MusicLink) => {
        player.link = nextLink
        player.position = 0
        player.loads += 1
      },
      getProgress: async () => ({ position: player.position, duration: SONG_SECONDS }),
      seekTo: (seconds: number) => {
        player.position = seconds
      },
      destroy: () => {
        player.destroyed = true
      },
    }
  },
}))

const CS124 = { id: 'cs', code: 'CS 124', name: '', color: '#5e6ad2' }

function livePlayers() {
  return players.filter((player) => !player.destroyed)
}

function livePlayer() {
  const live = livePlayers()
  expect(live).toHaveLength(1)
  return live[0]
}

async function addLink(url: string, title: string) {
  const info = { title, thumbnail_url: `https://img.example/${encodeURIComponent(title)}.jpg` }
  vi.mocked(fetch).mockResolvedValueOnce({ ok: true, status: 200, json: async () => info } as Response)
  fireEvent.change(screen.getByLabelText('Add a link'), { target: { value: url } })
  fireEvent.click(screen.getByRole('button', { name: 'Add' }))
  await screen.findByText(`Added “${title}”.`)
}

function pressTimerButton(name: 'Start' | 'Stop') {
  fireEvent.click(screen.getByRole('button', { name }))
}

describe('playlist', () => {
  beforeEach(() => {
    players.length = 0
    vi.stubGlobal('fetch', vi.fn())
    saveCourses([CS124])
  })

  afterEach(() => {
    vi.unstubAllGlobals()
  })

  it('plays the first link when the timer starts and pauses it on stop', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    expect(screen.getByRole('list', { name: 'Playlist links' })).toHaveTextContent('Lofi Beats')
    expect(livePlayer()).toMatchObject({ playing: false, link: { source: 'youtube' } })

    pressTimerButton('Start')
    expect(livePlayer().playing).toBe(true)
    expect(screen.getByText('YouTube · Playing')).toBeInTheDocument()

    pressTimerButton('Stop')
    pressTimerButton('Start')
    // Same player the whole time, so it resumes where it paused.
    expect(players).toHaveLength(1)
    expect(livePlayer().playing).toBe(true)
  })

  it('shows a cover and a play/pause button instead of the video', async () => {
    const { container } = render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    const nowPlaying = container.querySelector('.now-playing')!
    expect(nowPlaying.querySelector('img')).toHaveAttribute('src', 'https://img.example/Lofi%20Beats.jpg')
    expect(screen.getByRole('button', { name: 'Play music' })).toBeInTheDocument()
    expect(container.querySelector('.music-embed')).toHaveAttribute('aria-hidden', 'true')
  })

  it('pauses the music without stopping the timer, and plays it without starting one', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')

    fireEvent.click(screen.getByRole('button', { name: 'Play music' }))
    expect(livePlayer().playing).toBe(true)
    expect(screen.getByRole('button', { name: 'Start' })).toBeInTheDocument()

    pressTimerButton('Start')
    fireEvent.click(screen.getByRole('button', { name: 'Pause music' }))
    expect(livePlayer().playing).toBe(false)
    expect(screen.getByText('YouTube · Paused')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()

    pressTimerButton('Stop')
    pressTimerButton('Start')
    expect(livePlayer().playing).toBe(true)
  })

  it('shows progress and seeks when the bar is dragged', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    pressTimerButton('Start')
    livePlayer().position = 65
    expect(await screen.findByText('1:05', {}, { timeout: 2000 })).toBeInTheDocument()
    expect(screen.getByText('3:20')).toBeInTheDocument()

    fireEvent.change(screen.getByRole('slider', { name: 'Position in song' }), { target: { value: '150' } })
    expect(livePlayer().position).toBe(150)
    expect(screen.getByText('2:30')).toBeInTheDocument()
  })

  it('plays a link when you click it in the list, and steps with previous and next', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')

    fireEvent.click(screen.getByRole('button', { name: 'Play Flickermood' }))
    expect(livePlayer()).toMatchObject({ playing: true, link: { source: 'soundcloud' } })

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(livePlayer()).toMatchObject({ playing: true, link: { source: 'youtube' } })
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(livePlayer().link.source).toBe('soundcloud')
  })

  it('rewinds to the start when more than a few seconds into a song', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    pressTimerButton('Start')
    const firstPlayer = livePlayer()
    firstPlayer.position = 42
    await screen.findByText('0:42', {}, { timeout: 2000 })

    fireEvent.click(screen.getByRole('button', { name: 'Previous' }))
    expect(livePlayer()).toBe(firstPlayer)
    expect(firstPlayer.position).toBe(0)
  })

  it('folds away while the music keeps playing, and remembers it', async () => {
    const { unmount } = render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    pressTimerButton('Start')

    const toggle = screen.getByRole('button', { name: 'Playlist' })
    expect(toggle).toHaveAttribute('aria-expanded', 'true')
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-expanded', 'false')
    expect(screen.queryByRole('list', { name: 'Playlist links' })).not.toBeInTheDocument()
    expect(screen.getByLabelText('Add a link')).not.toBeVisible()
    expect(livePlayer().playing).toBe(true)

    // The folded bar still shows the song and can pause it and skip.
    expect(screen.getByText('Lofi Beats', { selector: '.collapsed-title' })).toBeVisible()
    fireEvent.click(screen.getByRole('button', { name: 'Pause music' }))
    expect(livePlayer().playing).toBe(false)
    expect(screen.getByRole('button', { name: 'Previous' })).toBeVisible()
    expect(screen.getByRole('button', { name: 'Next' })).toBeVisible()

    unmount()
    render(<App />)
    expect(screen.getByRole('button', { name: 'Playlist' })).toHaveAttribute('aria-expanded', 'false')
    fireEvent.click(screen.getByRole('button', { name: 'Playlist' }))
    expect(screen.getByRole('list', { name: 'Playlist links' })).toBeInTheDocument()
  })

  it('cycles the loop button through repeat playlist, repeat one, and off', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    fireEvent.click(screen.getByRole('button', { name: 'Repeat playlist' }))
    fireEvent.click(screen.getByRole('button', { name: 'Repeat one song' }))
    expect(screen.getByRole('button', { name: 'Repeat off' })).toBeInTheDocument()
  })

  it('replays the same song when repeating one', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    fireEvent.click(screen.getByRole('button', { name: 'Repeat playlist' }))
    pressTimerButton('Start')

    const first = livePlayer()
    first.position = SONG_SECONDS
    act(() => first.callbacks.onEnded())
    // The same player replays it: a brand-new one wouldn't start while the tab is in the background.
    expect(livePlayer()).toBe(first)
    expect(first).toMatchObject({ playing: true, position: 0, loads: 1, link: { source: 'youtube' } })
  })

  it('keeps one player when moving between songs from the same service', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://youtu.be/dQw4w9WgXcQ', 'Study Jazz')
    pressTimerButton('Start')

    const first = livePlayer()
    act(() => first.callbacks.onEnded())
    expect(livePlayer()).toBe(first)
    expect(first).toMatchObject({ playing: true, loads: 1, link: { source: 'youtube', videoId: 'dQw4w9WgXcQ' } })
    act(() => first.callbacks.onEnded())
    expect(livePlayer()).toBe(first)
    expect(first).toMatchObject({ loads: 2, link: { videoId: 'M7lc1UVf-VE' } })
  })

  it('stops after the last song when repeat is off, but keeps the timer going', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    fireEvent.click(screen.getByRole('button', { name: 'Repeat playlist' }))
    fireEvent.click(screen.getByRole('button', { name: 'Repeat one song' }))
    pressTimerButton('Start')

    act(() => livePlayer().callbacks.onEnded())
    expect(livePlayer()).toMatchObject({ playing: true, link: { source: 'soundcloud' } })
    act(() => livePlayer().callbacks.onEnded())
    expect(livePlayer()).toMatchObject({ playing: false, link: { source: 'youtube' } })
    expect(screen.getByText('Finished “My playlist”.')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Stop' })).toBeInTheDocument()
  })

  it('creates, names, and switches between up to three playlists', async () => {
    const { unmount } = render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')

    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }))
    fireEvent.change(screen.getByLabelText('Playlist name'), { target: { value: 'Ado' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('button', { name: 'Ado', pressed: true })).toBeInTheDocument()
    expect(screen.getByText(/“Ado” is empty/)).toBeInTheDocument()
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')

    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.queryByRole('button', { name: 'New playlist' })).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'My playlist' }))
    expect(screen.getByRole('list', { name: 'Playlist links' })).toHaveTextContent('Lofi Beats')
    expect(screen.getByRole('list', { name: 'Playlist links' })).not.toHaveTextContent('Flickermood')

    unmount()
    render(<App />)
    expect(screen.getAllByRole('button', { pressed: false }).map((button) => button.textContent)).toEqual(
      expect.arrayContaining(['Ado', 'Playlist 3']),
    )
    fireEvent.click(screen.getByRole('button', { name: 'Ado' }))
    expect(screen.getByRole('list', { name: 'Playlist links' })).toHaveTextContent('Flickermood')
  })

  it('rejects an empty playlist name', () => {
    render(<App />)
    fireEvent.click(screen.getByRole('button', { name: 'Rename' }))
    fireEvent.change(screen.getByLabelText('Playlist name'), { target: { value: '   ' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Give the playlist a name.')
  })

  it('deletes a playlist after confirming, and switches what is playing', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    fireEvent.click(screen.getByRole('button', { name: 'New playlist' }))
    fireEvent.click(screen.getByRole('button', { name: 'Save' }))
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    expect(livePlayer().link.source).toBe('soundcloud')

    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByText('Delete “Playlist 2” and its 1 song?')).toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }))
    expect(screen.getByText('Deleted “Playlist 2”.')).toBeInTheDocument()
    expect(livePlayer().link.source).toBe('youtube')
    expect(screen.queryByRole('button', { name: 'Delete' })).not.toBeInTheDocument()
  })

  it('moves on to the next link when one finishes', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    pressTimerButton('Start')

    act(() => livePlayer().callbacks.onEnded())
    expect(livePlayer()).toMatchObject({ playing: true, link: { source: 'soundcloud' } })
  })

  it('skips a link that cannot play and marks it in the list', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Blocked Video')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    pressTimerButton('Start')

    act(() => livePlayer().callbacks.onError('Its owner doesn’t allow it to play on other sites.'))
    expect(screen.getByText(/Skipped “Blocked Video”/)).toBeInTheDocument()
    expect(screen.getByText(/Can’t play here/)).toBeInTheDocument()
    expect(livePlayer().link.source).toBe('soundcloud')
  })

  it('stops skipping once no link can play', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Blocked Video')
    act(() => livePlayer().callbacks.onError('It was removed or made private.'))
    expect(screen.getByText(/None of your links could play/)).toBeInTheDocument()
  })

  it('keeps playing when you switch screens', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    pressTimerButton('Start')

    act(() => {
      window.history.replaceState(null, '', '#/study/overview')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    expect(screen.getByRole('button', { name: 'Week' })).toBeInTheDocument()
    expect(players).toHaveLength(1)
    expect(livePlayer().playing).toBe(true)
  })

  it('pauses and skips from the corner player on other screens', async () => {
    render(<App />)
    await addLink('https://youtu.be/M7lc1UVf-VE', 'Lofi Beats')
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    pressTimerButton('Start')

    act(() => {
      window.history.replaceState(null, '', '#/practice/brainteasers')
      window.dispatchEvent(new HashChangeEvent('hashchange'))
    })
    const miniPlayer = screen.getByRole('region', { name: 'Music' })
    expect(miniPlayer).toHaveTextContent('Lofi Beats')
    expect(screen.queryByLabelText('Add a link')).not.toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Pause music' }))
    expect(livePlayer().playing).toBe(false)
    fireEvent.click(screen.getByRole('button', { name: 'Next' }))
    expect(miniPlayer).toHaveTextContent('Flickermood')
    expect(screen.getByRole('button', { name: 'Play music' })).toBeInTheDocument()
  })

  it('explains why an Apple Music link is not accepted', () => {
    render(<App />)
    fireEvent.change(screen.getByLabelText('Add a link'), {
      target: { value: 'https://music.apple.com/us/album/study/123' },
    })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Apple Music can’t be started automatically yet')
    expect(fetch).not.toHaveBeenCalled()
  })

  it('keeps the playlist after a reload', async () => {
    const { unmount } = render(<App />)
    await addLink('https://soundcloud.com/forss/flickermood', 'Flickermood')
    unmount()
    render(<App />)
    expect(screen.getByRole('list', { name: 'Playlist links' })).toHaveTextContent('Flickermood')
  })
})
