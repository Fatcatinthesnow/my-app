/** A class the user studies for. Called "Course" in code because `class` is a reserved word. */
export interface Course {
  id: string
  code: string
  name: string
  color: string
}

export interface CourseInput {
  code: string
  name: string
  color: string
}

export const MAX_CODE_LENGTH = 20
export const MAX_NAME_LENGTH = 60

/** Colors that read well on both the light and dark themes. */
export const COURSE_COLORS = [
  '#5e6ad2',
  '#26b5ce',
  '#4cb782',
  '#f2c94c',
  '#f2994a',
  '#eb5757',
  '#bb87fc',
  '#4ea7fc',
]

/** The first palette color no class uses yet, cycling once all are taken. */
export function nextCourseColor(courses: Course[]): string {
  const used = new Set(courses.map((course) => course.color))
  return COURSE_COLORS.find((color) => !used.has(color)) ?? COURSE_COLORS[courses.length % COURSE_COLORS.length]
}

/** Returns an error message for invalid input, or null if it can be saved. */
export function validateCourse(input: CourseInput, courses: Course[], editingId?: string): string | null {
  const code = input.code.trim()
  if (!code) return 'Enter a class code, like CS 124.'
  if (code.length > MAX_CODE_LENGTH) return `Keep the code under ${MAX_CODE_LENGTH} characters.`
  if (input.name.trim().length > MAX_NAME_LENGTH) return `Keep the name under ${MAX_NAME_LENGTH} characters.`
  const duplicate = courses.some(
    (course) => course.id !== editingId && course.code.toLowerCase() === code.toLowerCase(),
  )
  return duplicate ? `You already have a class called ${code}.` : null
}

export function courseLabel(course: Course): string {
  return course.name ? `${course.code} — ${course.name}` : course.code
}
