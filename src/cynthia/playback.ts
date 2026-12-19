import { Battle as ClientBattle, type Pokemon as ShownPokemon } from '@pkmn/client'
import { Generations } from '@pkmn/data'
import { Protocol } from '@pkmn/protocol'
import { Dex } from '@pkmn/sim'
import { LogFormatter } from '@pkmn/view'
import { FULL_RESTORE_MOVE } from './battle'

export interface LogLine {
  kind: 'turn' | 'text'
  text: string
}

export type Side = 'p1' | 'p2'

/** Something to animate on one side of the field. */
export interface Effect {
  kind: 'enter' | 'hit' | 'faint'
  side: Side
  /** For a faint: the Pokémon going down, which has already left the field in the battle state. */
  pokemon?: ShownPokemon
}

export interface PlaybackStep {
  lines: LogLine[]
  effect: Effect | null
}

function sideOf(pokemonId: unknown): Side {
  return String(pokemonId).startsWith('p1') ? 'p1' : 'p2'
}

/**
 * Plays Showdown's protocol one line at a time: it keeps the battle as the player has seen it so
 * far (for the field), turns each line into battle text, and says what to animate.
 */
export class BattlePlayback {
  // The formatter reads Pokémon data through @pkmn/data, which accepts the simulator's own Dex;
  // its types differ only on paper, and sharing it avoids bundling a second copy of the data.
  readonly state = new ClientBattle(new Generations(Dex as unknown as ConstructorParameters<typeof Generations>[0]))
  private formatter = new LogFormatter('p1', this.state)
  readonly log: LogLine[] = []

  step(line: string): PlaybackStep {
    const { args, kwArgs } = Protocol.parseBattleLine(line)
    const fainting = args[0] === 'faint' ? this.state[sideOf(args[1])].active[0] : null
    const isFullRestore = args[0] === 'move' && args[2] === FULL_RESTORE_MOVE
    const text = isFullRestore
      ? `Cynthia used a Full Restore on ${String(args[1]).replace(/^p2a: /, '')}!`
      : this.formatter.formatText(args, kwArgs)
    this.state.add(args, kwArgs)

    const lines: LogLine[] = []
    for (const raw of text.split('\n')) {
      // "||−187/225||83.1%||" hides exact HP behind a spoiler; show the percent, as the game shows a bar.
      const cleaned = raw.replace(/\|\|[^|]*\|\|([^|]*)\|\|/g, '$1').trim()
      if (!cleaned) continue
      const turn = /^== (Turn \d+) ==$/.exec(cleaned)
      lines.push(turn ? { kind: 'turn', text: turn[1] } : { kind: 'text', text: cleaned })
    }
    this.log.push(...lines)

    let effect: Effect | null = null
    if (args[0] === 'switch' || args[0] === 'drag' || args[0] === 'replace') effect = { kind: 'enter', side: sideOf(args[1]) }
    else if (args[0] === 'faint') effect = { kind: 'faint', side: sideOf(args[1]), pokemon: fainting ?? undefined }
    // Only damage from an attack flashes the sprite, not poison, weather, or Life Orb.
    else if (args[0] === '-damage' && !('from' in kwArgs)) effect = { kind: 'hit', side: sideOf(args[1]) }
    // An attack that hits a Substitute damages the doll instead, so the doll flashes.
    else if (args[0] === '-activate' && String(args[2]).endsWith('Substitute') && 'damage' in kwArgs) {
      effect = { kind: 'hit', side: sideOf(args[1]) }
    }
    return { lines, effect }
  }
}

/** All of a battle's text at once (used when nothing needs animating). */
export function battleText(protocol: string[]): LogLine[] {
  const playback = new BattlePlayback()
  for (const line of protocol) playback.step(line)
  return playback.log
}
