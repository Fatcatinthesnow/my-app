import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { applyThemePreference, loadThemePreference, THEME_KEY } from './theme'

describe('theme preference', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-theme')
  })
  afterEach(() => vi.restoreAllMocks())

  it('follows the system (Auto) when nothing is saved', () => {
    expect(loadThemePreference()).toBe('system')
  })

  it('comes back as it was chosen', () => {
    applyThemePreference('light')
    expect(loadThemePreference()).toBe('light')
    applyThemePreference('dark')
    expect(loadThemePreference()).toBe('dark')
  })

  it('falls back to Auto for a saved value it doesn’t know', () => {
    localStorage.setItem(THEME_KEY, 'purple')
    expect(loadThemePreference()).toBe('system')
  })

  it('falls back to Auto when the browser blocks storage', () => {
    vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('blocked')
    })
    expect(loadThemePreference()).toBe('system')
  })

  it('switches the page’s colors, and Auto hands them back to the system', () => {
    applyThemePreference('dark')
    expect(document.documentElement.dataset.theme).toBe('dark')
    applyThemePreference('system')
    expect(document.documentElement.hasAttribute('data-theme')).toBe(false)
    expect(localStorage.getItem(THEME_KEY)).toBeNull()
  })

  it('still switches colors when the browser won’t save the choice', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    applyThemePreference('light')
    expect(document.documentElement.dataset.theme).toBe('light')
  })
})
