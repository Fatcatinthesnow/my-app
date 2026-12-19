import { Dex, type Pokemon } from '@pkmn/sim'

const GEN4 = Dex.forGen(4)
/** Pokémon Platinum's sprites, from PokéAPI's sprite collection (it has no art for Rotom's or Wormadam's other forms). */
const SPRITE_BASE = 'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-iv/platinum'
/** Cynthia's battle sprite from Pokémon Platinum (pret/pokeplatinum): five 80×80 frames on a green background. */
export const CYNTHIA_SPRITE_URL =
  'https://raw.githubusercontent.com/pret/pokeplatinum/main/res/trainers/classes/champion_cynthia/front.png'

/** The Gen 4 Substitute doll, from Pokémon Showdown's sprites (the same 80×80 canvas as PokéAPI's). */
const SUBSTITUTE_BASE = 'https://play.pokemonshowdown.com/sprites/substitutes'

export function spriteUrl(species: string, view: 'front' | 'back'): string {
  const { num } = GEN4.species.get(species)
  return view === 'front' ? `${SPRITE_BASE}/${num}.png` : `${SPRITE_BASE}/back/${num}.png`
}

export function substituteSpriteUrl(view: 'front' | 'back'): string {
  return view === 'front' ? `${SUBSTITUTE_BASE}/gen4/substitute.png` : `${SUBSTITUTE_BASE}/gen4-back/substitute.png`
}

/** The colors the games and Showdown use for each type. */
export const TYPE_COLORS: Record<string, string> = {
  Normal: '#a8a878',
  Fire: '#f08030',
  Water: '#6890f0',
  Electric: '#f8d030',
  Grass: '#78c850',
  Ice: '#98d8d8',
  Fighting: '#c03028',
  Poison: '#a040a0',
  Ground: '#e0c068',
  Flying: '#a890f0',
  Psychic: '#f85888',
  Bug: '#a8b820',
  Rock: '#b8a038',
  Ghost: '#705898',
  Dragon: '#7038f8',
  Dark: '#705848',
  Steel: '#b8b8d0',
}

export function speciesTypes(species: string): string[] {
  return GEN4.species.get(species).types
}

/** A move's type, including the type a Pokémon's Hidden Power has. */
export function moveType(moveId: string, pokemon?: Pokemon): string {
  if (moveId === 'hiddenpower' && pokemon) return pokemon.hpType
  return GEN4.moves.get(moveId).type
}

/** The type of a move named in a set; "Hidden Power Ice" is Ice. */
export function setMoveType(moveName: string): string {
  return moveName.startsWith('Hidden Power ') ? moveName.slice('Hidden Power '.length) : GEN4.moves.get(moveName).type
}

export function moveCategory(moveId: string): string {
  return GEN4.moves.get(moveId).category
}

export const STATUS_LABELS: Record<string, string> = {
  brn: 'BRN',
  par: 'PAR',
  slp: 'SLP',
  frz: 'FRZ',
  psn: 'PSN',
  tox: 'PSN',
}
