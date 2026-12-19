import { Dex, type Battle } from '@pkmn/sim'
import { describe, expect, it } from 'vitest'
import { CynthiaBattle } from './battle'
import { chooseCynthiaAction, consumeFullRestores, pickReplacement } from './cynthiaAI'
import { battleText, BattlePlayback } from './playback'
import { CYNTHIA_TEAM, dailyTeam, PLAYER_LEVEL, poolSpecies, seededRandom } from './teams'

const GEN4 = Dex.forGen(4)
const SEED = '1,2,3,4'

function setOf(species: string, moves: string[], level = PLAYER_LEVEL) {
  return {
    name: species,
    species,
    item: '',
    ability: GEN4.species.get(species).abilities[0],
    moves,
    nature: 'Hardy',
    gender: '',
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 },
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    level,
  }
}

/** A player who picks any legal move or switch at random. */
function randomChoice(battle: Battle, random: () => number): string {
  const request = battle.p1.activeRequest!
  const switches = battle.p1.pokemon
    .map((pokemon, index) => ({ pokemon, index }))
    .filter(({ pokemon }) => !pokemon.isActive && !pokemon.fainted)
  if ('forceSwitch' in request && request.forceSwitch) {
    return `switch ${switches[Math.floor(random() * switches.length)].index + 1}`
  }
  const menu = 'active' in request ? request.active[0] : undefined
  const moves = (menu?.moves ?? []).map((move, index) => ({ move, index })).filter(({ move }) => !move.disabled)
  if (switches.length > 0 && !menu?.trapped && random() < 0.15) {
    return `switch ${switches[Math.floor(random() * switches.length)].index + 1}`
  }
  return `move ${moves[Math.floor(random() * moves.length)].index + 1}`
}

function playOut(game: CynthiaBattle, random: () => number, maxTurns = 400) {
  for (let step = 0; step < maxTurns && !game.ended; step++) {
    if (game.playerToMove) game.choose(randomChoice(game.battle, random), random)
    else game.letCynthiaChoose(random)
  }
}

describe('daily team', () => {
  it('is the same all day and different the next day', () => {
    const names = (day: string) => dailyTeam(day).map((member) => member.set.species)
    expect(names('2026-10-13')).toEqual(names('2026-10-13'))
    expect(names('2026-10-14')).not.toEqual(names('2026-10-13'))
  })

  it('has six different, fully evolved, non-legendary Pokémon at level 58 with Smogon sets', () => {
    for (let day = 1; day <= 28; day++) {
      const team = dailyTeam(`2026-02-${String(day).padStart(2, '0')}`)
      expect(team).toHaveLength(6)
      expect(new Set(team.map((member) => GEN4.species.get(member.set.species).baseSpecies)).size).toBe(6)
      for (const { set, smogonSet } of team) {
        const species = GEN4.species.get(set.species)
        expect(species.nfe, set.species).toBe(false)
        expect(species.tags, set.species).toEqual([])
        expect(species.num).toBeLessThanOrEqual(493)
        expect(set.level).toBe(58)
        expect(set.moves.length).toBeGreaterThan(0)
        expect(new Set(set.moves).size).toBe(set.moves.length)
        expect(smogonSet).toMatch(/\((Ubers|OU|UU|NU|PU|ZU|Anything Goes)\)$/)
      }
    }
  })

  it('draws from a pool without legendaries, mythicals, or unevolved Pokémon', () => {
    const pool = poolSpecies()
    expect(pool).toContain('Garchomp')
    expect(pool).toContain('Primeape')
    expect(pool).not.toContain('Uxie')
    expect(pool).not.toContain('Phione')
    expect(pool).not.toContain('Scyther')
    expect(pool.length).toBeGreaterThan(200)
  })
})

describe('Cynthia’s team', () => {
  it('matches Platinum’s Champion battle', () => {
    expect(CYNTHIA_TEAM.map(({ species, level }) => `${species} ${level}`)).toEqual([
      'Spiritomb 58',
      'Roserade 58',
      'Togekiss 60',
      'Lucario 60',
      'Milotic 58',
      'Garchomp 62',
    ])
    expect(CYNTHIA_TEAM.find((set) => set.species === 'Garchomp')).toMatchObject({
      item: 'Sitrus Berry',
      nature: 'Quirky',
      moves: ['Dragon Rush', 'Earthquake', 'Flamethrower', 'Giga Impact'],
    })
  })

  it('leads with Spiritomb and sends in the best type matchup with a super-effective move', () => {
    const game = CynthiaBattle.start([setOf('Swampert', ['Surf'])], SEED)
    expect(game.battle.p2.active[0].species.name).toBe('Spiritomb')
    // Roserade's Grass is 4× against Water/Ground, and Energy Ball is super effective.
    expect(pickReplacement(game.battle).species.name).toBe('Roserade')
  })
})

describe('Full Restores', () => {
  it('are used below a quarter of HP, first thing in the turn', () => {
    const game = CynthiaBattle.start([setOf('Swampert', ['Surf'])], SEED)
    const spiritomb = game.battle.p2.active[0]
    spiritomb.hp = 10
    expect(chooseCynthiaAction(game.battle, game.restoreSlots, seededRandom(1))).toBe('move Full Restore')
    game.choose('move 1', seededRandom(1))
    const turn = battleText(game.protocol).map((line) => line.text)
    const restoreAt = turn.indexOf('Cynthia used a Full Restore on Spiritomb!')
    expect(restoreAt).toBeGreaterThan(-1)
    expect(restoreAt).toBeLessThan(turn.indexOf('Swampert used **Surf**!'))
    expect(game.restoreSlots).toEqual([true, false, false, false])
  })

  it('use up every open slot at once, as the game’s item loop does', () => {
    const game = CynthiaBattle.start([setOf('Swampert', ['Surf'])], SEED)
    const slots = [true, false, false, false]
    // With four Pokémon fainted, slots 1–3 are all open, and one use spends them all.
    for (const pokemon of game.battle.p2.pokemon.slice(2)) pokemon.fainted = true
    consumeFullRestores(game.battle, slots)
    expect(slots).toEqual([true, true, true, true])
  })
})

describe('a whole battle', () => {
  it('plays to a winner with random choices, without an invalid move', { timeout: 30_000 }, () => {
    for (let day = 1; day <= 12; day++) {
      const team = dailyTeam(`2026-03-${String(day).padStart(2, '0')}`).map((member) => member.set)
      const game = CynthiaBattle.start(team, `${day},${day + 1},${day + 2},${day + 3}`)
      playOut(game, seededRandom(day))
      expect(game.ended, `day ${day}`).toBe(true)
      expect(game.restoreSlots.filter(Boolean).length).toBeLessThanOrEqual(4)
    }
  })

  it('can be saved and resumed exactly, mid-battle', () => {
    const team = dailyTeam('2026-04-01').map((member) => member.set)
    const original = CynthiaBattle.start(team, SEED)
    const random = seededRandom(7)
    for (let step = 0; step < 8 && !original.ended; step++) original.choose(randomChoice(original.battle, random), random)

    const resumed = CynthiaBattle.resume(JSON.parse(JSON.stringify(original.saved)))
    expect(resumed.protocol.filter((line) => !line.startsWith('|t:|'))).toEqual(
      original.protocol.filter((line) => !line.startsWith('|t:|')),
    )
    expect(resumed.restoreSlots).toEqual(original.restoreSlots)
    expect(resumed.battle.p1.active[0].hp).toBe(original.battle.p1.active[0].hp)
  })
})

describe('battle playback', () => {
  const opening = ['|player|p1|You||', '|player|p2|Cynthia||', '|gen|4', '|teamsize|p1|1', '|teamsize|p2|1', '|start']

  it('slides Pokémon in, flashes them when an attack hits, and keeps a fainting one on screen to sink', () => {
    const playback = new BattlePlayback()
    for (const line of opening) playback.step(line)
    expect(playback.step('|switch|p1a: Gengar|Gengar, L58, M|100/100').effect).toEqual({ kind: 'enter', side: 'p1' })
    playback.step('|switch|p2a: Spiritomb|Spiritomb, L58, F|143/143')
    playback.step('|move|p2a: Spiritomb|Dark Pulse|p1a: Gengar')
    expect(playback.step('|-damage|p1a: Gengar|0 fnt').effect).toEqual({ kind: 'hit', side: 'p1' })

    // The battle state drops a fainted Pokémon from the field at once, so the effect carries it.
    const faint = playback.step('|faint|p1a: Gengar').effect
    expect(playback.state.p1.active[0]).toBeNull()
    expect(faint).toMatchObject({ kind: 'faint', side: 'p1', pokemon: { speciesForme: 'Gengar' } })
  })

  it('doesn’t flash for poison or other indirect damage', () => {
    const playback = new BattlePlayback()
    for (const line of [...opening, '|switch|p1a: Gengar|Gengar, L58, M|100/100']) playback.step(line)
    expect(playback.step('|-damage|p1a: Gengar|88/100 psn|[from] psn').effect).toBeNull()
  })

  it('remembers a Substitute until it breaks or the Pokémon switches out', () => {
    const playback = new BattlePlayback()
    for (const line of [...opening, '|switch|p1a: Gengar|Gengar, L58, M|100/100']) playback.step(line)
    const hasSubstitute = () => !!playback.state.p1.active[0]?.volatiles.substitute
    playback.step('|move|p1a: Gengar|Substitute|p1a: Gengar')
    playback.step('|-start|p1a: Gengar|Substitute')
    expect(hasSubstitute()).toBe(true)
    // The doll takes the hit, so it flashes.
    expect(playback.step('|-activate|p1a: Gengar|move: Substitute|[damage]').effect).toEqual({ kind: 'hit', side: 'p1' })
    expect(hasSubstitute()).toBe(true)
    playback.step('|-end|p1a: Gengar|Substitute')
    expect(hasSubstitute()).toBe(false)

    playback.step('|-start|p1a: Gengar|Substitute')
    playback.step('|switch|p1a: Gengar|Gengar, L58, M|75/100')
    expect(hasSubstitute()).toBe(false)
  })
})
