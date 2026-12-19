import { describe, expect, it } from 'vitest'
import { loadAppData, loadPlaylistLibrary, saveCourses, savePlaylistLibrary, saveSessions } from './storage'

describe('loadAppData', () => {
  it('loads saved classes and sessions', () => {
    const course = { id: 'cs', code: 'CS 124', name: 'Intro', color: '#5e6ad2' }
    const session = { id: 's1', classId: 'cs', startedAt: 0, endedAt: 1000 }
    saveCourses([course])
    saveSessions([session])
    expect(loadAppData()).toEqual({ courses: [course], sessions: [session], runningTimer: null })
  })

  it('turns sessions saved before classes existed into classes', () => {
    localStorage.setItem(
      'studyTracker.sessions',
      JSON.stringify([
        { id: 'a', className: 'CS 124', startedAt: 0, endedAt: 1000 },
        { id: 'b', className: 'cs 124', startedAt: 2000, endedAt: 3000 },
        { id: 'c', className: 'MATH 241', startedAt: 4000, endedAt: 5000 },
      ]),
    )
    localStorage.setItem('studyTracker.runningTimer', JSON.stringify({ className: 'CS 124', startedAt: 6000 }))

    const { courses, sessions, runningTimer } = loadAppData()
    expect(courses.map((course) => course.code)).toEqual(['CS 124', 'MATH 241'])
    const csId = courses[0].id
    expect(sessions.map((session) => session.classId)).toEqual([csId, csId, courses[1].id])
    expect(runningTimer).toEqual({ classId: csId, startedAt: 6000 })
  })

  it('ignores corrupted saved data instead of crashing', () => {
    localStorage.setItem('studyTracker.classes', '{not json')
    localStorage.setItem('studyTracker.sessions', JSON.stringify([{ className: 42 }, null]))
    expect(loadAppData()).toEqual({ courses: [], sessions: [], runningTimer: null })
  })
})

describe('playlist storage', () => {
  const flickermood = {
    id: 'p1',
    title: 'Flickermood',
    link: { source: 'soundcloud' as const, kind: 'track' as const, url: 'https://soundcloud.com/forss/flickermood' },
  }

  it('saves and loads every playlist, the active one, and the repeat mode', () => {
    const library = {
      playlists: [
        { id: 'a', name: 'Lofi', items: [flickermood], currentId: 'p1' },
        { id: 'b', name: 'Focus', items: [], currentId: null },
      ],
      activeId: 'b',
      repeat: 'one' as const,
    }
    savePlaylistLibrary(library)
    expect(loadPlaylistLibrary()).toEqual(library)
  })

  it('turns the single playlist saved by older versions into "My playlist"', () => {
    localStorage.setItem(
      'studyTracker.playlist',
      JSON.stringify({ items: [{ id: 'p1', title: 'Flickermood', url: 'https://soundcloud.com/forss/flickermood' }], currentId: 'p1' }),
    )
    const library = loadPlaylistLibrary()
    expect(library.playlists).toHaveLength(1)
    expect(library.playlists[0]).toMatchObject({ name: 'My playlist', items: [flickermood], currentId: 'p1' })
    expect(library.repeat).toBe('all')

    savePlaylistLibrary(library)
    expect(localStorage.getItem('studyTracker.playlist')).toBeNull()
  })

  it('drops saved links that are no longer valid', () => {
    localStorage.setItem(
      'studyTracker.playlists',
      JSON.stringify({
        playlists: [
          {
            id: 'a',
            name: 'Lofi',
            items: [
              { id: 'bad', title: 'x', url: 'https://example.com' },
              { id: 'good', title: 'y', url: 'https://youtu.be/M7lc1UVf-VE' },
            ],
            currentId: 'bad',
          },
        ],
        activeId: 'a',
        repeat: 'all',
      }),
    )
    const [playlist] = loadPlaylistLibrary().playlists
    expect(playlist.items.map((item) => item.id)).toEqual(['good'])
    expect(playlist.currentId).toBe('good')
  })

  it('starts fresh when the saved playlists are corrupted', () => {
    localStorage.setItem('studyTracker.playlists', '{oops')
    const library = loadPlaylistLibrary()
    expect(library.playlists).toHaveLength(1)
    expect(library.playlists[0].name).toBe('My playlist')
  })
})
