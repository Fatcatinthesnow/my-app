import { Battle, Dex, Teams, toID, type Pokemon, type PokemonSet } from '@pkmn/sim'
import { chooseCynthiaAction, consumeFullRestores } from './cynthiaAI'
import { CYNTHIA_TEAM } from './teams'

export const PLAYER_NAME = 'You'
export const FULL_RESTORE_MOVE = 'Full Restore'
/** Cynthia's 4 Full Restores, as item slots; true once used. */
export type RestoreSlots = boolean[]

/**
 * Showdown has no trainer items, so Cynthia's Full Restore is a hidden extra move on each of her
 * Pokémon: it goes before every move (like using an item) and heals fully, curing status and confusion.
 */
Dex.mod('gen4cynthia', {
  Scripts: { inherit: 'gen4', gen: 4 },
  Moves: {
    fullrestore: {
      num: -1,
      name: FULL_RESTORE_MOVE,
      accuracy: true,
      basePower: 0,
      category: 'Status',
      pp: 4,
      noPPBoosts: true,
      priority: 7,
      flags: {},
      target: 'self',
      type: '???',
      onHit(this: Battle, pokemon: Pokemon) {
        pokemon.cureStatus()
        pokemon.removeVolatile('confusion')
        this.heal(pokemon.maxhp, pokemon)
      },
    },
  },
})

const FORMAT_ID = 'gen4customgame'
/** A Gen 4 Custom Game (no clauses, as in the real game) running on the mod above. */
const FORMAT = { ...Dex.formats.get(FORMAT_ID), mod: 'gen4cynthia' }
const CYNTHIA_PACKED = Teams.pack(CYNTHIA_TEAM.map((set) => ({ ...set, moves: [...set.moves, FULL_RESTORE_MOVE] })))

export interface BattleChoice {
  side: 'p1' | 'p2'
  choice: string
}

/** Everything needed to rebuild a battle exactly: the simulator is deterministic for a seed. */
export interface SavedBattle {
  /** The simulator's random seed, four numbers joined by commas. */
  seed: string
  /** The player's team in the order they chose (their lead first). */
  team: PokemonSet[]
  choices: BattleChoice[]
}

/** A battle against Cynthia: the simulator, her AI, and a record of every choice made. */
export class CynthiaBattle {
  readonly battle: Battle
  readonly saved: SavedBattle
  readonly restoreSlots: RestoreSlots = [false, false, false, false]
  /** Showdown's protocol lines as the player sees them (exact HP for their own Pokémon only). */
  readonly protocol: string[] = []
  private logRead = 0

  private constructor(saved: SavedBattle) {
    this.saved = { ...saved, choices: [] }
    this.battle = new Battle({ formatid: toID(FORMAT_ID), format: FORMAT, seed: saved.seed as `${number},${string}` })
    this.battle.setPlayer('p1', { name: PLAYER_NAME, team: Teams.pack(saved.team) })
    this.battle.setPlayer('p2', { name: 'Cynthia', team: CYNTHIA_PACKED })
    this.readLog()
  }

  static start(team: PokemonSet[], seed: string): CynthiaBattle {
    return new CynthiaBattle({ seed, team, choices: [] })
  }

  /** Rebuilds a saved battle by replaying its choices. */
  static resume(saved: SavedBattle): CynthiaBattle {
    const game = new CynthiaBattle(saved)
    for (const { side, choice } of saved.choices) game.apply(side, choice)
    return game
  }

  get ended(): boolean {
    return this.battle.ended
  }

  get playerWon(): boolean {
    return this.battle.winner === PLAYER_NAME
  }

  /** True when the player has a decision to make (a move, or a switch after a faint). */
  get playerToMove(): boolean {
    const request = this.battle.p1.activeRequest
    return !this.ended && !!request && !request.wait && !this.battle.p1.isChoiceDone()
  }

  /** Plays the player's choice ("move 2", "switch 3"), then lets Cynthia answer. */
  choose(choice: string, random: () => number = Math.random) {
    this.apply('p1', choice)
    this.letCynthiaChoose(random)
  }

  /** Cynthia makes any decision she's waiting on (her move for the turn, or a replacement). */
  letCynthiaChoose(random: () => number = Math.random) {
    while (!this.ended && this.cynthiaToMove()) {
      this.apply('p2', chooseCynthiaAction(this.battle, this.restoreSlots, random))
    }
  }

  private cynthiaToMove(): boolean {
    const request = this.battle.p2.activeRequest
    return !!request && !request.wait && !this.battle.p2.isChoiceDone()
  }

  private apply(side: 'p1' | 'p2', choice: string) {
    // Which Full Restores get used depends on how many Pokémon she has left before the turn plays.
    const restoresBefore = this.restoreSlots.slice()
    if (side === 'p2' && choice === `move ${FULL_RESTORE_MOVE}`) consumeFullRestores(this.battle, this.restoreSlots)
    if (!this.battle.choose(side, choice)) {
      this.restoreSlots.splice(0, this.restoreSlots.length, ...restoresBefore)
      throw new Error(`Invalid choice for ${side}: ${choice}`)
    }
    this.saved.choices.push({ side, choice })
    this.readLog()
  }

  /** Copies new simulator output, keeping only the player's view of hidden details. */
  private readLog() {
    const { log } = this.battle
    while (this.logRead < log.length) {
      const line = log[this.logRead]
      if (line.startsWith('|split|')) {
        // A split is followed by a secret line (exact numbers) and a public one.
        const ownSide = line.slice('|split|'.length) === 'p1'
        this.protocol.push(ownSide ? log[this.logRead + 1] : log[this.logRead + 2])
        this.logRead += 3
      } else {
        this.protocol.push(line)
        this.logRead += 1
      }
    }
  }
}
