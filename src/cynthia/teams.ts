import { Dex, type PokemonSet, type StatsTable } from '@pkmn/sim'
import pool from './pool.json'

export const PLAYER_LEVEL = 58
/** One battle a day (the real game rule). Off for now so Vito can test battles back to back. */
export const ONE_BATTLE_PER_DAY = false
const GEN4 = Dex.forGen(4)

/** A choice in a Smogon set is either fixed or a list to pick from ("Leftovers / Life Orb"). */
type Option<T> = T | T[]

interface PoolSet {
  name: string
  format: string
  moves: Option<string>[]
  item?: Option<string>
  ability?: Option<string>
  nature?: Option<string>
  evs?: Option<Partial<StatsTable>>
  ivs?: Partial<StatsTable>
}

const POOL = pool as Record<string, PoolSet[]>

/** The Smogon set a Pokémon was given, ready for the simulator, plus where it came from. */
export interface TeamMember {
  set: PokemonSet
  /** "Choice Scarf (Ubers)": the Smogon set's name and format. */
  smogonSet: string
}

const FORMAT_NAMES: Record<string, string> = {
  ubers: 'Ubers',
  ou: 'OU',
  uu: 'UU',
  nu: 'NU',
  pu: 'PU',
  zu: 'ZU',
  anythinggoes: 'Anything Goes',
}

/** Same number every time for the same seed (mulberry32), so a day's team never changes. */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function hashText(text: string): number {
  let hash = 2166136261
  for (const char of text) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619)
  return hash >>> 0
}

/** "2026-10-13" in the player's own time zone, so the team changes at their midnight. */
export function dayKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function pick<T>(random: () => number, options: T[]): T {
  return options[Math.floor(random() * options.length)]
}

/** Picks one choice from each slot; paired choices (a nature and its EV spread) share an index. */
function resolveSet(species: string, poolSet: PoolSet, random: () => number): PokemonSet {
  const moves: string[] = []
  for (const slot of poolSet.moves) {
    const options = (Array.isArray(slot) ? slot : [slot]).filter((move) => !moves.includes(move))
    if (options.length > 0) moves.push(pick(random, options))
  }

  const natures = poolSet.nature === undefined ? ['Serious'] : [poolSet.nature].flat()
  const spreads = poolSet.evs === undefined ? [{}] : [poolSet.evs].flat()
  const paired = natures.length === spreads.length && natures.length > 1
  const natureIndex = Math.floor(random() * natures.length)
  const nature = natures[natureIndex]
  const evs = paired ? spreads[natureIndex] : pick(random, spreads)

  const abilities = poolSet.ability === undefined ? [GEN4.species.get(species).abilities[0]] : [poolSet.ability].flat()
  const items = poolSet.item === undefined ? [''] : [poolSet.item].flat()

  // In gen 4 a Hidden Power's type comes from the IVs, so give it the standard IVs for its type.
  let ivs = { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31, ...poolSet.ivs }
  const hiddenPower = moves.find((move) => move.startsWith('Hidden Power '))
  if (hiddenPower && !poolSet.ivs) ivs = { ...ivs, ...GEN4.types.get(hiddenPower.slice('Hidden Power '.length)).HPivs }

  return {
    name: species,
    species,
    item: pick(random, items),
    ability: pick(random, abilities),
    moves,
    nature,
    gender: '',
    evs: { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0, ...evs },
    ivs,
    level: PLAYER_LEVEL,
  }
}

/** Every Pokémon the daily team can draw from (fully evolved, gens 1–4, no legendaries or mythicals). */
export function poolSpecies(): string[] {
  return Object.keys(POOL)
}

/** Today's six: different species (one Rotom form at most), each with a random Smogon singles set. */
export function dailyTeam(day: string): TeamMember[] {
  const random = seededRandom(hashText(`solaris-cynthia-${day}`))
  const species = poolSpecies()
  const team: TeamMember[] = []
  const baseSpeciesTaken = new Set<string>()
  while (team.length < 6) {
    const name = pick(random, species)
    const baseSpecies = GEN4.species.get(name).baseSpecies
    if (baseSpeciesTaken.has(baseSpecies)) continue
    baseSpeciesTaken.add(baseSpecies)
    const poolSet = pick(random, POOL[name])
    team.push({ set: resolveSet(name, poolSet, random), smogonSet: `${poolSet.name} (${FORMAT_NAMES[poolSet.format]})` })
  }
  return team
}

const CYNTHIA_IVS = 30

function cynthiaMon(species: string, level: number, nature: string, ability: string, moves: string[], item = ''): PokemonSet {
  const ivs = { hp: CYNTHIA_IVS, atk: CYNTHIA_IVS, def: CYNTHIA_IVS, spa: CYNTHIA_IVS, spd: CYNTHIA_IVS, spe: CYNTHIA_IVS }
  const evs = { hp: 0, atk: 0, def: 0, spa: 0, spd: 0, spe: 0 }
  return { name: species, species, item, ability, moves, nature, gender: '', evs, ivs, level }
}

/**
 * Cynthia's Champion team in Pokémon Platinum, read from the game's own trainer data
 * (pret/pokeplatinum, res/trainers/data/champion_cynthia.json). Natures and abilities come from
 * the game's recipe: personality = (LCRNG seeded with iv_scale + level + species + trainer 267,
 * stepped 69 times for her trainer class) << 8 + 120; nature = personality % 25, and the ability
 * is the first one because the personality is always even. iv_scale 250 gives IVs of 30; trainer
 * Pokémon have no EVs.
 */
export const CYNTHIA_TEAM: PokemonSet[] = [
  cynthiaMon('Spiritomb', 58, 'Timid', 'Pressure', ['Dark Pulse', 'Psychic', 'Silver Wind', 'Shadow Ball']),
  cynthiaMon('Roserade', 58, 'Mild', 'Natural Cure', ['Energy Ball', 'Sludge Bomb', 'Toxic', 'Extrasensory']),
  cynthiaMon('Togekiss', 60, 'Hardy', 'Hustle', ['Air Slash', 'Aura Sphere', 'Water Pulse', 'Shock Wave']),
  cynthiaMon('Lucario', 60, 'Careful', 'Steadfast', ['Aura Sphere', 'Extreme Speed', 'Shadow Ball', 'Stone Edge']),
  cynthiaMon('Milotic', 58, 'Docile', 'Marvel Scale', ['Surf', 'Ice Beam', 'Mirror Coat', 'Dragon Pulse']),
  cynthiaMon('Garchomp', 62, 'Quirky', 'Sand Veil', ['Dragon Rush', 'Earthquake', 'Flamethrower', 'Giga Impact'], 'Sitrus Berry'),
]
