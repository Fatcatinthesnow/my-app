import { useEffect, useState } from 'react'
import type { LessonRef } from './lessons/books'

export type Section = 'study' | 'practice' | 'career' | 'arcade'

export type Screen =
  | 'timer'
  | 'schedule'
  | 'overview'
  | 'classes'
  | 'brainteasers'
  | 'mental-math'
  | 'lessons'
  | 'leetcode'
  | 'roadmap'
  | 'interview'
  | 'internships'
  | 'dash'
  | 'cynthia'

/** The top tabs, each with its subtabs; the first subtab is where the top tab leads. */
export const SECTIONS: { section: Section; label: string; screens: { screen: Screen; label: string }[] }[] = [
  {
    section: 'study',
    label: 'Study',
    screens: [
      { screen: 'timer', label: 'Timer' },
      { screen: 'schedule', label: 'Schedule' },
      { screen: 'overview', label: 'Overview' },
      { screen: 'classes', label: 'Classes' },
    ],
  },
  {
    section: 'practice',
    label: 'Practice',
    screens: [
      { screen: 'brainteasers', label: 'Brainteasers' },
      { screen: 'mental-math', label: 'Mental math' },
      { screen: 'lessons', label: 'Lessons' },
      { screen: 'leetcode', label: 'LeetCode' },
    ],
  },
  {
    section: 'career',
    label: 'Career',
    screens: [
      { screen: 'roadmap', label: 'Roadmap' },
      { screen: 'interview', label: 'Interview' },
      { screen: 'internships', label: 'Internships' },
    ],
  },
  {
    section: 'arcade',
    label: 'Arcade',
    screens: [
      { screen: 'dash', label: 'Solar Dash' },
      { screen: 'cynthia', label: 'Cynthia' },
    ],
  },
]

export function sectionOf(screen: Screen): Section {
  return SECTIONS.find(({ screens }) => screens.some((option) => option.screen === screen))!.section
}

export const SCREEN_LINKS: Record<Screen, string> = {
  timer: '#/study/timer',
  schedule: '#/study/schedule',
  overview: '#/study/overview',
  classes: '#/study/classes',
  brainteasers: '#/practice/brainteasers',
  'mental-math': '#/practice/mental-math',
  lessons: '#/practice/lessons',
  leetcode: '#/practice/leetcode',
  roadmap: '#/career/roadmap',
  interview: '#/career/interview',
  internships: '#/career/internships',
  dash: '#/arcade/dash',
  cynthia: '#/arcade/cynthia',
}

export function puzzleLink(id: number): string {
  return `${SCREEN_LINKS.brainteasers}/${id}`
}

export interface Route {
  screen: Screen
  /** The puzzle open on the Brainteasers screen ("#/practice/brainteasers/14"), if any. */
  puzzleId: number | null
  /** The book (and skill) open on the Lessons screen ("#/practice/lessons/math/derivatives"), if any. */
  lesson: LessonRef | null
}

/** Addresses from before screens moved (subtabs on 2026-10-11; LeetCode and Internships moved, and Stats and Week merged into Overview, on 2026-10-25), so old bookmarks still work. */
const OLD_PATHS: Record<string, string> = {
  stats: 'study/overview',
  'study/stats': 'study/overview',
  'study/summary': 'study/overview',
  'study/week': 'study/overview',
  classes: 'study/classes',
  quant: 'practice/brainteasers',
  'study/leetcode': 'practice/leetcode',
  internships: 'career/internships',
}

/** Quant was split into Practice and Career on 2026-10-28; this is where an old "quant/…" address now lives. */
function fromQuantPath(path: string): string {
  const rest = path.slice('quant/'.length)
  if (/^\d+$/.test(rest)) return `practice/brainteasers/${rest}`
  // Lessons were called the Roadmap until 2026-10-14, so "#/quant/roadmap/math" still opens the Math book.
  if (rest.startsWith('roadmap/')) return `practice/lessons/${rest.slice('roadmap/'.length)}`
  const career = SECTIONS.find(({ section }) => section === 'career')!
  return career.screens.some(({ screen }) => screen === rest) ? `career/${rest}` : `practice/${rest}`
}

export function routeFromHash(hash: string): Route {
  let path = hash.replace(/^#\/?/, '')
  path = OLD_PATHS[path] ?? (path.startsWith('quant/') ? fromQuantPath(path) : path)

  const puzzleMatch = /^practice\/brainteasers\/(\d+)$/.exec(path)
  if (puzzleMatch) return { screen: 'brainteasers', puzzleId: Number(puzzleMatch[1]), lesson: null }

  const bookMatch = /^practice\/lessons\/([a-z]+)(?:\/([a-z0-9-]+))?$/.exec(path)
  if (bookMatch) {
    return { screen: 'lessons', puzzleId: null, lesson: { bookId: bookMatch[1], skillId: bookMatch[2] ?? null } }
  }

  const [sectionPath, screenPath] = path.split('/')
  const section = SECTIONS.find((option) => option.section === sectionPath)
  if (!section) return { screen: 'timer', puzzleId: null, lesson: null }
  const screen = section.screens.find((option) => option.screen === screenPath) ?? section.screens[0]
  return { screen: screen.screen, puzzleId: null, lesson: null }
}

/** The screen named in the URL hash (e.g. "#/study/overview"), so refresh and Back keep you in place. */
export function useScreen(): Route {
  const [route, setRoute] = useState(() => routeFromHash(window.location.hash))

  useEffect(() => {
    function handleHashChange() {
      setRoute(routeFromHash(window.location.hash))
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', handleHashChange)
    return () => window.removeEventListener('hashchange', handleHashChange)
  }, [])

  return route
}
