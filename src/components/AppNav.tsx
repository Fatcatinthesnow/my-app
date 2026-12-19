import { useEffect, useRef } from 'react'
import { SCREEN_LINKS, SECTIONS, sectionOf, type Screen } from '../useScreen'

/** Top tabs (Study, Practice, Career, Arcade) and, under them, the subtabs of the one that's open. */
export function AppNav({ current }: { current: Screen }) {
  const currentSection = SECTIONS.find(({ section }) => section === sectionOf(current))!
  const activeSubtabRef = useRef<HTMLAnchorElement>(null)

  // On a phone the subtabs scroll sideways; keep the open one in view (jsdom has no scrollIntoView).
  useEffect(() => {
    activeSubtabRef.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
  }, [current])

  return (
    <>
      <nav className="app-nav" aria-label="Main">
        {SECTIONS.map(({ section, label, screens }) => (
          <a
            key={section}
            href={SCREEN_LINKS[screens[0].screen]}
            data-tour-section={section}
            className={section === currentSection.section ? 'nav-tab active' : 'nav-tab'}
            aria-current={section === currentSection.section ? 'true' : undefined}
          >
            {label}
            <span className="tab-glow" aria-hidden="true" />
          </a>
        ))}
      </nav>
      {/* A top tab with a single screen (Internships) needs no subtabs. */}
      {currentSection.screens.length > 1 && (
        <nav className="sub-nav" aria-label={currentSection.label}>
          {currentSection.screens.map(({ screen, label }) => (
            <a
              key={screen}
              ref={screen === current ? activeSubtabRef : undefined}
              href={SCREEN_LINKS[screen]}
              className={screen === current ? 'sub-tab active' : 'sub-tab'}
              aria-current={screen === current ? 'page' : undefined}
            >
              {label}
              <span className="tab-glow" aria-hidden="true" />
            </a>
          ))}
        </nav>
      )}
    </>
  )
}
