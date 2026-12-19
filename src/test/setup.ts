import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach, beforeEach } from 'vitest'

// So the first-run tour stays out of the way; Tour.test.tsx clears this to test it.
beforeEach(() => {
  localStorage.setItem('studyTracker.tourSeen', 'true')
})

afterEach(() => {
  cleanup()
  localStorage.clear()
  window.history.replaceState(null, '', '/')
})
