import { isSameLink, youtubeThumbnail, type MusicLink } from './musicLinks'

export interface PlaylistItem {
  id: string
  title: string
  thumbnailUrl?: string
  link: MusicLink
}

export interface Playlist {
  items: PlaylistItem[]
  /** The item that plays (or resumes) when the timer starts. */
  currentId: string | null
}

export const EMPTY_PLAYLIST: Playlist = { items: [], currentId: null }

export function currentItem(playlist: Playlist): PlaylistItem | null {
  return playlist.items.find((item) => item.id === playlist.currentId) ?? playlist.items[0] ?? null
}

/** The cover to show, or null for the placeholder. */
export function coverUrl(item: PlaylistItem): string | null {
  if (item.thumbnailUrl) return item.thumbnailUrl
  return item.link.source === 'youtube' && item.link.kind === 'video' ? youtubeThumbnail(item.link.videoId) : null
}

export function containsLink(playlist: Playlist, link: MusicLink): boolean {
  return playlist.items.some((item) => isSameLink(item.link, link))
}

export function addItem(playlist: Playlist, item: PlaylistItem): Playlist {
  return { items: [...playlist.items, item], currentId: playlist.currentId ?? item.id }
}

/** Removes an item; if it was playing, the one after it becomes current. */
export function removeItem(playlist: Playlist, id: string): Playlist {
  const items = playlist.items.filter((item) => item.id !== id)
  if (playlist.currentId !== id) return { ...playlist, items }
  const removedIndex = playlist.items.findIndex((item) => item.id === id)
  const next = items[removedIndex] ?? items[0] ?? null
  return { items, currentId: next?.id ?? null }
}

export function moveItem(playlist: Playlist, id: string, direction: -1 | 1): Playlist {
  const index = playlist.items.findIndex((item) => item.id === id)
  const target = index + direction
  if (index < 0 || target < 0 || target >= playlist.items.length) return playlist
  const items = [...playlist.items]
  ;[items[index], items[target]] = [items[target], items[index]]
  return { ...playlist, items }
}

/** Moves forward (1) or back (-1) one item, wrapping around at either end. */
export function step(playlist: Playlist, direction: 1 | -1 = 1): Playlist {
  const current = currentItem(playlist)
  if (!current) return playlist
  const count = playlist.items.length
  const index = playlist.items.indexOf(current)
  return { ...playlist, currentId: playlist.items[(index + direction + count) % count].id }
}
