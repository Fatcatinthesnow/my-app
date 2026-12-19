import { setMoveType, speciesTypes, spriteUrl, TYPE_COLORS } from '../../cynthia/display'
import { CYNTHIA_TEAM, ONE_BATTLE_PER_DAY, PLAYER_LEVEL, type TeamMember } from '../../cynthia/teams'
import { CynthiaPortrait } from './CynthiaPortrait'

interface TeamPreviewProps {
  team: TeamMember[]
  lead: number
  onLeadChange: (index: number) => void
  onStart: () => void
}

export function TypeBadge({ type }: { type: string }) {
  return (
    <span className="type-badge" style={{ background: TYPE_COLORS[type] }}>
      {type}
    </span>
  )
}

/** Today's six with their Smogon sets, a lead picker, and Cynthia's team. */
export function TeamPreview({ team, lead, onLeadChange, onStart }: TeamPreviewProps) {
  return (
    <section className="card cynthia-preview" aria-labelledby="cynthia-title">
      <div className="cynthia-header">
        <CynthiaPortrait size={96} />
        <div>
          <h2 className="card-title" id="cynthia-title">
            Champion Cynthia
          </h2>
          <p className="cynthia-intro">
            Beat her Platinum team with today’s six random Pokémon (level {PLAYER_LEVEL}, Smogon sets).{' '}
            {ONE_BATTLE_PER_DAY ? 'You get one battle a day, and a new team at midnight.' : 'A new team arrives at midnight.'}
          </p>
        </div>
      </div>

      <h3 className="cynthia-subtitle">Today’s team · tap one to lead</h3>
      <ul className="team-grid">
        {team.map(({ set, smogonSet }, index) => (
          <li key={set.species}>
            <button
              type="button"
              className={index === lead ? 'team-card lead' : 'team-card'}
              aria-pressed={index === lead}
              onClick={() => onLeadChange(index)}
            >
              <span className="team-card-top">
                <img className="pokemon-sprite small" src={spriteUrl(set.species, 'front')} alt="" loading="lazy" />
                <span className="team-card-name">
                  {set.species}
                  {index === lead && <span className="lead-badge">Lead</span>}
                  <span className="type-row">
                    {speciesTypes(set.species).map((type) => (
                      <TypeBadge key={type} type={type} />
                    ))}
                  </span>
                </span>
              </span>
              <span className="team-card-details">
                {[set.item, set.ability, `${set.nature} nature`].filter(Boolean).join(' · ')}
              </span>
              <span className="team-card-moves">
                {set.moves.map((move) => (
                  <span key={move} className="move-chip" style={{ borderColor: TYPE_COLORS[setMoveType(move)] }}>
                    {move}
                  </span>
                ))}
              </span>
              <span className="team-card-set">{smogonSet}</span>
            </button>
          </li>
        ))}
      </ul>

      <h3 className="cynthia-subtitle">Cynthia’s team</h3>
      <ul className="foe-row" aria-label="Cynthia’s team">
        {CYNTHIA_TEAM.map((set) => (
          <li key={set.species} className="foe-row-member">
            <img className="pokemon-sprite small" src={spriteUrl(set.species, 'front')} alt="" loading="lazy" />
            <span>
              {set.species} <span className="muted">Lv. {set.level}</span>
            </span>
          </li>
        ))}
      </ul>

      <div className="cynthia-start">
        <button type="button" className="button button-primary" onClick={onStart}>
          Battle Cynthia
        </button>
        <span className="hint">
          {ONE_BATTLE_PER_DAY && 'Starting uses today’s battle. '}If you leave mid-battle, it’s saved.
        </span>
      </div>
    </section>
  )
}
