import { fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CynthiaBattle } from './cynthia/battle'
import { dailyTeam } from './cynthia/teams'
import CynthiaScreen from './screens/CynthiaScreen'
import { loadCynthiaData, saveCynthiaData } from './storage'

// Tuesday, October 13, 2026, at noon local time.
const NOW = new Date(2026, 9, 13, 12)

describe('Cynthia screen', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(NOW)
    // jsdom can't draw; Cynthia's portrait simply doesn't appear.
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null)
  })

  afterEach(() => {
    vi.useRealTimers()
    vi.restoreAllMocks()
  })

  it('shows today’s six, and starting a battle uses up the day', () => {
    const { unmount } = render(<CynthiaScreen onBattleMusic={() => {}} />)
    const today = dailyTeam('2026-10-13').map((member) => member.set.species)
    for (const species of today) expect(screen.getAllByText(species).length).toBeGreaterThan(0)

    fireEvent.click(screen.getByRole('button', { name: 'Battle Cynthia' }))
    // The opening plays out first; clicking the field skips ahead to the first move.
    expect(screen.queryByRole('group', { name: 'Moves' })).not.toBeInTheDocument()
    fireEvent.click(screen.getByTitle('Click to skip ahead'))
    expect(screen.getByLabelText('Battle log')).toHaveTextContent('Cynthia sent out Spiritomb!')
    expect(screen.getByRole('group', { name: 'Moves' })).toBeInTheDocument()
    expect(loadCynthiaData().current?.day).toBe('2026-10-13')

    // Coming back the same day resumes the battle instead of offering a new one.
    unmount()
    render(<CynthiaScreen onBattleMusic={() => {}} />)
    expect(screen.queryByRole('button', { name: 'Battle Cynthia' })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Moves' })).toBeInTheDocument()
  })

  it('offers another battle with today’s team once a battle ends (while battles aren’t limited)', () => {
    const team = dailyTeam('2026-10-13').map((member) => member.set)
    const battle = CynthiaBattle.start(team, '1,2,3,4')
    // Lose quickly: always use the first move, and send in whoever is next.
    while (!battle.ended) {
      const request = battle.battle.p1.activeRequest
      const forced = !!request && 'forceSwitch' in request && request.forceSwitch
      const next = battle.battle.p1.pokemon.findIndex((pokemon) => !pokemon.isActive && !pokemon.fainted)
      battle.choose(forced ? `switch ${next + 1}` : 'move 1')
    }
    const result = battle.playerWon ? 'win' : 'loss'
    saveCynthiaData({ current: { day: '2026-10-13', battle: battle.saved, result }, history: [] })

    render(<CynthiaScreen onBattleMusic={() => {}} />)
    fireEvent.click(screen.getByRole('button', { name: 'Battle again' }))
    expect(screen.getByRole('button', { name: 'Battle Cynthia' })).toBeInTheDocument()
    expect(loadCynthiaData()).toMatchObject({ current: null, history: [{ day: '2026-10-13', result }] })
  })

  it('moves yesterday’s battle into the history and offers a new team', () => {
    const yesterdaysTeam = dailyTeam('2026-10-12').map((member) => member.set)
    const battle = CynthiaBattle.start(yesterdaysTeam, '1,2,3,4')
    saveCynthiaData({ current: { day: '2026-10-12', battle: battle.saved, result: 'win' }, history: [] })

    render(<CynthiaScreen onBattleMusic={() => {}} />)
    expect(screen.getByRole('button', { name: 'Battle Cynthia' })).toBeInTheDocument()
    expect(screen.getByLabelText('October 12: win')).toBeInTheDocument()
    expect(screen.getByTestId('current-streak')).toHaveTextContent('1')
    expect(loadCynthiaData()).toMatchObject({ current: null, history: [{ day: '2026-10-12', result: 'win' }] })
  })
})
