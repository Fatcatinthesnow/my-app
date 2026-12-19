import { describe, expect, it } from 'vitest'
import {
  ALL_OPPORTUNITIES,
  deadlineLabel,
  EMPTY_OPPORTUNITY,
  filterOpportunities,
  groupOpportunities,
  isRecentlyUpdated,
  readOpportunities,
  refreshStarters,
  sortByDeadline,
  STARTER_OPPORTUNITIES,
  updatedLabel,
  validateOpportunity,
  type Opportunity,
} from './internships'

const TODAY = '2026-10-22'

function entry(company: string, deadline: string | null, change: Partial<Opportunity> = {}): Opportunity {
  return { ...EMPTY_OPPORTUNITY, id: company, company, program: 'Program', deadline, status: 'not-applied', ...change }
}

describe('internship tracker', () => {
  it('lists open deadlines soonest first, then ones without a deadline, then closed ones', () => {
    const sorted = sortByDeadline(
      [entry('Closed long ago', '2026-09-01'), entry('Later', '2027-03-05'), entry('No date', null), entry('Soon', '2026-11-15'), entry('Just closed', '2026-10-18')],
      TODAY,
    )
    expect(sorted.map((opportunity) => opportunity.company)).toEqual(['Soon', 'Later', 'No date', 'Just closed', 'Closed long ago'])
  })

  it('says how long is left, or that it closed', () => {
    expect(deadlineLabel(entry('A', '2026-11-15'), TODAY)).toBe('Due Nov 15, 2026 · 24 days left')
    expect(deadlineLabel(entry('A', '2026-10-23'), TODAY)).toBe('Due Oct 23, 2026 · 1 day left')
    expect(deadlineLabel(entry('A', TODAY), TODAY)).toBe('Due today')
    expect(deadlineLabel(entry('A', '2026-10-18'), TODAY)).toBe('Closed Oct 18, 2026')
    expect(deadlineLabel(entry('A', null), TODAY)).toBe('No deadline yet')
  })

  it('filters by track, type, and graduation year together', () => {
    const list = [
      entry('Quant program for 2030', null, { track: 'quant', kind: 'exploratory', classYears: [2030] }),
      entry('SWE internship for both', null, { track: 'swe', kind: 'internship', classYears: [2029, 2030] }),
    ]
    expect(filterOpportunities(list, ALL_OPPORTUNITIES)).toHaveLength(2)
    expect(filterOpportunities(list, { ...ALL_OPPORTUNITIES, classYear: 2029 }).map((o) => o.company)).toEqual(['SWE internship for both'])
    expect(filterOpportunities(list, { track: 'quant', kind: 'internship', classYear: 'all' })).toHaveLength(0)
  })

  it('rejects entries without a company, program, or year, and links that aren’t https', () => {
    const valid = { ...EMPTY_OPPORTUNITY, company: 'Jane Street', program: 'FTTP' }
    expect(validateOpportunity(valid)).toBeNull()
    expect(validateOpportunity({ ...valid, company: '' })).toBe('Enter the company.')
    expect(validateOpportunity({ ...valid, program: '' })).toBe('Enter the program’s name.')
    expect(validateOpportunity({ ...valid, classYears: [] })).toBe('Pick at least one graduation year.')
    expect(validateOpportunity({ ...valid, url: 'janestreet.com' })).toMatch(/full web address/)
    expect(validateOpportunity({ ...valid, url: 'http://janestreet.com' })).toBe('Use an https:// link.')
  })

  it('starts from a valid starter list with unique ids and https links', () => {
    expect(STARTER_OPPORTUNITIES.length).toBeGreaterThan(20)
    expect(new Set(STARTER_OPPORTUNITIES.map((opportunity) => opportunity.id)).size).toBe(STARTER_OPPORTUNITIES.length)
    for (const opportunity of STARTER_OPPORTUNITIES) expect(validateOpportunity(opportunity)).toBeNull()
    for (const opportunity of STARTER_OPPORTUNITIES) expect(opportunity.notes).not.toMatch(/job-board|check it/i)
    expect(STARTER_OPPORTUNITIES.some((opportunity) => opportunity.track === 'swe' && opportunity.kind === 'exploratory')).toBe(true)
    for (const track of ['ib', 'actuarial'] as const) {
      for (const kind of ['exploratory', 'internship'] as const) {
        expect(STARTER_OPPORTUNITIES.some((opportunity) => opportunity.track === track && opportunity.kind === kind)).toBe(true)
      }
    }
  })

  it('keeps saved entries but drops damaged ones, and tells a new visitor apart from an emptied list', () => {
    expect(readOpportunities(null)).toBeNull()
    expect(readOpportunities([])).toEqual([])
    expect(readOpportunities([entry('Kept', null), { company: 'Broken' }])).toHaveLength(1)
  })
})

describe('grouping', () => {
  const list = [
    entry('jane street', '2026-10-25'),
    entry('Citadel', '2027-03-05'),
    entry('Jane Street', '2026-11-15'),
    entry('Five Rings', null),
    entry('NVIDIA', '2026-10-18'),
  ]

  it('splits by days left: this week, this month, later, no deadline, closed', () => {
    const groups = groupOpportunities(list, 'deadline', TODAY)
    expect(groups.map((group) => [group.label, group.opportunities.map((o) => o.company)])).toEqual([
      ['Due this week', ['jane street']],
      ['Due this month', ['Jane Street']],
      ['Later', ['Citadel']],
      ['No deadline yet', ['Five Rings']],
      ['Closed', ['NVIDIA']],
    ])
  })

  it('orders by status with the best first and not applied last, after rejected', () => {
    const withStatuses = [
      entry('Not applied', '2026-11-01'),
      entry('Rejected', null, { status: 'rejected' }),
      entry('Applied later', '2027-01-31', { status: 'applied' }),
      entry('Offer', null, { status: 'offer' }),
      entry('Applied sooner', '2026-11-15', { status: 'applied' }),
      entry('Interview', null, { status: 'interview' }),
    ]
    const groups = groupOpportunities(withStatuses, 'status', TODAY)
    expect(groups.map((group) => [group.label, group.opportunities.map((o) => o.company)])).toEqual([
      ['Offer', ['Offer']],
      ['Interview', ['Interview']],
      ['Applied', ['Applied sooner', 'Applied later']],
      ['Rejected', ['Rejected']],
      ['Not applied', ['Not applied']],
    ])
  })

  it('puts each firm in its own section, A to Z, soonest deadline first inside', () => {
    const groups = groupOpportunities(list, 'firm', TODAY)
    expect(groups.map((group) => group.label)).toEqual(['Citadel', 'Five Rings', 'jane street', 'NVIDIA'])
    expect(groups[2].opportunities.map((o) => o.deadline)).toEqual(['2026-10-25', '2026-11-15'])
  })
})

describe('keeping a saved list in step with the starter list', () => {
  const byId = (id: string) => STARTER_OPPORTUNITIES.find((opportunity) => opportunity.id === id)!
  const firstListIds = new Set(Array.from({ length: 25 }, (_, index) => `starter-${index + 1}`))

  it('gives a new tracker the whole starter list', () => {
    expect(refreshStarters(null, null, TODAY)).toEqual(STARTER_OPPORTUNITIES)
  })

  it('updates unedited entries, keeps edits and applications, drops retired ones, and adds new ones', () => {
    const fttp = byId('starter-1')
    const focus = byId('starter-2')
    const saved = [
      { ...fttp, notes: 'Old wording from a job board.', status: 'applied' as const },
      { ...focus, notes: 'My own note', edited: true },
      { ...entry('Jane Street', null), id: 'starter-4', program: 'SEE' },
      { ...entry('D. E. Shaw', null), id: 'starter-12', status: 'oa' as const },
      entry('My own', null),
    ]
    const refreshed = refreshStarters(saved, null, TODAY)
    expect(refreshed.slice(0, 4)).toEqual([
      { ...fttp, status: 'applied', updatedAt: TODAY },
      saved[1],
      saved[3],
      saved[4],
    ])
    expect(refreshed.slice(4)).toEqual(
      STARTER_OPPORTUNITIES.filter((opportunity) => !firstListIds.has(opportunity.id)).map((opportunity) => ({ ...opportunity, updatedAt: TODAY })),
    )
    expect(refreshed.slice(4).some((opportunity) => opportunity.track === 'ib')).toBe(true)
  })

  it('adds nothing once every starter entry has been offered', () => {
    const saved = [entry('My own', null)]
    expect(refreshStarters(saved, STARTER_OPPORTUNITIES.map((opportunity) => opportunity.id), TODAY)).toEqual(saved)
  })

  it('stamps an entry when its deadline is posted, and keeps the stamp on later visits', () => {
    const allIds = STARTER_OPPORTUNITIES.map((opportunity) => opportunity.id)
    const fttp = byId('starter-1')
    const firstVisit = refreshStarters([{ ...fttp, deadline: null }], allIds, '2026-11-01')
    expect(firstVisit[0].updatedAt).toBe('2026-11-01')
    const laterVisit = refreshStarters(firstVisit, allIds, '2026-11-05')
    expect(laterVisit[0].updatedAt).toBe('2026-11-01')
    expect(refreshStarters([fttp], allIds, '2026-11-05')[0].updatedAt).toBeUndefined()
  })
})

describe('marking recent updates', () => {
  it('marks an entry for two weeks after its update', () => {
    const updated = entry('A', null, { updatedAt: '2026-10-10' })
    expect(isRecentlyUpdated(updated, '2026-10-10')).toBe(true)
    expect(isRecentlyUpdated(updated, '2026-10-24')).toBe(true)
    expect(isRecentlyUpdated(updated, '2026-10-25')).toBe(false)
    expect(isRecentlyUpdated(entry('B', null), TODAY)).toBe(false)
    expect(updatedLabel(updated)).toBe('Updated Oct 10, 2026')
  })

  it('sorts by last updated: recent updates newest first, then the rest by deadline', () => {
    const groups = groupOpportunities(
      [
        entry('Never', '2026-11-01'),
        entry('Older update', null, { updatedAt: '2026-10-15' }),
        entry('Newest update', null, { updatedAt: '2026-10-21' }),
        entry('Stale update', '2026-12-01', { updatedAt: '2026-09-01' }),
      ],
      'updated',
      TODAY,
    )
    expect(groups.map((group) => [group.label, group.opportunities.map((opportunity) => opportunity.company)])).toEqual([
      ['Updated in the last 14 days', ['Newest update', 'Older update']],
      ['No recent updates', ['Never', 'Stale update']],
    ])
  })
})
