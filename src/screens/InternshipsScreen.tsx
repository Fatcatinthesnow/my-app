import { useEffect, useState } from 'react'
import { OpportunityForm } from '../components/OpportunityForm'
import { FilterSelect } from '../components/FilterSelect'
import {
  ALL_OPPORTUNITIES,
  dateKey,
  daysUntilDeadline,
  deadlineLabel,
  EMPTY_OPPORTUNITY,
  filterOpportunities,
  GRAD_YEARS,
  groupOpportunities,
  GROUPING_LABELS,
  isClosed,
  isRecentlyUpdated,
  KIND_LABELS,
  STATUS_LABELS,
  STATUSES,
  TRACK_LABELS,
  type ApplicationStatus,
  type GradYear,
  type Grouping,
  type Opportunity,
  type OpportunityKind,
  type OpportunityFilter,
  type OpportunityInput,
  type Track,
  updatedLabel,
} from '../quant/internships'
import { loadInternshipGrouping, loadOpportunities, saveInternshipGrouping, saveOpportunities } from '../storage'

/** Deadlines this close get a warning color. */
const SOON_DAYS = 7

function isDueSoon(opportunity: Opportunity, today: string): boolean {
  const daysLeft = daysUntilDeadline(opportunity, today)
  return daysLeft !== null && daysLeft >= 0 && daysLeft <= SOON_DAYS
}

function classYearsLabel(opportunity: Opportunity): string {
  return `Class of ${opportunity.classYears.join(' & ')}`
}

interface OpportunityRowProps {
  opportunity: Opportunity
  today: string
  onStatusChange: (status: ApplicationStatus) => void
  onEdit: () => void
  onRemove: () => void
}

function OpportunityRow({ opportunity, today, onStatusChange, onEdit, onRemove }: OpportunityRowProps) {
  const [confirmingRemove, setConfirmingRemove] = useState(false)
  const closed = isClosed(opportunity, today)
  const deadlineClass = closed ? 'opportunity-deadline closed' : isDueSoon(opportunity, today) ? 'opportunity-deadline soon' : 'opportunity-deadline'
  const name = `${opportunity.company} ${opportunity.program}`

  return (
    <li className={`opportunity status-${opportunity.status}${closed ? ' is-closed' : ''}`}>
      <div className="opportunity-main">
        <div className="opportunity-heading">
          <span className="opportunity-company">{opportunity.company}</span>
          {opportunity.url ? (
            <a className="opportunity-program" href={opportunity.url} target="_blank" rel="noreferrer">
              {opportunity.program} ↗
            </a>
          ) : (
            <span className="opportunity-program">{opportunity.program}</span>
          )}
        </div>
        <div className="opportunity-tags">
          <span className={`opportunity-tag track-${opportunity.track}`}>{TRACK_LABELS[opportunity.track]}</span>
          <span className="opportunity-tag">{KIND_LABELS[opportunity.kind]}</span>
          <span className="opportunity-tag">{classYearsLabel(opportunity)}</span>
          <span className={deadlineClass}>{deadlineLabel(opportunity, today)}</span>
          {isRecentlyUpdated(opportunity, today) && <span className="opportunity-tag updated">{updatedLabel(opportunity)}</span>}
        </div>
        {opportunity.notes && <p className="opportunity-notes">{opportunity.notes}</p>}
      </div>
      <div className="opportunity-actions">
        <select
          className="opportunity-status"
          aria-label={`Status for ${name}`}
          value={opportunity.status}
          onChange={(event) => onStatusChange(event.target.value as ApplicationStatus)}
        >
          {STATUSES.map((status) => (
            <option key={status} value={status}>
              {STATUS_LABELS[status]}
            </option>
          ))}
        </select>
        {confirmingRemove ? (
          <span className="opportunity-confirm">
            <button type="button" className="button button-danger" onClick={onRemove}>
              Remove
            </button>
            <button type="button" className="button button-secondary" onClick={() => setConfirmingRemove(false)}>
              Keep
            </button>
          </span>
        ) : (
          <span className="opportunity-confirm">
            <button type="button" className="button button-secondary" aria-label={`Edit ${name}`} onClick={onEdit}>
              Edit
            </button>
            <button
              type="button"
              className="button button-secondary"
              aria-label={`Remove ${name}`}
              onClick={() => setConfirmingRemove(true)}
            >
              Remove
            </button>
          </span>
        )}
      </div>
    </li>
  )
}

/** Internships (its own top tab): exploratory programs and internships to apply to, with each application's status. */
export function InternshipsScreen() {
  const [opportunities, setOpportunities] = useState(loadOpportunities)
  const [filter, setFilter] = useState<OpportunityFilter>(ALL_OPPORTUNITIES)
  const [grouping, setGrouping] = useState<Grouping>(loadInternshipGrouping)
  const [adding, setAdding] = useState(false)
  const [editingId, setEditingId] = useState<string | null>(null)
  const [statusMessage, setStatusMessage] = useState<string | null>(null)
  // Fixed when the screen opens, like the rest of the app's "today".
  const [today] = useState(() => dateKey(new Date()))

  useEffect(() => saveOpportunities(opportunities), [opportunities])
  useEffect(() => saveInternshipGrouping(grouping), [grouping])

  const groups = groupOpportunities(filterOpportunities(opportunities, filter), grouping, today)
  const appliedCount = opportunities.filter((opportunity) => opportunity.status !== 'not-applied').length
  const isFiltered = filter.track !== 'all' || filter.kind !== 'all' || filter.classYear !== 'all'

  function update(id: string, change: Partial<Opportunity>) {
    setOpportunities((previous) => previous.map((opportunity) => (opportunity.id === id ? { ...opportunity, ...change } : opportunity)))
  }

  function add(input: OpportunityInput) {
    setOpportunities((previous) => [...previous, { ...input, id: crypto.randomUUID(), status: 'not-applied' }])
    setAdding(false)
    setStatusMessage(`Added ${input.company} ${input.program}.`)
  }

  function remove(opportunity: Opportunity) {
    setOpportunities((previous) => previous.filter((entry) => entry.id !== opportunity.id))
    setStatusMessage(`Removed ${opportunity.company} ${opportunity.program}.`)
  }

  return (
    <div className="internships">
      <section className="card" aria-labelledby="internships-heading">
        <div className="card-header">
          <h2 id="internships-heading" className="card-title">
            Internships
          </h2>
          {!adding && (
            <button type="button" className="button button-primary" onClick={() => setAdding(true)}>
              Add a program
            </button>
          )}
        </div>
        <p className="hint">
          Exploratory programs and internships for the classes of 2029 and 2030. {opportunities.length} tracked,{' '}
          {appliedCount} applied or further.
        </p>
        {adding && (
          <OpportunityForm
            initial={EMPTY_OPPORTUNITY}
            idPrefix="new-opportunity"
            submitLabel="Add"
            onSubmit={add}
            onCancel={() => setAdding(false)}
          />
        )}
        {statusMessage && (
          <p className="hint" role="status">
            {statusMessage}
          </p>
        )}
      </section>

      <div className="quant-filters">
        <FilterSelect
          label="Group by"
          options={(Object.keys(GROUPING_LABELS) as Grouping[]).map((option) => ({ value: option, label: GROUPING_LABELS[option] }))}
          value={grouping}
          onChange={setGrouping}
        />
        <FilterSelect<Track | 'all'>
          label="Filter by track"
          options={[
            { value: 'all', label: 'All tracks' },
            ...(Object.keys(TRACK_LABELS) as Track[]).map((track) => ({ value: track, label: TRACK_LABELS[track] })),
          ]}
          value={filter.track}
          onChange={(track) => setFilter({ ...filter, track })}
        />
        <FilterSelect<OpportunityKind | 'all'>
          label="Filter by type"
          options={[
            { value: 'all', label: 'All types' },
            { value: 'exploratory', label: 'Exploratory programs' },
            { value: 'internship', label: 'Internships' },
          ]}
          value={filter.kind}
          onChange={(kind) => setFilter({ ...filter, kind })}
        />
        <FilterSelect<GradYear | 'all'>
          label="Filter by graduation year"
          options={[
            { value: 'all', label: 'All years' },
            ...GRAD_YEARS.map((year) => ({ value: year, label: `Class of ${year}` })),
          ]}
          value={filter.classYear}
          onChange={(classYear) => setFilter({ ...filter, classYear })}
        />
      </div>

      <section className="card opportunity-list-card" aria-label="Programs and internships">
        {groups.length === 0 ? (
          <p className="empty">
            {isFiltered ? 'Nothing matches these filters.' : 'Nothing tracked yet. Add a program above.'}
          </p>
        ) : (
          groups.map((group, index) => (
            // Ids come from the position, since a firm's name can have spaces.
            <section key={group.key} className="opportunity-group" aria-labelledby={`opportunity-group-${index}`}>
              <h3 id={`opportunity-group-${index}`} className="opportunity-group-title">
                {group.label} <span className="opportunity-group-count">· {group.opportunities.length}</span>
              </h3>
              <ul className="opportunity-list">
                {group.opportunities.map((opportunity) =>
                  editingId === opportunity.id ? (
                    <li key={opportunity.id} className="opportunity editing">
                      <OpportunityForm
                        initial={opportunity}
                        idPrefix={opportunity.id}
                        submitLabel="Save"
                        onSubmit={(input) => {
                          update(opportunity.id, { ...input, edited: true })
                          setEditingId(null)
                          setStatusMessage(`Saved ${input.company} ${input.program}.`)
                        }}
                        onCancel={() => setEditingId(null)}
                      />
                    </li>
                  ) : (
                    <OpportunityRow
                      key={opportunity.id}
                      opportunity={opportunity}
                      today={today}
                      onStatusChange={(status) => update(opportunity.id, { status })}
                      onEdit={() => setEditingId(opportunity.id)}
                      onRemove={() => remove(opportunity)}
                    />
                  ),
                )}
              </ul>
            </section>
          ))
        )}
      </section>
    </div>
  )
}
