import { useEffect, useState, type CSSProperties, type Dispatch, type SetStateAction } from 'react'
import { PeriodNav } from '../components/PeriodNav'
import { ScheduleBlockForm } from '../components/ScheduleBlockForm'
import type { Course } from '../courses'
import {
  blocksForDay,
  copyDay,
  missedBlocks,
  firstHour,
  formatTime,
  formatTimeRange,
  MINUTES_PER_DAY,
  validateBlock,
  type BlockInput,
  type ScheduleBlock,
} from '../schedule'
import { dayKey, shiftDay } from '../studyPlan'

/** Pixels per hour on the timeline. */
const HOUR_HEIGHT = 56
/** Short blocks still get room for their title. */
const MIN_BLOCK_HEIGHT = 24
/** Below this height, a block's title and time share one line. */
const TWO_LINE_HEIGHT = 40
const NEUTRAL_BLOCK_COLOR = '#8a8f98'

interface ScheduleScreenProps {
  courses: Course[]
  blocks: ScheduleBlock[]
  onBlocksChange: Dispatch<SetStateAction<ScheduleBlock[]>>
}

/** Where the add/edit form is: closed, adding a block (with its starting times), or editing one. */
type FormState = { mode: 'closed' } | { mode: 'add'; initial: BlockInput } | { mode: 'edit'; block: ScheduleBlock }

function minutesIntoDay(time: number): number {
  const date = new Date(time)
  return date.getHours() * 60 + date.getMinutes()
}

function hourLabel(hour: number): string {
  return formatTime(hour * 60).replace(':00', '')
}

function copyLabel(offset: number): string {
  if (offset === 0) return 'Copy yesterday'
  if (offset === 1) return 'Copy today'
  return 'Copy the day before'
}

/** Study → Schedule: a simple planner for one day at a time, as blocks on an hour timeline. */
export function ScheduleScreen({ courses, blocks, onBlocksChange: setBlocks }: ScheduleScreenProps) {
  const [offset, setOffset] = useState(0)
  const [form, setForm] = useState<FormState>({ mode: 'closed' })
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  // Ticks each minute so the current-time line moves.
  const [now, setNow] = useState(() => Date.now())
  // "Today" is fixed when the screen opens, like the rest of the app.
  const [openedAt] = useState(() => Date.now())

  useEffect(() => {
    const intervalId = setInterval(() => setNow(Date.now()), 60000)
    return () => clearInterval(intervalId)
  }, [])

  const today = dayKey(openedAt)
  const day = shiftDay(today, offset)
  const previousDay = shiftDay(day, -1)
  const dayBlocks = blocksForDay(blocks, day)
  const canCopy = dayBlocks.length === 0 && blocksForDay(blocks, previousDay).length > 0
  const coursesById = new Map(courses.map((course) => [course.id, course]))

  const startHour = firstHour(dayBlocks)
  const hours = Array.from({ length: 24 - startHour }, (_, index) => startHour + index)
  const topFor = (minutes: number) => ((minutes - startHour * 60) / 60) * HOUR_HEIGHT
  const nowMinutes = minutesIntoDay(now)
  const isToday = day === dayKey(now)
  const showNowLine = isToday && nowMinutes >= startHour * 60
  // A block is over once its day has passed, or today once its end time has.
  const isOver = (block: ScheduleBlock) => day < dayKey(now) || (isToday && block.end <= nowMinutes)
  const missedToday = isToday ? missedBlocks(blocks, day, nowMinutes) : []

  function changeDay(newOffset: number) {
    setOffset(newOffset)
    setForm({ mode: 'closed' })
    setStatusMessage(null)
  }

  function openAdd(start: number) {
    setForm({ mode: 'add', initial: { title: '', classId: null, start, end: Math.min(start + 60, MINUTES_PER_DAY) } })
    setStatusMessage(null)
  }

  /** The next full hour if planning today, otherwise 9 AM. */
  function defaultStart(): number {
    if (day !== dayKey(now)) return 9 * 60
    return Math.min((Math.floor(nowMinutes / 60) + 1) * 60, 23 * 60)
  }

  function validateAgainst(exceptId: string | null) {
    return (input: BlockInput) =>
      validateBlock(
        input,
        dayBlocks.filter((block) => block.id !== exceptId),
      )
  }

  function add(input: BlockInput) {
    setBlocks((previous) => [...previous, { ...input, id: crypto.randomUUID(), day, done: false }])
    setForm({ mode: 'closed' })
    setStatusMessage(`Added ${input.title}, ${formatTimeRange(input.start, input.end)}.`)
  }

  function save(id: string, input: BlockInput) {
    setBlocks((previous) => previous.map((block) => (block.id === id ? { ...block, ...input } : block)))
    setForm({ mode: 'closed' })
    setStatusMessage(`Saved ${input.title}, ${formatTimeRange(input.start, input.end)}.`)
  }

  function remove(block: ScheduleBlock) {
    setBlocks((previous) => previous.filter((entry) => entry.id !== block.id))
    setForm({ mode: 'closed' })
    setStatusMessage(`Deleted ${block.title}.`)
  }

  function toggleDone(block: ScheduleBlock) {
    setBlocks((previous) => previous.map((entry) => (entry.id === block.id ? { ...entry, done: !entry.done } : entry)))
    setStatusMessage(block.done ? `Unchecked ${block.title}.` : `Checked off ${block.title}.`)
  }

  function copyPreviousDay() {
    const copies = copyDay(blocks, previousDay, day, () => crypto.randomUUID())
    setBlocks((previous) => [...previous, ...copies])
    setStatusMessage(`Copied ${copies.length} ${copies.length === 1 ? 'block' : 'blocks'}.`)
  }

  return (
    <div className="schedule">
      <div className="stats-toolbar">
        <h2 className="week-heading">Schedule</h2>
        <div className="schedule-toolbar-actions">
          {offset !== 0 && (
            <button type="button" className="button button-secondary" onClick={() => changeDay(0)}>
              Today
            </button>
          )}
          <PeriodNav kind="day" offset={offset} now={openedAt} onOffsetChange={changeDay} allowFuture />
        </div>
      </div>

      <section className="card" aria-label="Day schedule">
        <div className="schedule-actions">
          <button type="button" className="button button-primary" onClick={() => openAdd(defaultStart())}>
            Add a block
          </button>
          {canCopy && (
            <button type="button" className="button button-secondary" onClick={copyPreviousDay}>
              {copyLabel(offset)}
            </button>
          )}
        </div>

        {form.mode === 'add' && (
          <ScheduleBlockForm
            key={`add-${form.initial.start}`}
            initial={form.initial}
            courses={courses}
            submitLabel="Add"
            validate={validateAgainst(null)}
            onSubmit={add}
            onCancel={() => setForm({ mode: 'closed' })}
          />
        )}
        {form.mode === 'edit' && (
          <ScheduleBlockForm
            key={form.block.id}
            initial={form.block}
            courses={courses}
            submitLabel="Save"
            validate={validateAgainst(form.block.id)}
            onSubmit={(input) => save(form.block.id, input)}
            onCancel={() => setForm({ mode: 'closed' })}
            onDelete={() => remove(form.block)}
          />
        )}
        {statusMessage && (
          <p className="hint" role="status">
            {statusMessage}
          </p>
        )}
        {dayBlocks.length === 0 && form.mode === 'closed' && (
          <p className="hint">Nothing planned. Click an hour below, or Add a block.</p>
        )}
        {dayBlocks.length > 0 && missedToday.length === 0 && (
          <p className="hint">Tick each block when you’ve done it. A block left unticked after it ends blocks YouTube.</p>
        )}
        {missedToday.length > 0 && (
          <p className="schedule-missed-warning">
            YouTube is blocked until you tick {missedToday.length === 1 ? 'this block' : 'these blocks'}:{' '}
            {missedToday.map((block) => block.title).join(', ')}.
          </p>
        )}

        <div className="timeline" style={{ height: hours.length * HOUR_HEIGHT }}>
          {hours.map((hour) => (
            <button
              key={hour}
              type="button"
              className="timeline-hour"
              style={{ top: topFor(hour * 60), height: HOUR_HEIGHT }}
              aria-label={`Add a block at ${formatTime(hour * 60)}`}
              onClick={() => openAdd(hour * 60)}
            >
              <span className="timeline-hour-label">{hourLabel(hour)}</span>
            </button>
          ))}
          {dayBlocks.map((block) => {
            const course = block.classId ? coursesById.get(block.classId) : undefined
            const range = formatTimeRange(block.start, block.end)
            const height = Math.max(((block.end - block.start) / 60) * HOUR_HEIGHT, MIN_BLOCK_HEIGHT)
            const style = {
              top: topFor(block.start),
              height,
              '--block-color': course?.color ?? NEUTRAL_BLOCK_COLOR,
            } as CSSProperties
            const missed = !block.done && isOver(block)
            return (
              <div
                key={block.id}
                className={`timeline-block${block.done ? ' done' : ''}${missed ? ' missed' : ''}${height < TWO_LINE_HEIGHT ? ' short' : ''}`}
                style={style}
              >
                <button
                  type="button"
                  role="checkbox"
                  aria-checked={block.done}
                  className="timeline-block-check"
                  aria-label={`Done: ${block.title}, ${range}`}
                  onClick={() => toggleDone(block)}
                >
                  {block.done && '✓'}
                </button>
                <button
                  type="button"
                  className="timeline-block-edit"
                  aria-label={`Edit ${block.title}, ${range}`}
                  onClick={() => {
                    setForm({ mode: 'edit', block })
                    setStatusMessage(null)
                  }}
                >
                  <span className="timeline-block-title">{block.title}</span>
                  <span className="timeline-block-time">
                    {range}
                    {course && ` · ${course.code}`}
                    {missed && ' · Missed'}
                  </span>
                </button>
              </div>
            )
          })}
          {showNowLine && (
            <div className="timeline-now" style={{ top: topFor(nowMinutes) }} aria-hidden="true" />
          )}
        </div>
      </section>
    </div>
  )
}
