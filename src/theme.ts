export type ThemePreference = 'system' | 'light' | 'dark'

export const THEME_KEY = 'studyTracker.theme'

export function loadThemePreference(): ThemePreference {
  try {
    const stored = localStorage.getItem(THEME_KEY)
    return stored === 'light' || stored === 'dark' ? stored : 'system'
  } catch {
    return 'system'
  }
}

/** Saves the preference and applies it to the page; "system" follows the OS setting. */
export function applyThemePreference(preference: ThemePreference) {
  try {
    if (preference === 'system') {
      localStorage.removeItem(THEME_KEY)
    } else {
      localStorage.setItem(THEME_KEY, preference)
    }
  } catch {
    // Without storage the choice still applies until the page is closed.
  }
  if (preference === 'system') {
    document.documentElement.removeAttribute('data-theme')
  } else {
    document.documentElement.setAttribute('data-theme', preference)
  }
}
