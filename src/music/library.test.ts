import { describe, expect, it } from 'vitest'
import {
  activePlaylist,
  createPlaylist,
  deletePlaylist,
  MAX_PLAYLISTS,
  newLibrary,
  nextRepeatMode,
  renamePlaylist,
  updateActive,
  validatePlaylistName,
} from './library'

describe('playlist library', () => {
  it('starts with one playlist called "My playlist", repeating the playlist', () => {
    const library = newLibrary()
    expect(library.playlists.map((playlist) => playlist.name)).toEqual(['My playlist'])
    expect(library.repeat).toBe('all')
  })

  it('creates numbered playlists up to the limit, switching to each new one', () => {
    let library = newLibrary()
    library = createPlaylist(library)
    expect(activePlaylist(library).name).toBe('Playlist 2')
    library = createPlaylist(library)
    expect(library.playlists).toHaveLength(MAX_PLAYLISTS)
    expect(createPlaylist(library)).toBe(library)
  })

  it('renames a playlist, rejecting empty or overly long names', () => {
    const library = newLibrary()
    const id = library.playlists[0].id
    expect(activePlaylist(renamePlaylist(library, id, '  Lofi  ')).name).toBe('Lofi')
    expect(renamePlaylist(library, id, '   ')).toBe(library)
    expect(validatePlaylistName('')).toMatch(/Give the playlist a name/)
    expect(validatePlaylistName('x'.repeat(31))).toMatch(/under 30/)
  })

  it('deletes a playlist but always keeps one, switching to a neighbor', () => {
    const one = newLibrary()
    expect(deletePlaylist(one, one.playlists[0].id)).toBe(one)

    const three = createPlaylist(createPlaylist(one))
    const [first, second, third] = three.playlists
    const withoutThird = deletePlaylist(three, third.id)
    expect(withoutThird.playlists.map((playlist) => playlist.id)).toEqual([first.id, second.id])
    expect(withoutThird.activeId).toBe(second.id)
  })

  it('changes only the active playlist', () => {
    const library = createPlaylist(newLibrary())
    const updated = updateActive(library, (playlist) => ({ ...playlist, currentId: 'x' }))
    expect(updated.playlists.map((playlist) => playlist.currentId)).toEqual([null, 'x'])
  })

  it('cycles repeat modes: playlist, one song, off', () => {
    expect(nextRepeatMode('all')).toBe('one')
    expect(nextRepeatMode('one')).toBe('off')
    expect(nextRepeatMode('off')).toBe('all')
  })
})
