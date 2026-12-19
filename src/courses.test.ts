import { describe, expect, it } from 'vitest'
import { COURSE_COLORS, nextCourseColor, validateCourse, type Course } from './courses'

const cs124: Course = { id: 'cs', code: 'CS 124', name: '', color: COURSE_COLORS[0] }

describe('validateCourse', () => {
  it('requires a code', () => {
    expect(validateCourse({ code: '  ', name: '', color: '' }, [])).toMatch(/Enter a class code/)
  })

  it('rejects a duplicate code, ignoring case', () => {
    expect(validateCourse({ code: 'cs 124', name: '', color: '' }, [cs124])).toMatch(/already have/)
  })

  it('lets a class keep its own code when edited', () => {
    expect(validateCourse({ code: 'CS 124', name: 'Intro', color: '' }, [cs124], 'cs')).toBeNull()
  })
})

describe('nextCourseColor', () => {
  it('picks the first unused color', () => {
    expect(nextCourseColor([])).toBe(COURSE_COLORS[0])
    expect(nextCourseColor([cs124])).toBe(COURSE_COLORS[1])
  })
})
