import { describe, expect, it } from 'vitest'
import { addItem, currentItem, step, coverUrl, EMPTY_PLAYLIST, moveItem, removeItem, type PlaylistItem } from './playlist'

function item(id: string): PlaylistItem {
  return { id, title: id, link: { source: 'soundcloud', kind: 'track', url: `https://soundcloud.com/a/${id}` } }
}

const abc = [item('a'), item('b'), item('c')].reduce(addItem, EMPTY_PLAYLIST)

describe('playlist', () => {
  it('makes the first added item current', () => {
    expect(abc.currentId).toBe('a')
    expect(currentItem(EMPTY_PLAYLIST)).toBeNull()
  })

  it('steps forward and back, wrapping around at either end', () => {
    expect(step(abc).currentId).toBe('b')
    expect(step({ ...abc, currentId: 'c' }).currentId).toBe('a')
    expect(step(abc, -1).currentId).toBe('c')
  })

  it('uses the saved cover, YouTube’s cover, or none', () => {
    expect(coverUrl({ ...item('a'), thumbnailUrl: 'https://img/a.jpg' })).toBe('https://img/a.jpg')
    expect(coverUrl(item('a'))).toBeNull()
    const video = { id: 'v', title: 'v', link: { source: 'youtube' as const, kind: 'video' as const, videoId: 'M7lc1UVf-VE', url: '' } }
    expect(coverUrl(video)).toBe('https://i.ytimg.com/vi/M7lc1UVf-VE/hqdefault.jpg')
  })

  it('moves to the next item when the current one is removed', () => {
    expect(removeItem({ ...abc, currentId: 'b' }, 'b').currentId).toBe('c')
    expect(removeItem({ ...abc, currentId: 'c' }, 'c').currentId).toBe('a')
    expect(removeItem(addItem(EMPTY_PLAYLIST, item('a')), 'a')).toEqual(EMPTY_PLAYLIST)
  })

  it('reorders items without changing what is current', () => {
    const moved = moveItem(abc, 'c', -1)
    expect(moved.items.map((entry) => entry.id)).toEqual(['a', 'c', 'b'])
    expect(moved.currentId).toBe('a')
    expect(moveItem(abc, 'a', -1)).toBe(abc)
  })
})
