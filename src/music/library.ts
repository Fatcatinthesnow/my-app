import { EMPTY_PLAYLIST, type Playlist } from './playlist'

export interface NamedPlaylist extends Playlist {
  id: string
  name: string
}

/** What happens when a song ends: start the list over, repeat the song, or stop at the end. */
export type RepeatMode = 'all' | 'one' | 'off'

export interface PlaylistLibrary {
  /** Always at least one, at most MAX_PLAYLISTS. */
  playlists: NamedPlaylist[]
  activeId: string
  repeat: RepeatMode
}

export const MAX_PLAYLISTS = 3
export const MAX_PLAYLIST_NAME_LENGTH = 30
export const DEFAULT_PLAYLIST_NAME = 'My playlist'

export function newPlaylist(name: string, playlist: Playlist = EMPTY_PLAYLIST): NamedPlaylist {
  return { id: crypto.randomUUID(), name, ...playlist }
}

export function newLibrary(playlist: Playlist = EMPTY_PLAYLIST): PlaylistLibrary {
  const first = newPlaylist(DEFAULT_PLAYLIST_NAME, playlist)
  return { playlists: [first], activeId: first.id, repeat: 'all' }
}

export function activePlaylist(library: PlaylistLibrary): NamedPlaylist {
  return library.playlists.find((playlist) => playlist.id === library.activeId) ?? library.playlists[0]
}

/** Applies a change to the active playlist's songs. */
export function updateActive(library: PlaylistLibrary, update: (playlist: Playlist) => Playlist): PlaylistLibrary {
  const active = activePlaylist(library)
  return {
    ...library,
    playlists: library.playlists.map((playlist) =>
      playlist.id === active.id ? { ...playlist, ...update(playlist) } : playlist,
    ),
  }
}

export function canCreatePlaylist(library: PlaylistLibrary): boolean {
  return library.playlists.length < MAX_PLAYLISTS
}

/** Adds an empty playlist named "Playlist 2" (or the next free number) and switches to it. */
export function createPlaylist(library: PlaylistLibrary): PlaylistLibrary {
  if (!canCreatePlaylist(library)) return library
  const names = new Set(library.playlists.map((playlist) => playlist.name))
  let number = library.playlists.length + 1
  while (names.has(`Playlist ${number}`)) number++
  const created = newPlaylist(`Playlist ${number}`)
  return { ...library, playlists: [...library.playlists, created], activeId: created.id }
}

/** Returns an error message, or null if the name can be used. */
export function validatePlaylistName(name: string): string | null {
  const trimmed = name.trim()
  if (!trimmed) return 'Give the playlist a name.'
  if (trimmed.length > MAX_PLAYLIST_NAME_LENGTH) return `Keep the name under ${MAX_PLAYLIST_NAME_LENGTH} characters.`
  return null
}

export function renamePlaylist(library: PlaylistLibrary, id: string, name: string): PlaylistLibrary {
  if (validatePlaylistName(name)) return library
  return {
    ...library,
    playlists: library.playlists.map((playlist) => (playlist.id === id ? { ...playlist, name: name.trim() } : playlist)),
  }
}

/** Deletes a playlist, keeping at least one; if it was active, its neighbor becomes active. */
export function deletePlaylist(library: PlaylistLibrary, id: string): PlaylistLibrary {
  if (library.playlists.length <= 1) return library
  const index = library.playlists.findIndex((playlist) => playlist.id === id)
  const playlists = library.playlists.filter((playlist) => playlist.id !== id)
  const activeId = library.activeId === id ? playlists[Math.min(index, playlists.length - 1)].id : library.activeId
  return { ...library, playlists, activeId }
}

const NEXT_REPEAT: Record<RepeatMode, RepeatMode> = { all: 'one', one: 'off', off: 'all' }

export function nextRepeatMode(mode: RepeatMode): RepeatMode {
  return NEXT_REPEAT[mode]
}
