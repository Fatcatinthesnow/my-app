import { useEffect, useState } from 'react'

/** Wide enough for a side panel on each side of the main column; matches the `.app-shell` breakpoint in index.css. */
export const WIDE_SCREEN_QUERY = '(min-width: 1200px)'

function matchesWideScreen(): boolean {
  // Test environments have no matchMedia; they count as narrow.
  return typeof window.matchMedia === 'function' && window.matchMedia(WIDE_SCREEN_QUERY).matches
}

/** Whether the window is wide enough for the side panels, updated as it's resized. */
export function useWideScreen(): boolean {
  const [wide, setWide] = useState(matchesWideScreen)

  useEffect(() => {
    if (typeof window.matchMedia !== 'function') return
    const query = window.matchMedia(WIDE_SCREEN_QUERY)
    const update = () => setWide(query.matches)
    query.addEventListener('change', update)
    return () => query.removeEventListener('change', update)
  }, [])

  return wide
}
