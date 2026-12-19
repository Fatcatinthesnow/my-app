import type { Pokemon as ShownPokemon } from '@pkmn/client'
import { useEffect, useRef } from 'react'
import type { CynthiaBattle } from '../../cynthia/battle'
import { moveCategory, moveType, spriteUrl, STATUS_LABELS, substituteSpriteUrl, TYPE_COLORS } from '../../cynthia/display'
import type { LogLine } from '../../cynthia/playback'
import { CynthiaPortrait } from './CynthiaPortrait'
import { useBattlePlayback, type ShownEffect } from './useBattlePlayback'

function HpBar({ pokemon, showNumbers }: { pokemon: ShownPokemon; showNumbers: boolean }) {
  const percent = pokemon.maxhp ? (pokemon.hp / pokemon.maxhp) * 100 : 0
  const color = percent > 50 ? 'high' : percent > 20 ? 'medium' : 'low'
  return (
    <div className="hp">
      <div className="hp-track" role="meter" aria-label="HP" aria-valuenow={Math.round(percent)} aria-valuemin={0} aria-valuemax={100}>
        <div className={`hp-fill ${color}`} style={{ width: `${percent}%` }} />
      </div>
      <span className="hp-text">{showNumbers ? `${pokemon.hp}/${pokemon.maxhp}` : `${Math.ceil(percent)}%`}</span>
    </div>
  )
}

function InfoBox({ pokemon, showNumbers }: { pokemon: ShownPokemon; showNumbers: boolean }) {
  const status = pokemon.status && STATUS_LABELS[pokemon.status]
  return (
    <div className="info-box">
      <div className="info-box-name">
        <span>{pokemon.speciesForme}</span>
        <span className="info-box-level">Lv.{pokemon.level}</span>
      </div>
      <HpBar pokemon={pokemon} showNumbers={showNumbers} />
      {status && <span className={`status-badge status-${pokemon.status}`}>{status}</span>}
    </div>
  )
}

/**
 * A Pokémon on the field, or its Substitute doll while it has one up. It slides in when sent
 * out, blinks when hit, and sinks out of view when it faints; a new `effect.id` restarts the
 * animation.
 */
function FieldSprite({ pokemon, view, effect }: { pokemon: ShownPokemon | null; view: 'front' | 'back'; effect: ShownEffect | null }) {
  if (!pokemon) return null
  const behindSubstitute = !!pokemon.volatiles.substitute
  return (
    <img
      key={`${pokemon.speciesForme}-${behindSubstitute ? 'substitute' : 'pokemon'}-${effect?.id ?? 0}`}
      className={`pokemon-sprite ${view === 'front' ? 'foe' : 'mine'} ${effect?.kind ?? ''}`}
      src={behindSubstitute ? substituteSpriteUrl(view) : spriteUrl(pokemon.speciesForme, view)}
      alt={behindSubstitute ? `${pokemon.speciesForme}’s substitute` : pokemon.speciesForme}
    />
  )
}

/** "Garchomp used **Earthquake**!" with the bold parts bold. */
function LogText({ text }: { text: string }) {
  return (
    <>
      {text.split('**').map((part, index) => (index % 2 === 1 ? <strong key={index}>{part}</strong> : part))}
    </>
  )
}

function BattleLog({ lines }: { lines: LogLine[] }) {
  const logRef = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const log = logRef.current
    if (log) log.scrollTop = log.scrollHeight
  }, [lines.length])

  return (
    <div className="battle-log" ref={logRef} aria-label="Battle log">
      {lines.map((line, index) =>
        line.kind === 'turn' ? (
          <h4 key={index} className="log-turn">
            {line.text}
          </h4>
        ) : (
          <p key={index} className="log-line">
            <LogText text={line.text} />
          </p>
        ),
      )}
    </div>
  )
}

interface BattleViewProps {
  game: CynthiaBattle
  /** True for a battle that just began, so its opening plays out; false when resuming after a reload. */
  animateStart: boolean
  onChoose: (choice: string) => void
  /** Offered after the battle ends when battles aren't limited to one a day. */
  onBattleAgain?: () => void
  /** Told when the result appears (after the last turn has played out) and when it goes away. */
  onResultShownChange?: (shown: boolean) => void
}

/** The battle: both Pokémon on the field, your moves and switches, and the battle text. */
export function BattleView({ game, animateStart, onChoose, onBattleAgain, onResultShownChange }: BattleViewProps) {
  const { battle } = game
  const playback = useBattlePlayback(game.protocol, animateStart)
  const effectOn = (side: 'p1' | 'p2') => (playback.effect?.side === side ? playback.effect : null)
  // A fainted Pokémon has already left the battle state, so keep drawing it while it sinks.
  const onField = (side: 'p1' | 'p2') => {
    const effect = effectOn(side)
    return playback.state[side].active[0] ?? (effect?.kind === 'faint' ? (effect.pokemon ?? null) : null)
  }
  const mine = onField('p1')
  const foe = onField('p2')
  const foeFainted = playback.state.p2.team.filter((pokemon) => pokemon.fainted).length

  // Moves and switches come from the simulator, which is already past the events still playing.
  const request = battle.p1.activeRequest
  const forceSwitch = !!request && 'forceSwitch' in request && !!request.forceSwitch
  const menu = request && 'active' in request ? request.active[0] : undefined
  const activeNow = battle.p1.active[0]
  const canAct = game.playerToMove && !playback.busy
  const resultShown = game.ended && !playback.busy

  useEffect(() => {
    onResultShownChange?.(resultShown)
  }, [onResultShownChange, resultShown])

  return (
    <section className="card battle" aria-label="Battle against Cynthia">
      <div className="battle-layout">
        <div className="battle-main">
          <div
            className={playback.busy ? 'battle-field skippable' : 'battle-field'}
            onClick={playback.busy ? playback.skip : undefined}
            title={playback.busy ? 'Click to skip ahead' : undefined}
          >
            <div className="foe-side">
              <div className="foe-trainer">
                <CynthiaPortrait size={56} />
                <span className="party-balls" aria-label={`Cynthia has ${6 - foeFainted} Pokémon left`}>
                  {Array.from({ length: 6 }, (_, index) => (
                    <span key={index} className={index < 6 - foeFainted ? 'party-ball' : 'party-ball fainted'} />
                  ))}
                </span>
              </div>
              {foe && <InfoBox pokemon={foe} showNumbers={false} />}
              <FieldSprite pokemon={foe} view="front" effect={effectOn('p2')} />
            </div>
            <div className="player-side">
              <FieldSprite pokemon={mine} view="back" effect={effectOn('p1')} />
              {mine && <InfoBox pokemon={mine} showNumbers />}
            </div>
          </div>

          <div className="message-box" aria-live="polite">
            {playback.message ? <LogText text={playback.message} /> : 'Cynthia would like to battle!'}
            {playback.busy && <span className="message-caret" aria-hidden="true">▼</span>}
          </div>

          {resultShown ? (
            <div className={game.playerWon ? 'battle-result win' : 'battle-result loss'}>
              <strong>{game.playerWon ? 'You beat Champion Cynthia!' : 'Cynthia won this time.'}</strong>
              {onBattleAgain ? (
                <button type="button" className="button button-primary" onClick={onBattleAgain}>
                  Battle again
                </button>
              ) : (
                <span>A new team arrives at midnight.</span>
              )}
            </div>
          ) : (
            <div className="battle-controls">
              {!canAct && !playback.busy && <p className="hint">Waiting for Cynthia…</p>}
              {canAct && !forceSwitch && menu && (
                <div className="move-grid" role="group" aria-label="Moves">
                  {menu.moves.map((move, index) => {
                    const type = moveType(move.id, activeNow)
                    return (
                      <button
                        key={move.id}
                        type="button"
                        className="move-button"
                        style={{ borderLeftColor: TYPE_COLORS[type] }}
                        disabled={!!move.disabled}
                        onClick={() => onChoose(`move ${index + 1}`)}
                      >
                        <span className="move-name">{move.move}</span>
                        <span className="move-meta">
                          {type !== '???' && `${type} · ${moveCategory(move.id)}`}
                          {move.maxpp ? ` · ${move.pp}/${move.maxpp} PP` : ''}
                        </span>
                      </button>
                    )
                  })}
                </div>
              )}
              {canAct && (
                <div className="switch-row" role="group" aria-label="Switch Pokémon">
                  <span className="switch-label">{forceSwitch ? 'Choose your next Pokémon' : 'Switch'}</span>
                  {battle.p1.pokemon.map((pokemon, index) =>
                    pokemon.isActive ? null : (
                      <button
                        key={pokemon.species.name}
                        type="button"
                        className="switch-button"
                        disabled={pokemon.fainted || (!forceSwitch && !!menu?.trapped)}
                        onClick={() => onChoose(`switch ${index + 1}`)}
                      >
                        <img className="pokemon-sprite tiny" src={spriteUrl(pokemon.species.name, 'front')} alt="" />
                        <span>{pokemon.species.name}</span>
                        <span className="muted">{pokemon.fainted ? 'Fainted' : `${Math.ceil((pokemon.hp / pokemon.maxhp) * 100)}%`}</span>
                      </button>
                    ),
                  )}
                </div>
              )}
            </div>
          )}
        </div>
        <BattleLog lines={playback.log} />
      </div>
    </section>
  )
}
