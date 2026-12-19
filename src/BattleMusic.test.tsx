import { render, screen } from '@testing-library/react'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import { BattleMusic } from './components/cynthia/BattleMusic'
import type { MusicLink } from './music/musicLinks'

/** Stands in for the hidden YouTube player and records what the battle asks of it. */
interface FakePlayer {
  link: MusicLink
  playing: boolean
  destroyed: boolean
}

const players: FakePlayer[] = []

vi.mock('./music/embedPlayers', () => ({
  createEmbedController: (_container: HTMLElement, link: MusicLink) => {
    const player: FakePlayer = { link, playing: false, destroyed: false }
    players.push(player)
    return {
      setPlaying: (playing: boolean) => {
        player.playing = playing
      },
      load: (nextLink: MusicLink) => {
        player.link = nextLink
      },
      getProgress: async () => null,
      seekTo: () => {},
      destroy: () => {
        player.destroyed = true
      },
    }
  },
}))

function livePlayers() {
  return players.filter((player) => !player.destroyed)
}

describe('battle music', () => {
  beforeEach(() => {
    players.length = 0
  })

  it('plays Cynthia’s theme, then the victory theme in the same player after a win', () => {
    const { rerender } = render(<BattleMusic track="battle" onStart={() => {}} />)
    expect(livePlayers()).toMatchObject([{ playing: true, link: { videoId: 'rXefFHRgyE0' } }])

    rerender(<BattleMusic track="victory" onStart={() => {}} />)
    expect(livePlayers()).toMatchObject([{ playing: true, link: { videoId: 'pF8SRlktnuc' } }])
    expect(players).toHaveLength(1)
  })

  it('goes quiet after a loss', () => {
    const { rerender } = render(<BattleMusic track="battle" onStart={() => {}} />)
    rerender(<BattleMusic track={null} onStart={() => {}} />)
    expect(livePlayers()).toHaveLength(0)
    expect(screen.queryByRole('button', { name: /Music/ })).not.toBeInTheDocument()
  })
})
