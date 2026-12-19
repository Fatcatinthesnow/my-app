import type { Course } from '../courses'

/** A class's color dot and code, e.g. "● CS 124". */
export function ClassTag({ course }: { course: Course }) {
  return (
    <span className="class-tag">
      <span className="color-dot" style={{ background: course.color }} aria-hidden="true" />
      {course.code}
    </span>
  )
}
