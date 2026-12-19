import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import App from './App'
import { makeLevel } from './arcade/physics'
import { formatPlayTime, playTimeLeftMs } from './arcade/playTime'
import { DashGame } from './components/DashGame'
import { loadArcadeData, saveArcadeData, saveCourses, saveSessions } from './storage'

const MINUTE = 60 * 1000
const NOW = new Date(2026, 9, 13, 12).getTime()
const CS124 = { id: 'cs', code: 'CS 124', name: '', color: '#5e6ad2' }

function session(endedAt: number, minutes: number) {
  return { id: crypto.randomUUID(), classId: 'cs', startedAt: endedAt - minutes * MINUTE, endedAt }
}

describe('play time', () => {
  it('counts only sessions saved since the arcade opened, minus time played', () => {
    const sessions = [{ ...session(NOW - 60 * MINUTE, 30) }, { ...session(NOW, 25) }]
    expect(playTimeLeftMs(sessions, NOW - 10 * MINUTE, 0)).toBe(25 * MINUTE)
    expect(playTimeLeftMs(sessions, NOW - 10 * MINUTE, 5 * MINUTE)).toBe(20 * MINUTE)
    expect(playTimeLeftMs(sessions, NOW - 10 * MINUTE, 40 * MINUTE)).toBe(0)
  })

  it('shows minutes and seconds, rounding up so 0:00 means none left', () => {
    expect(formatPlayTime(25 * MINUTE)).toBe('25:00')
    expect(formatPlayTime(300)).toBe('0:01')
    expect(formatPlayTime(0)).toBe('0:00')
    expect(formatPlayTime(62 * MINUTE + 5000)).toBe('1:02:05')
  })

  it('starts counting the first time the app opens, and keeps that start', () => {
    vi.useFakeTimers()
    vi.setSystemTime(NOW)
    expect(loadArcadeData().earnedSince).toBe(NOW)
    vi.setSystemTime(NOW + 60 * MINUTE)
    expect(loadArcadeData().earnedSince).toBe(NOW)
    vi.useRealTimers()
  })
})

describe('arcade screen', () => {
  beforeEach(() => {
    saveCourses([CS124])
    // jsdom can't draw; the game simply skips drawing without a canvas.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  function openArcade() {
    window.history.replaceState(null, '', '#/arcade/dash')
    render(<App />)
  }

  it('has nothing to play with until you study', () => {
    saveSessions([session(Date.now() - 2 * 60 * MINUTE, 60)])
    saveArcadeData({ earnedSince: Date.now() - MINUTE, spentMs: 0, levels: {} })
    openArcade()
    expect(screen.getByTestId('dash-bank-time')).toHaveTextContent('0:00')
    expect(screen.getByText(/No play time yet/)).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play Sunrise' })).toBeDisabled()
  })

  it('turns a 25-minute study session into 25 minutes of play', () => {
    saveArcadeData({ earnedSince: Date.now() - 30 * MINUTE, spentMs: 0, levels: {} })
    saveSessions([session(Date.now(), 25)])
    openArcade()
    expect(screen.getByTestId('dash-bank-time')).toHaveTextContent('25:00')

    fireEvent.click(screen.getByRole('button', { name: 'Play Sunrise' }))
    expect(screen.getByText('Press Space, click, or tap to jump')).toBeInTheDocument()
    expect(screen.getByTestId('dash-time-left')).toHaveTextContent('25:00 left')
  })

  it('locks each level until the one before it is finished', () => {
    saveArcadeData({ earnedSince: Date.now(), spentMs: 0, levels: {} })
    openArcade()
    expect(screen.getByText('Locked: finish Sunrise first')).toBeInTheDocument()
    expect(screen.getAllByRole('button', { name: /^Play/ })).toHaveLength(1)
  })

  it('opens Solar Flare once Sunrise is finished', () => {
    saveArcadeData({
      earnedSince: Date.now(),
      spentMs: 0,
      levels: { sunrise: { attempts: 12, bestPercent: 100, completed: true } },
    })
    openArcade()
    expect(screen.getByText('Finished · 12 attempts')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Play Solar Flare' })).toBeInTheDocument()
    expect(screen.getByText('Locked: finish Solar Flare first')).toBeInTheDocument()
  })
})

describe('playing a level', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['requestAnimationFrame', 'cancelAnimationFrame', 'performance', 'setTimeout'] })
    // jsdom can't draw, so the game draws onto a canvas that ignores every call.
    const ignoreAll: ProxyHandler<object> = { get: () => () => ({ addColorStop: () => {} }) }
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      new Proxy({}, ignoreAll) as unknown as CanvasRenderingContext2D,
    )
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  function renderGame(timeLeftMs: number, length: number) {
    const onSpend = vi.fn()
    const onAttemptEnd = vi.fn()
    render(
      <DashGame
        levelName="Test"
        difficulty="Hard"
        level={makeLevel([], length)}
        timeLeftMs={timeLeftMs}
        onSpend={onSpend}
        onAttemptEnd={onAttemptEnd}
        onExit={() => {}}
      />,
    )
    return { onSpend, onAttemptEnd }
  }

  function playFor(ms: number) {
    fireEvent.keyDown(window, { code: 'Space' })
    fireEvent.keyUp(window, { code: 'Space' })
    act(() => {
      vi.advanceTimersByTime(ms)
    })
  }

  it('finishes a level and records it as complete', () => {
    const { onSpend, onAttemptEnd } = renderGame(MINUTE, 5)
    playFor(2000)
    expect(screen.getByText('Level complete!')).toBeInTheDocument()
    expect(onAttemptEnd).toHaveBeenCalledWith(100, true)
    expect(onSpend).toHaveBeenCalled()
  })

  it('stops the moment play time runs out, spending exactly what was left', () => {
    const { onSpend } = renderGame(300, 1000)
    playFor(2000)
    expect(screen.getByText('Out of play time')).toBeInTheDocument()
    const spent = onSpend.mock.calls.reduce((total, [ms]) => total + ms, 0)
    expect(spent).toBe(300)
  })
})
