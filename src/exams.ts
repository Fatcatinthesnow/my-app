/** Exam dates for each class, counted down on the Timer screen. */

import { daysBetween } from './studyPlan'
import { sessionMs, type StudySession } from './studySessions'

export interface Exam {
  id: string
  classId: string
  name: string
  /** The exam day, as "YYYY-MM-DD". */
  date: string
}

export type ExamInput = Omit<Exam, 'id' | 'classId'>

export const MAX_EXAM_NAME_LENGTH = 40

/** How far back "studied recently" looks on the countdown. */
const RECENT_DAYS = 7
const MS_PER_DAY = 24 * 60 * 60 * 1000

export function validateExam(input: ExamInput, today: string): string | null {
  if (!input.name) return 'Enter the exam’s name, like Midterm 2.'
  if (!/^\d{4}-\d{2}-\d{2}$/.test(input.date)) return 'Enter the exam’s date.'
  if (input.date < today) return 'That date has passed. Pick today or a later day.'
  return null
}

/** Exams from today on, soonest first; an exam disappears the day after it. */
export function upcomingExams(exams: Exam[], today: string): Exam[] {
  return exams.filter((exam) => exam.date >= today).sort((a, b) => a.date.localeCompare(b.date))
}

/** "Today", "Tomorrow", or "in 6 days". */
export function countdownLabel(date: string, today: string): string {
  const days = daysBetween(today, date)
  if (days <= 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `in ${days} days`
}

/** Time saved for the class in the last 7 days (sessions that started within them). */
export function recentStudyMs(sessions: StudySession[], classId: string, now: number): number {
  const since = now - RECENT_DAYS * MS_PER_DAY
  return sessions
    .filter((session) => session.classId === classId && session.startedAt >= since)
    .reduce((total, session) => total + sessionMs(session), 0)
}

export function formatExamDate(date: string): string {
  const [year, month, day] = date.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })
}

function isExam(value: unknown): value is Exam {
  const exam = value as Partial<Exam> | null
  return (
    typeof exam?.id === 'string' &&
    typeof exam.classId === 'string' &&
    typeof exam.name === 'string' &&
    typeof exam.date === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(exam.date)
  )
}

export function readExams(stored: unknown): Exam[] {
  return Array.isArray(stored) ? stored.filter(isExam) : []
}
