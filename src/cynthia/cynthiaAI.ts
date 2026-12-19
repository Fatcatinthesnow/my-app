import type { Battle, Pokemon, Side } from '@pkmn/sim'
import type { RestoreSlots } from './battle'
import { CYNTHIA_TEAM } from './teams'

/**
 * Cynthia's decisions, modeled on Pokémon Platinum's trainer AI (pret/pokeplatinum,
 * src/battle/trainer_ai/trainer_ai.c and battle_lib.c). Item use and replacements after a faint
 * follow the game's code exactly, including its quirks; switching and move choice follow the same
 * rules as the game's Basic, Evaluate Attack, and Expert scripts, simplified to the moves she has.
 */

const FULL_RESTORE_CHOICE = 'move Full Restore'
const FLINCH_MOVES = new Set(['airslash', 'dragonrush'])
const RECHARGE_MOVES = new Set(['gigaimpact'])

type Random = () => number

/** The game keeps several AI scores in one byte, so they wrap past 255. */
function byte(value: number): number {
  return Math.floor(value) & 0xff
}

/** Cynthia's party slot for a Pokémon (Showdown reorders the party as Pokémon switch). */
function partySlot(pokemon: Pokemon): number {
  return CYNTHIA_TEAM.findIndex((set) => set.species === pokemon.species.name)
}

function effectiveness(battle: Battle, moveType: string, defender: Pokemon): number {
  if (!battle.dex.getImmunity(moveType, defender)) return 0
  const ability = defender.getAbility().id
  if (moveType === 'Ground' && ability === 'levitate') return 0
  if (moveType === 'Fire' && ability === 'flashfire') return 0
  if (moveType === 'Water' && (ability === 'waterabsorb' || ability === 'dryskin')) return 0
  if (moveType === 'Electric' && (ability === 'voltabsorb' || ability === 'motordrive')) return 0
  const multiplier = 2 ** battle.dex.getEffectiveness(moveType, defender)
  if (ability === 'wonderguard' && multiplier <= 1) return 0
  return multiplier
}

/** Gen 4's damage before its random roll, critical hits, and type chart. */
function baseDamage(battle: Battle, attacker: Pokemon, defender: Pokemon, moveId: string): number {
  const move = battle.dex.moves.get(moveId)
  if (move.category === 'Status' || move.basePower <= 1) return 0
  const physical = move.category === 'Physical'
  const attack = attacker.getStat(physical ? 'atk' : 'spa', false, true)
  const defense = defender.getStat(physical ? 'def' : 'spd', false, true)
  const levelFactor = Math.floor((2 * attacker.level) / 5) + 2
  return Math.floor(Math.floor((levelFactor * move.basePower * attack) / defense) / 50) + 2
}

/** Expected damage with same-type bonus and type matchups (no random roll or crit). */
function estimatedDamage(battle: Battle, attacker: Pokemon, defender: Pokemon, moveId: string): number {
  const move = battle.dex.moves.get(moveId)
  const stab = attacker.hasType(move.type) ? 1.5 : 1
  return Math.floor(baseDamage(battle, attacker, defender, moveId) * stab * effectiveness(battle, move.type, defender))
}

function hasSuperEffectiveMove(battle: Battle, attacker: Pokemon, defender: Pokemon): boolean {
  return attacker.moveSlots.some(({ id }) => {
    const move = battle.dex.moves.get(id)
    return move.category !== 'Status' && effectiveness(battle, move.type, defender) > 1
  })
}

/** The move menu Showdown is offering, if this side is choosing a move (not a switch). */
function moveRequest(side: Side) {
  const request = side.activeRequest
  return request && 'active' in request ? request.active[0] : undefined
}

function bench(battle: Battle): Pokemon[] {
  return battle.p2.pokemon.filter((pokemon) => !pokemon.isActive && !pokemon.fainted)
}

function switchTo(battle: Battle, pokemon: Pokemon): string {
  return `switch ${battle.p2.pokemon.indexOf(pokemon) + 1}`
}

/** BattleSystem_TypeMatchupMultiplier: 40, doubled or halved per matchup; mono-types count once. */
function typeMatchupScore(battle: Battle, attackingType: string, defender: Pokemon): number {
  const [type1, type2 = type1] = defender.getTypes()
  let score = 40
  for (const defendingType of type1 === type2 ? [type1] : [type1, type2]) {
    if (!battle.dex.getImmunity(attackingType, defendingType)) score = 0
    else score = Math.floor((score * 10 * 2 ** battle.dex.getEffectiveness(attackingType, defendingType)) / 10)
  }
  return score
}

/**
 * BattleAI_PostKOSwitchIn. First, the benched Pokémon whose own types match up best against the
 * player's (a mono-type counts its type twice) and that has a super-effective move; failing that,
 * the one with the single hardest-hitting move. Both scores are kept in a byte, as in the game.
 */
export function pickReplacement(battle: Battle): Pokemon {
  const defender = battle.p1.active[0]
  const candidates = bench(battle).sort((a, b) => partySlot(a) - partySlot(b))
  const disregarded = new Set<Pokemon>()

  while (disregarded.size < candidates.length) {
    let best: Pokemon | null = null
    let bestScore = 0
    for (const pokemon of candidates) {
      if (disregarded.has(pokemon)) continue
      const [type1, type2 = type1] = pokemon.getTypes()
      const score = byte(typeMatchupScore(battle, type1, defender) + typeMatchupScore(battle, type2, defender))
      if (bestScore < score) {
        bestScore = score
        best = pokemon
      }
    }
    if (!best) break
    if (hasSuperEffectiveMove(battle, best, defender)) return best
    disregarded.add(best)
  }

  let picked = candidates[0]
  let bestScore = 0
  for (const pokemon of candidates) {
    for (const { id } of pokemon.moveSlots) {
      const move = battle.dex.moves.get(id)
      if (move.category === 'Status' || move.basePower <= 1) continue
      const stab = pokemon.hasType(move.type) ? 1.5 : 1
      const score = byte(byte(baseDamage(battle, pokemon, defender, id)) * stab * effectiveness(battle, move.type, defender))
      if (bestScore < score) {
        bestScore = score
        picked = pokemon
      }
    }
  }
  return picked
}

/** Slots TrainerAI_ShouldUseItem would let her use now: slot i opens once only 5 − i Pokémon remain. */
function usableRestoreSlots(battle: Battle, slots: RestoreSlots): number[] {
  const healthy = battle.p2.pokemon.filter((pokemon) => !pokemon.fainted).length
  return slots.flatMap((used, slot) => (!used && (slot === 0 || healthy <= slots.length - slot + 1) ? [slot] : []))
}

function shouldUseFullRestore(battle: Battle, slots: RestoreSlots): boolean {
  const active = battle.p2.active[0]
  if (active.volatiles.embargo) return false
  // Full Restore is a hidden move here, so a Choice lock (from Trick), Taunt, or Encore blocks it,
  // though in the game they don't stop items. These are rare, so she simply attacks instead.
  const restore = moveRequest(battle.p2)?.moves.find((move) => move.id === 'fullrestore')
  if (!restore || restore.disabled) return false
  return active.hp > 0 && active.hp < Math.floor(active.maxhp / 4) && usableRestoreSlots(battle, slots).length > 0
}

/**
 * Marks Full Restores as used. The game's loop doesn't stop after the first one, so every slot
 * open at the time is used up at once (with several Pokémon fainted, that can be all of them).
 */
export function consumeFullRestores(battle: Battle, slots: RestoreSlots) {
  for (const slot of usableRestoreSlots(battle, slots)) slots[slot] = true
}

/** A simplified TrainerAI_ShouldSwitch for Cynthia's team. Returns who to switch to, if anyone. */
function switchTarget(battle: Battle, random: Random): Pokemon | null {
  const menu = moveRequest(battle.p2)
  const active = battle.p2.active[0]
  const defender = battle.p1.active[0]
  const trapped = menu?.trapped || menu?.maybeTrapped
  if (trapped || bench(battle).length === 0) return null

  const perishCount = active.volatiles.perishsong?.duration
  if (perishCount === 1) return pickReplacement(battle)

  const damagingMoves = active.moveSlots.filter(({ id }) => battle.dex.moves.get(id).category !== 'Status')
  const canHurt = damagingMoves.some(({ id }) => effectiveness(battle, battle.dex.moves.get(id).type, defender) > 0)
  if (!canHurt) return pickReplacement(battle)

  const lastHit = active.attackedBy[active.attackedBy.length - 1]
  if (active.status === 'slp' && active.getAbility().id === 'naturalcure' && active.hp >= active.maxhp / 2 && lastHit) {
    if (random() < 0.5) return pickReplacement(battle)
  }

  // Each super-effective move has a 90% chance of keeping her in.
  for (const { id } of damagingMoves) {
    if (effectiveness(battle, battle.dex.moves.get(id).type, defender) > 1 && random() < 0.9) return null
  }
  const positiveBoosts = Object.values(active.boosts).reduce((total, stage) => total + Math.max(0, stage), 0)
  if (positiveBoosts >= 4 || !lastHit?.move) return null

  const lastMove = battle.dex.moves.get(lastHit.move)
  if (lastMove.category === 'Status') return null
  for (const [wanted, odds] of [
    [(multiplier: number) => multiplier === 0, 1 / 3],
    [(multiplier: number) => multiplier > 0 && multiplier < 1, 1 / 4],
  ] as const) {
    const match = bench(battle).find(
      (pokemon) => wanted(effectiveness(battle, lastMove.type, pokemon)) && hasSuperEffectiveMove(battle, pokemon, defender),
    )
    if (match && random() < odds) return match
  }
  return null
}

/** Scores each usable move like the Basic, Evaluate Attack, and Expert scripts, starting from 100. */
function chooseMove(battle: Battle, random: Random): string {
  const active = battle.p2.active[0]
  const defender = battle.p1.active[0]
  const options = (moveRequest(battle.p2)?.moves ?? [])
    .map((move, index) => ({ ...move, slot: index + 1 }))
    .filter((move) => !move.disabled && move.id !== 'fullrestore')
  if (options.length === 0) return 'move 1'

  const damages = options.map(({ id }) => estimatedDamage(battle, active, defender, id))
  const strongest = Math.max(...damages)
  const scores = options.map(({ id }, index) => {
    const move = battle.dex.moves.get(id)
    const damage = damages[index]
    let score = 100
    if (move.category === 'Status') {
      // Basic: never use a move that can't work.
      if (id === 'toxic') {
        const immune = defender.hasType(['Steel', 'Poison']) || defender.status || defender.volatiles.substitute
        if (immune || defender.side.sideConditions.safeguard) score -= 10
        else if (defender.hp < defender.maxhp / 2) score -= 1
      }
      if (id === 'mirrorcoat') {
        const hitBySpecial = active.attackedBy.some((hit) => hit.move && battle.dex.moves.get(hit.move).category === 'Special')
        score += hitBySpecial && active.hp > active.maxhp / 2 && random() < 0.5 ? 1 : -1
      }
      return score
    }
    if (damage === 0) return score - 10
    // Evaluate Attack: go for the KO; otherwise prefer the strongest move.
    if (damage >= defender.hp) score += move.priority > 0 ? 6 : 4
    else if (damage < strongest) score -= 1
    // Expert: recharge moves only to finish; flinching moves when faster.
    if (RECHARGE_MOVES.has(id) && damage < defender.hp) score -= 1
    if (FLINCH_MOVES.has(id) && active.getStat('spe') > defender.getStat('spe') && random() < 0.5) score += 1
    return score
  })

  const best = Math.max(...scores)
  const tied = options.filter((_, index) => scores[index] === best)
  return `move ${tied[Math.floor(random() * tied.length)].slot}`
}

/** Cynthia's choice for her current request, as a Showdown choice string. */
export function chooseCynthiaAction(battle: Battle, slots: RestoreSlots, random: Random): string {
  const request = battle.p2.activeRequest
  if (request?.forceSwitch) return switchTo(battle, pickReplacement(battle))
  const target = switchTarget(battle, random)
  if (target) return switchTo(battle, target)
  if (shouldUseFullRestore(battle, slots)) return FULL_RESTORE_CHOICE
  return chooseMove(battle, random)
}
