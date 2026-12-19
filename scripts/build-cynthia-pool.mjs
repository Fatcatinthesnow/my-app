// Builds src/cynthia/pool.json: Smogon's Diamond/Pearl singles sets for every fully evolved,
// non-legendary, non-mythical Pokémon from generations 1–4. Run with `npm run cynthia-pool`.
import { writeFileSync } from 'node:fs'
import { Dex } from '@pkmn/sim'

// Smogon's DP strategy dex sets (https://www.smogon.com/dex/dp/pokemon/), as collected by the pkmn project.
const SETS_URL = 'https://pkmn.github.io/smogon/data/sets/gen4.json'
/** Formats played one-on-one; doubles (VGC, Doubles OU), Little Cup, and fan-made CAP sets are left out. */
const SINGLES_FORMATS = new Set(['ubers', 'ou', 'uu', 'nu', 'pu', 'zu', 'anythinggoes'])
const EXCLUDED_TAGS = new Set(['Restricted Legendary', 'Sub-Legendary', 'Mythical'])

const response = await fetch(SETS_URL)
if (!response.ok) throw new Error(`Couldn't download Smogon sets: HTTP ${response.status}`)
const setsBySpecies = await response.json()

const dex = Dex.forGen(4)
const pool = {}
for (const [name, setsByFormat] of Object.entries(setsBySpecies)) {
  const species = dex.species.get(name)
  if (!species.exists || species.isNonstandard || species.num < 1 || species.num > 493) continue
  if (species.nfe || species.tags.some((tag) => EXCLUDED_TAGS.has(tag))) continue
  const sets = []
  for (const [format, named] of Object.entries(setsByFormat)) {
    if (!SINGLES_FORMATS.has(format)) continue
    for (const [setName, { moves, item, ability, nature, evs, ivs }] of Object.entries(named)) {
      sets.push({ name: setName, format, moves, item, ability, nature, evs, ivs })
    }
  }
  if (sets.length > 0) pool[species.name] = sets
}

writeFileSync(new URL('../src/cynthia/pool.json', import.meta.url), JSON.stringify(pool))
console.log(`Wrote ${Object.keys(pool).length} Pokémon with ${Object.values(pool).flat().length} sets.`)
