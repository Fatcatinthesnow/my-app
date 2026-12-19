/** The day planner: time blocks like "1:00–2:00 PM · CS 124 homework", planned one day at a time. */

export interface ScheduleBlock {
  id: string
  /** The day it's planned for, as "YYYY-MM-DD". */
  day: string
  /** Minutes after midnight; `end` can be 1440 for a block that runs to midnight. */
  start: number
  end: number
  title: string
  /** The class it's for, which colors the block, or null. */
  classId: string | null
  /** Checked off as followed. */
  done: boolean
}

export type BlockInput = Omit<ScheduleBlock, 'id' | 'day' | 'done'>

export const MAX_BLOCK_TITLE_LENGTH = 60
export const MINUTES_PER_DAY = 24 * 60
/** The timeline starts here unless a block starts earlier. */
export const DEFAULT_FIRST_HOUR = 7

/** "13:30" → 810; "00:00" as an end time means midnight at the end of the day. */
export function parseTime(text: string, isEnd = false): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(text)
  if (!match) return null
  const minutes = Number(match[1]) * 60 + Number(match[2])
  return isEnd && minutes === 0 ? MINUTES_PER_DAY : minutes
}

/** 810 → "13:30", for a time input. */
export function timeInputValue(minutes: number): string {
  const wrapped = minutes % MINUTES_PER_DAY
  return `${String(Math.floor(wrapped / 60)).padStart(2, '0')}:${String(wrapped % 60).padStart(2, '0')}`
}

/** 810 → "1:30 PM"; 0 and 1440 → "12:00 AM". */
export function formatTime(minutes: number): string {
  const wrapped = minutes % MINUTES_PER_DAY
  const hour = Math.floor(wrapped / 60)
  const suffix = hour < 12 ? 'AM' : 'PM'
  return `${hour % 12 || 12}:${String(wrapped % 60).padStart(2, '0')} ${suffix}`
}

/** "1:00 – 2:00 PM", or "11:00 AM – 12:30 PM" when the halves of the day differ. */
export function formatTimeRange(start: number, end: number): string {
  const from = formatTime(start)
  const to = formatTime(end)
  const sameHalf = from.slice(-2) === to.slice(-2) && end < MINUTES_PER_DAY
  return `${sameHalf ? from.slice(0, -3) : from} – ${to}`
}

export function blocksForDay(blocks: ScheduleBlock[], day: string): ScheduleBlock[] {
  return blocks.filter((block) => block.day === day).sort((a, b) => a.start - b.start)
}

/**
 * Why the block can't be saved, or null if it can. `others` are the day's other blocks;
 * blocks can't overlap, so the timeline never stacks one on another.
 */
export function validateBlock(input: BlockInput, others: ScheduleBlock[]): string | null {
  if (!input.title) return 'Enter what the block is for, like CS 124 homework.'
  if (input.end <= input.start) return 'The end time must be after the start time.'
  const clash = others.find((block) => input.start < block.end && block.start < input.end)
  if (clash) return `That overlaps ${clash.title} (${formatTimeRange(clash.start, clash.end)}).`
  return null
}

/** The first hour the timeline shows: 7 AM, or earlier if a block starts before then. */
export function firstHour(dayBlocks: ScheduleBlock[]): number {
  const earliest = Math.min(...dayBlocks.map((block) => block.start), DEFAULT_FIRST_HOUR * 60)
  return Math.floor(earliest / 60)
}

/** The blocks of `fromDay` copied onto `toDay`, with new ids and unchecked. */
export function copyDay(blocks: ScheduleBlock[], fromDay: string, toDay: string, newId: () => string): ScheduleBlock[] {
  return blocksForDay(blocks, fromDay).map((block) => ({ ...block, id: newId(), day: toDay, done: false }))
}

/** "CS 124 homework (1:00 – 2:00 PM)", as the blocker lists it. */
export function blockLabel(block: ScheduleBlock): string {
  return `${block.title} (${formatTimeRange(block.start, block.end)})`
}

/** The day's blocks that have ended without being checked off, by `minutes` after midnight. */
export function missedBlocks(blocks: ScheduleBlock[], day: string, minutes: number): ScheduleBlock[] {
  return blocksForDay(blocks, day).filter((block) => !block.done && block.end <= minutes)
}

export type BlockTiming = 'done' | 'missed' | 'now' | 'next' | 'later'

/**
 * Every block of the day in time order, each marked: checked off, missed (it blocks YouTube),
 * running now, the next unchecked one to start, or later.
 */
export function timedBlocks(
  blocks: ScheduleBlock[],
  day: string,
  minutes: number,
): { block: ScheduleBlock; timing: BlockTiming }[] {
  const dayBlocks = blocksForDay(blocks, day)
  const next = dayBlocks.find((block) => !block.done && block.start > minutes)
  const timing = (block: ScheduleBlock): BlockTiming => {
    if (block.done) return 'done'
    if (block.end <= minutes) return 'missed'
    if (block.start <= minutes) return 'now'
    return block === next ? 'next' : 'later'
  }
  return dayBlocks.map((block) => ({ block, timing: timing(block) }))
}

/** When an unchecked block that hasn't ended yet will count as missed. */
export interface BlockDeadline {
  /** The block's end, in milliseconds. */
  at: number
  label: string
}

/**
 * `today`'s unchecked blocks that are still ahead, with their end times, so the blocker can start
 * blocking when one ends even if Solaris isn't open then.
 */
export function upcomingDeadlines(blocks: ScheduleBlock[], today: string, now: number): BlockDeadline[] {
  // setHours rolls minutes past 59 into hours and keeps local time right on daylight-saving days.
  const endTime = (block: ScheduleBlock) => new Date(now).setHours(0, block.end, 0, 0)
  return blocksForDay(blocks, today)
    .filter((block) => !block.done && endTime(block) > now)
    .map((block) => ({ at: endTime(block), label: `Check off ${blockLabel(block)}` }))
}

function isBlock(value: unknown): value is ScheduleBlock {
  const block = value as Partial<ScheduleBlock> | null
  return (
    typeof block?.id === 'string' &&
    typeof block.day === 'string' &&
    /^\d{4}-\d{2}-\d{2}$/.test(block.day) &&
    typeof block.start === 'number' &&
    typeof block.end === 'number' &&
    block.start >= 0 &&
    block.end <= MINUTES_PER_DAY &&
    block.start < block.end &&
    typeof block.title === 'string' &&
    (block.classId === null || typeof block.classId === 'string')
  )
}

/** The saved blocks; ones saved before checkmarks existed start unchecked. */
export function readBlocks(stored: unknown): ScheduleBlock[] {
  return Array.isArray(stored) ? stored.filter(isBlock).map((block) => ({ ...block, done: block.done === true })) : []
}
