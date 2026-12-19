import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { SCREEN_LINKS, SECTIONS, type Section } from '../useScreen'

interface TourStep {
  /** The top tab to open and spotlight; the welcome step has none. */
  section: Section | null
  title: string
  text: string
}

const TOUR_STEPS: TourStep[] = [
  {
    section: null,
    title: 'Welcome to Solaris',
    text: 'It tracks your studying and helps you prepare for quant trading interviews. Here’s a quick look at the four tabs.',
  },
  {
    section: 'study',
    title: 'Study',
    text: 'Start the timer for a class, plan your day on the Schedule, and see your hours in Overview.',
  },
  {
    section: 'practice',
    title: 'Practice',
    text: 'Work through Brainteasers, Mental math, Lessons, and LeetCode. In Lessons, a ★ marks the skills to focus on first.',
  },
  {
    section: 'career',
    title: 'Career',
    text: 'The Roadmap lays out your goals on the way to interviews, and Internships keeps track of your applications.',
  },
  {
    section: 'arcade',
    title: 'Arcade',
    text: 'Every minute you study earns a minute of Solar Dash. Press ? at the top of the page to see this tour again.',
  },
]

/** A short walk through the top tabs, shown over the page. It returns to where it started when it ends. */
export function Tour({ onClose }: { onClose: () => void }) {
  const [stepIndex, setStepIndex] = useState(0)
  const [measured, setMeasured] = useState<{ stepIndex: number; rect: DOMRect; headerBottom: number } | null>(null)
  const startAddress = useRef(window.location.hash)
  const nextButtonRef = useRef<HTMLButtonElement>(null)
  const step = TOUR_STEPS[stepIndex]
  const isLastStep = stepIndex === TOUR_STEPS.length - 1
  const spotlight = measured?.stepIndex === stepIndex ? measured.rect : null

  useEffect(() => {
    const section = SECTIONS.find((option) => option.section === step.section)
    // Replaced, not added, so Back doesn't walk through the tour's stops afterward.
    if (section) window.location.replace(SCREEN_LINKS[section.screens[0].screen])
    nextButtonRef.current?.focus()
  }, [step])

  useLayoutEffect(() => {
    const tab = step.section && document.querySelector(`[data-tour-section="${step.section}"]`)
    if (!tab) return
    tab.scrollIntoView?.({ block: 'nearest', inline: 'nearest' })
    function measure() {
      if (!tab) return
      // The card goes below the whole header, so it doesn't cover the subtabs its text describes.
      const headerBottom = tab.closest('header')?.getBoundingClientRect().bottom ?? 0
      setMeasured({ stepIndex, rect: tab.getBoundingClientRect(), headerBottom })
    }
    measure()
    window.addEventListener('resize', measure)
    window.addEventListener('scroll', measure, true)
    return () => {
      window.removeEventListener('resize', measure)
      window.removeEventListener('scroll', measure, true)
    }
  }, [step, stepIndex])

  const finish = useCallback(() => {
    if (window.location.hash !== startAddress.current) window.location.replace(startAddress.current || '#')
    onClose()
  }, [onClose])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') finish()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [finish])

  return (
    <div className={spotlight ? 'tour-layer' : 'tour-layer dimmed'}>
      {spotlight && (
        <div
          className="tour-spotlight"
          style={{ top: spotlight.top - 4, left: spotlight.left - 4, width: spotlight.width + 8, height: spotlight.height + 8 }}
        />
      )}
      <div
        className="card tour-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="tour-title"
        style={measured?.stepIndex === stepIndex ? { top: measured.headerBottom } : undefined}
      >
        <p className="tour-progress">
          Step {stepIndex + 1} of {TOUR_STEPS.length}
        </p>
        <h2 id="tour-title" className="tour-title">
          {step.title}
        </h2>
        <p className="tour-text">{step.text}</p>
        <div className="tour-actions">
          {!isLastStep && (
            <button type="button" className="button button-secondary" onClick={finish}>
              Skip tour
            </button>
          )}
          <button
            ref={nextButtonRef}
            type="button"
            className="button button-primary"
            onClick={() => (isLastStep ? finish() : setStepIndex(stepIndex + 1))}
          >
            {isLastStep ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </div>
  )
}
