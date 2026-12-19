/** Programs and internships to apply to: exploratory programs and early internships in Quant, SWE, IB, and actuarial. */

export type Track = 'quant' | 'swe' | 'ib' | 'actuarial'
export type OpportunityKind = 'exploratory' | 'internship'
/** Expected graduation years Vito is tracking (first-years are the class of 2030 in 2026–27). */
export type GradYear = 2029 | 2030
export type ApplicationStatus = 'not-applied' | 'applied' | 'oa' | 'interview' | 'offer' | 'rejected'

export interface Opportunity {
  id: string
  company: string
  program: string
  track: Track
  kind: OpportunityKind
  classYears: GradYear[]
  /** The application deadline as "YYYY-MM-DD", or null if it isn't known. */
  deadline: string | null
  url: string
  status: ApplicationStatus
  notes: string
  /** Set once Vito edits an entry, so later fixes to the starter list never overwrite his changes. */
  edited?: boolean
  /** The day ("YYYY-MM-DD") the starter list last brought new info for this entry, or added it. */
  updatedAt?: string
}

export type OpportunityInput = Omit<Opportunity, 'id' | 'status' | 'edited' | 'updatedAt'>

export const GRAD_YEARS: GradYear[] = [2029, 2030]

export const TRACK_LABELS: Record<Track, string> = { quant: 'Quant', swe: 'SWE', ib: 'IB', actuarial: 'Actuarial' }

export const KIND_LABELS: Record<OpportunityKind, string> = { exploratory: 'Exploratory', internship: 'Internship' }

export const STATUS_LABELS: Record<ApplicationStatus, string> = {
  'not-applied': 'Not applied',
  applied: 'Applied',
  oa: 'Online assessment',
  interview: 'Interview',
  offer: 'Offer',
  rejected: 'Rejected',
}

export const STATUSES = Object.keys(STATUS_LABELS) as ApplicationStatus[]

/** A blank form, for both graduation years. */
export const EMPTY_OPPORTUNITY: OpportunityInput = {
  company: '',
  program: '',
  track: 'quant',
  kind: 'exploratory',
  classYears: [...GRAD_YEARS],
  deadline: null,
  url: '',
  notes: '',
}

export const MAX_COMPANY_LENGTH = 60
export const MAX_PROGRAM_LENGTH = 80
export const MAX_NOTES_LENGTH = 300

interface StarterEntry extends OpportunityInput {
  /** Fixed, so removing an entry never renames the others in saved lists. */
  id: string
}

/**
 * The starter list, checked against each firm's own site on 2026-10-22 (Vito asked for certain
 * postings): a deadline appears only when the firm states it, and notes say only what the firm's
 * page says. Firms that post no dates show "No deadline yet". Investment banking (added the same
 * day) includes only programs open to all students, as Vito chose. IB recruits junior-summer
 * (2028) analysts during sophomore year, so those count as early internships for the class of 2029.
 */
const STARTER_ENTRIES: StarterEntry[] = [
  {
    id: 'starter-1',
    company: 'Jane Street',
    program: 'FTTP (First-Year Trading and Technology Program)',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2030],
    deadline: '2027-01-31',
    url: 'https://www.janestreet.com/join-jane-street/programs-and-events/fttp/',
    notes: 'For first-years. New York, March 21–25, 2027; apply by January 31, 2027 at 11:59pm EST.',
  },
  {
    id: 'starter-2',
    company: 'Jane Street',
    program: 'FOCUS',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2030],
    deadline: '2026-11-15',
    url: 'https://www.janestreet.com/join-jane-street/programs-and-events/focus/',
    notes:
      'For first-years from groups with barriers to advanced STEM access. New York, January 11–14, 2027; apply by November 15, 2026 at 11:59pm EST.',
  },
  {
    id: 'starter-3',
    company: 'Jane Street',
    program: 'Bridge',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029],
    deadline: '2027-01-03',
    url: 'https://www.janestreet.com/join-jane-street/programs-and-events/bridge/',
    notes:
      'For first- and second-years graduating in 2029. The New York session (November 12–14, 2026) closed September 27; the London session (April 1–3, 2027) takes applications until January 3, 2027.',
  },
  {
    id: 'starter-5',
    company: 'Citadel',
    program: 'Discover Citadel',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029, 2030],
    deadline: '2027-03-05',
    url: 'https://www.citadel.com/careers/programs-and-events/discover-citadel/',
    notes:
      'Two days in person in New York in early April 2027, with Citadel Securities. For first- and second-years graduating December 2028 to June 2030; selected attendees hear by March 12, 2027.',
  },
  {
    id: 'starter-7',
    company: 'IMC Trading',
    program: 'Launchpad',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.imc.com/us/careers/students-graduates/programs/launchpad',
    notes: 'Two days in Chicago for second-year students interested in software engineering or quantitative trading. No dates posted.',
  },
  {
    id: 'starter-8',
    company: 'Two Sigma',
    program: 'New Seekers Summit',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029, 2030],
    deadline: null,
    url: 'https://www.twosigma.com/new-seekers-summit/',
    notes:
      'For first- and second-year undergraduates: quant research talks and seminars, networking, and interview prep with Two Sigma’s researchers. No dates posted.',
  },
  {
    id: 'starter-9',
    company: 'Optiver',
    program: 'FutureFocus',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.optiver.com/join-us/students/programs/futurefocus/',
    notes:
      'For first- and second-years with STEM skills. The only open sessions are outside the US: FutureFocus Quants 2027 in Amsterdam (for students graduating in 2029) and two in Mumbai.',
  },
  {
    id: 'starter-26',
    company: 'Hudson River Trading',
    program: 'Inside HRT',
    track: 'quant',
    kind: 'exploratory',
    classYears: [2029, 2030],
    deadline: null,
    url: 'https://www.hudsonrivertrading.com/student-opportunities/',
    notes:
      'Three days in New York in the spring for first- and second-year students in CS, math, or another STEM field. Applications open later; the page has an Express Interest form.',
  },
  {
    id: 'starter-10',
    company: 'Hudson River Trading',
    program: 'WiTTI (Women in Trading & Technology Internship)',
    track: 'quant',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://www.hudsonrivertrading.com/student-opportunities/',
    notes: 'A 2–4 week internship in New York in January 2027 for second-year students from underrepresented backgrounds in tech and finance.',
  },
  {
    id: 'starter-13',
    company: 'Five Rings',
    program: 'LINK Software Development Intensive',
    track: 'swe',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://job-boards.greenhouse.io/fiveringsllc/jobs/5394515008',
    notes: 'For sophomores. One week in New York: January 4–8, January 11–15, or August 9–13, 2027. $2,000 stipend.',
  },
  {
    id: 'starter-16',
    company: 'Microsoft',
    program: 'Explore',
    track: 'swe',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://apply.careers.microsoft.com/careers/job/1970393556925816',
    notes:
      'For second-years in a 4-year degree who have taken intro CS and a semester of calculus. Redmond, 3 days a week in the office. Applications are taken in the first week of each month, October to December 2026.',
  },
  {
    id: 'starter-17',
    company: 'NVIDIA',
    program: 'Ignite',
    track: 'swe',
    kind: 'internship',
    classYears: [2029, 2030],
    deadline: null,
    url: 'https://www.nvidia.com/en-us/about-nvidia/careers/university-recruiting/',
    notes: 'A 12-week summer pre-internship for current freshmen and sophomores. The 2027 application posting has been taken down.',
  },
  {
    id: 'starter-19',
    company: 'Capital One',
    program: 'Technology Early Internship Program (TEIP)',
    track: 'swe',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://www.capitalonecareers.com/early-internships-program',
    notes: 'For second-year undergraduates: 10 weeks in person in McLean, VA (June to August), with corporate housing. No deadline posted.',
  },
  {
    id: 'starter-20',
    company: 'LinkedIn',
    program: 'First Play',
    track: 'swe',
    kind: 'internship',
    classYears: [2029, 2030],
    deadline: null,
    url: 'https://careers.linkedin.com/pathways-programs/internships/Technical/first-play',
    notes:
      '12 weeks in Mountain View (hybrid) for CS students who have finished their first or second year, graduating December 2027 or later. Summer 2026 is closed; 2027 isn’t posted yet.',
  },
  {
    id: 'starter-21',
    company: 'Salesforce',
    program: 'Futureforce Tech Launchpad',
    track: 'swe',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://info.codepath.org/futureforce-tech-launchpad',
    notes:
      'For CS or computer engineering majors finishing sophomore year. The last cohort ran 10 weeks at Salesforce HQ in San Francisco (June 1 – August 7, 2026), with applications due February 22, 2026. The 2027 cohort isn’t posted yet.',
  },
  {
    id: 'starter-22',
    company: 'JPMorganChase',
    program: 'Fellowship Program',
    track: 'swe',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.jpmorganchase.com/careers/explore-opportunities/programs/jpmcfellowship',
    notes: 'A five-week paid, full-time summer fellowship for sophomores in select JPMorganChase offices. No dates posted.',
  },
  {
    id: 'starter-25',
    company: 'Uber',
    program: 'Career Prep',
    track: 'swe',
    kind: 'exploratory',
    classYears: [2029, 2030],
    deadline: null,
    url: 'https://jobs.uber.com/en/teams/emerging-talent/careerprep/',
    notes: 'An unpaid, virtual fellowship for undergraduate engineering students, in cohorts of 50.',
  },
  {
    id: 'starter-ib-1',
    company: 'Goldman Sachs',
    program: 'Possibilities Series',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2030],
    deadline: null,
    url: 'https://www.goldmansachs.com/careers/students/programs-and-internships/americas/possibilities-series',
    notes: 'For first-years at U.S. colleges. The page still shows the spring 2026 session (for the class of 2029); the next one isn’t posted yet.',
  },
  {
    id: 'starter-ib-3',
    company: 'Goldman Sachs',
    program: 'Emerging Leaders Series',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.goldmansachs.com/careers/students/programs-and-internships/americas/emerging-leaders-series',
    notes:
      'Applications are closed. For second-years graduating December 2028 to June 2029; runs fall 2026 to spring 2027 in New York, Dallas, or Salt Lake City, by business track.',
  },
  {
    id: 'starter-ib-4',
    company: 'Morgan Stanley',
    program: 'Early Insights Program',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://morganstanley.tal.net/vx/candidate/so/pm/1/pl/2/opp/22166',
    notes: 'Two virtual sessions, November 2 and 5 at 5:30pm ET, for second-years graduating December 2028 to June 2029. Register on the posting.',
  },
  {
    id: 'starter-ib-5',
    company: 'Citi',
    program: 'Early ID',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://jobs.citi.com/earlycareers-programs-preinternships',
    notes:
      'A 3-week virtual mentorship program for US sophomores (2–3 hours a day) with interview prep for Summer Analyst roles. Applications open in November (December start) and February (March start).',
  },
  {
    id: 'starter-ib-7',
    company: 'Guggenheim',
    program: 'Sophomore FOCUS',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.guggenheimsecurities.com/careers',
    notes:
      'For sophomores who have shown resilience and excellence under challenging circumstances. Finishing it makes you eligible for an interview the following summer. No dates posted.',
  },
  {
    id: 'starter-ib-16',
    company: 'Moelis',
    program: 'Leadership Development Program',
    track: 'ib',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.moelis.com/careers/explore-opportunities/',
    notes: 'For college sophomores exploring a career in finance; includes a chance to interview for the US Summer Analyst program.',
  },
  {
    id: 'starter-ib-11',
    company: 'Evercore',
    program: 'Summer Analyst (summer 2028)',
    track: 'ib',
    kind: 'internship',
    classYears: [2029],
    deadline: '2026-11-15',
    url: 'https://evercore.tal.net/candidate/jobboard/vacancy/2/adv/',
    notes:
      'The 2028 summer analyst programs (M&A in New York, Chicago, Houston, Menlo Park, and more, plus capital markets, restructuring, and private capital) are all due November 15, 2026.',
  },
  {
    id: 'starter-ib-12',
    company: 'Goldman Sachs',
    program: 'Summer Analyst (summer 2028)',
    track: 'ib',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://www.goldmansachs.com/careers/students/programs-and-internships',
    notes: 'The programs page lists the 2027 Summer Analyst Program; the 2028 one, for students graduating in 2029, isn’t posted yet.',
  },
  {
    id: 'starter-ib-14',
    company: 'Moelis',
    program: 'US Summer Analyst (summer 2028)',
    track: 'ib',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://www.moelis.com/careers/explore-opportunities/',
    notes: 'A 10-week summer internship. Moelis says applications typically open in December of sophomore year.',
  },
  {
    id: 'starter-ib-15',
    company: 'Harris Williams',
    program: 'Summer Analyst (summer 2028)',
    track: 'ib',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://www.harriswilliams.com/careers/summer-analyst',
    notes: 'For US students who will be rising seniors in summer 2028. Harris Williams lists the application window as October 2026 to January 2027.',
  },
  // Actuarial (added 2026-10-25, Vito's request), checked against each firm's own site that day:
  // only programs first- or second-years can apply to. Transamerica's and Prudential's summer 2027
  // postings had been taken down, and Americo's and Milliman's class-year rules appeared only on
  // job boards, so they were left out.
  {
    id: 'starter-act-1',
    company: 'Aon',
    program: 'Actuarial Career Discovery Sophomore Mentor Program',
    track: 'actuarial',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://jobs.aon.com/jobs/105089',
    notes:
      'Virtual, February to April 2027: sophomores graduating December 2028 to June 2029 (GPA 3.0+) are paired with an Aon actuary. Applications are due in November 2026 (no exact day posted). Selected mentees can be fast-tracked to a final-round interview for Summer 2028 actuarial internships.',
  },
  {
    id: 'starter-act-2',
    company: 'The Hartford',
    program: 'Freshman Experience Program',
    track: 'actuarial',
    kind: 'exploratory',
    classYears: [2030],
    deadline: null,
    url: 'https://www.thehartford.com/careers/freshman-experience-program',
    notes:
      'A full-day program over winter break for freshmen interested in fields including actuarial science. Posted on The Hartford’s career site from September through mid-December (search “Freshman Experience”). Unpaid, and travel isn’t covered.',
  },
  {
    id: 'starter-act-3',
    company: 'The Hartford',
    program: 'Early Immersion Program',
    track: 'actuarial',
    kind: 'exploratory',
    classYears: [2029],
    deadline: null,
    url: 'https://www.thehartford.com/careers/early-career',
    notes: 'A two-day program for sophomores with workshops, case studies, and networking across The Hartford’s fields, including actuarial. No dates posted.',
  },
  {
    id: 'starter-act-4',
    company: 'New York Life',
    program: '2027 Actuarial Summer Internship Program',
    track: 'actuarial',
    kind: 'internship',
    classYears: [2029],
    deadline: null,
    url: 'https://careers.newyorklife.com/careers/job/43396087',
    notes:
      'For rising juniors or seniors, so sophomores now. 12 weeks, May 25 to August 12, 2027, hybrid in New York, $29–$34/hour; an SOA exam is preferred, not required. Applications are reviewed on a rolling basis.',
  },
]

export const STARTER_OPPORTUNITIES: Opportunity[] = STARTER_ENTRIES.map((entry) => ({ ...entry, status: 'not-applied' }))

/**
 * Starter entries dropped on 2026-10-22 because the firm's own site didn't back them up (or, for
 * Jane Street SEE, had no US session). Saved copies go away unless Vito applied or edited them.
 */
const RETIRED_STARTER_IDS = new Set([
  'starter-4', // Jane Street SEE
  'starter-6', // SIG Discovery
  'starter-11', // Jump Campus Jump Early Access
  'starter-12', // D. E. Shaw Nexus
  'starter-14', // Optiver Quant Trader Intern
  'starter-15', // Two Sigma First-Year SWE Internship
  'starter-18', // Duolingo Thrive
  'starter-23', // Palantir Launch
  'starter-24', // Walmart Sophomore Summit
  'starter-ib-2', // Goldman Sachs Undergraduate Virtual Insight Series
  'starter-ib-6', // Barclays Discovery
  'starter-ib-8', // Jefferies Insight Day
  'starter-ib-9', // Evercore Sophomore Programs
  'starter-ib-10', // Bank of America Sophomore Summer Analyst
  'starter-ib-13', // Morgan Stanley IB Summer Analyst
])

/** The first starter list (2026-10-22), offered to anyone who opened the tracker before offers were recorded. */
const FIRST_LIST_IDS = Array.from({ length: 25 }, (_, index) => `starter-${index + 1}`)

/** Whether two entries say the same thing about a program (ignoring Vito's status). */
function sameInfo(a: Opportunity, b: Opportunity): boolean {
  return (
    a.company === b.company &&
    a.program === b.program &&
    a.track === b.track &&
    a.kind === b.kind &&
    a.classYears.join() === b.classYears.join() &&
    a.deadline === b.deadline &&
    a.url === b.url &&
    a.notes === b.notes
  )
}

/**
 * Brings a saved list up to date with the starter list: unedited starter entries take the latest
 * wording (keeping their status), retired ones disappear unless Vito applied, and entries never
 * offered before are added once, so removing one keeps it gone. Entries whose info changed, and
 * new ones, are stamped with `today` as their update day; a first visit stamps nothing.
 * `offeredIds` is null for a tracker saved before offers were recorded.
 */
export function refreshStarters(saved: Opportunity[] | null, offeredIds: string[] | null, today: string): Opportunity[] {
  if (saved === null) return STARTER_OPPORTUNITIES
  const latestById = new Map(STARTER_OPPORTUNITIES.map((entry) => [entry.id, entry]))
  const refreshed = saved.flatMap((entry) => {
    if (entry.edited) return [entry]
    if (RETIRED_STARTER_IDS.has(entry.id)) return entry.status === 'not-applied' ? [] : [entry]
    const latest = latestById.get(entry.id)
    if (!latest) return [entry]
    const updatedAt = sameInfo(entry, latest) ? entry.updatedAt : today
    return [{ ...latest, status: entry.status, ...(updatedAt && { updatedAt }) }]
  })
  // Already in the list counts as offered too, so nothing is ever added twice.
  const offered = new Set([...(offeredIds ?? FIRST_LIST_IDS), ...saved.map((entry) => entry.id)])
  const added = STARTER_OPPORTUNITIES.filter((entry) => !offered.has(entry.id)).map((entry) => ({ ...entry, updatedAt: today }))
  return [...refreshed, ...added]
}

/** How long an update stays marked on the list. */
export const RECENT_UPDATE_DAYS = 14

export function isRecentlyUpdated(opportunity: Opportunity, today: string): boolean {
  if (!opportunity.updatedAt) return false
  const daysAgo = daysBetween(opportunity.updatedAt, today)
  return daysAgo >= 0 && daysAgo <= RECENT_UPDATE_DAYS
}

/** "Updated Nov 18, 2026", for an entry that has an update day. */
export function updatedLabel(opportunity: Opportunity): string | null {
  return opportunity.updatedAt ? `Updated ${formatDate(opportunity.updatedAt)}` : null
}

/** Today's date as "YYYY-MM-DD" in local time, the same form as a deadline. */
export function dateKey(date: Date): string {
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${date.getFullYear()}-${month}-${day}`
}

function daysBetween(fromKey: string, toKey: string): number {
  const toUtc = (key: string) => {
    const [year, month, day] = key.split('-').map(Number)
    return Date.UTC(year, month - 1, day)
  }
  return Math.round((toUtc(toKey) - toUtc(fromKey)) / 86_400_000)
}

export function isClosed(opportunity: Opportunity, today: string): boolean {
  return opportunity.deadline !== null && opportunity.deadline < today
}

/** Days until the deadline (negative once it has passed), or null if there isn't one. */
export function daysUntilDeadline(opportunity: Opportunity, today: string): number | null {
  return opportunity.deadline === null ? null : daysBetween(today, opportunity.deadline)
}

function formatDate(key: string): string {
  const [year, month, day] = key.split('-').map(Number)
  return new Date(year, month - 1, day).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
}

/** "Due Nov 15, 2026 · 24 days left", "Due today", "Closed Oct 18, 2026", or "No deadline yet". */
export function deadlineLabel(opportunity: Opportunity, today: string): string {
  const { deadline } = opportunity
  const daysLeft = daysUntilDeadline(opportunity, today)
  if (deadline === null || daysLeft === null) return 'No deadline yet'
  if (daysLeft < 0) return `Closed ${formatDate(deadline)}`
  if (daysLeft === 0) return 'Due today'
  return `Due ${formatDate(deadline)} · ${daysLeft} ${daysLeft === 1 ? 'day' : 'days'} left`
}

/** Open deadlines soonest first, then ones with no deadline (by company), then closed ones (latest first). */
export function sortByDeadline(opportunities: Opportunity[], today: string): Opportunity[] {
  const group = (opportunity: Opportunity) => (opportunity.deadline === null ? 1 : isClosed(opportunity, today) ? 2 : 0)
  return [...opportunities].sort((a, b) => {
    const byGroup = group(a) - group(b)
    if (byGroup !== 0) return byGroup
    if (a.deadline !== null && b.deadline !== null && a.deadline !== b.deadline) {
      return group(a) === 2 ? b.deadline.localeCompare(a.deadline) : a.deadline.localeCompare(b.deadline)
    }
    return a.company.localeCompare(b.company) || a.program.localeCompare(b.program)
  })
}

export type Grouping = 'deadline' | 'firm' | 'status' | 'updated'

export const GROUPING_LABELS: Record<Grouping, string> = {
  deadline: 'By deadline',
  firm: 'By firm',
  status: 'By status',
  updated: 'By last updated',
}

/** Best outcome first; not applied comes last, after rejected (Vito's order). */
const STATUS_ORDER: ApplicationStatus[] = ['offer', 'interview', 'oa', 'applied', 'rejected', 'not-applied']

export interface OpportunityGroup {
  key: string
  label: string
  opportunities: Opportunity[]
}

/** Deadline sections, in order; an entry goes in the first one that fits. */
const DEADLINE_SECTIONS: { key: string; label: string; fits: (daysLeft: number | null) => boolean }[] = [
  { key: 'week', label: 'Due this week', fits: (daysLeft) => daysLeft !== null && daysLeft >= 0 && daysLeft <= 7 },
  { key: 'month', label: 'Due this month', fits: (daysLeft) => daysLeft !== null && daysLeft >= 0 && daysLeft <= 30 },
  { key: 'later', label: 'Later', fits: (daysLeft) => daysLeft !== null && daysLeft > 30 },
  { key: 'none', label: 'No deadline yet', fits: (daysLeft) => daysLeft === null },
  { key: 'closed', label: 'Closed', fits: () => true },
]

/**
 * Sections for the list: by how many days are left (this week ≤ 7, this month ≤ 30), by
 * application status (best first), or one per firm from A to Z. Inside each, the soonest deadline
 * comes first. Empty sections are left out.
 */
export function groupOpportunities(opportunities: Opportunity[], grouping: Grouping, today: string): OpportunityGroup[] {
  const sorted = sortByDeadline(opportunities, today)
  if (grouping === 'deadline') {
    const groups = DEADLINE_SECTIONS.map(({ key, label }) => ({ key, label, opportunities: [] as Opportunity[] }))
    for (const opportunity of sorted) {
      const daysLeft = daysUntilDeadline(opportunity, today)
      groups[DEADLINE_SECTIONS.findIndex((section) => section.fits(daysLeft))].opportunities.push(opportunity)
    }
    return groups.filter((group) => group.opportunities.length > 0)
  }
  if (grouping === 'updated') {
    const recent = sorted
      .filter((opportunity) => isRecentlyUpdated(opportunity, today))
      // Newest update first; the sort is stable, so equal days keep deadline order.
      .sort((a, b) => (b.updatedAt ?? '').localeCompare(a.updatedAt ?? ''))
    return [
      { key: 'recent', label: `Updated in the last ${RECENT_UPDATE_DAYS} days`, opportunities: recent },
      { key: 'older', label: 'No recent updates', opportunities: sorted.filter((opportunity) => !isRecentlyUpdated(opportunity, today)) },
    ].filter((group) => group.opportunities.length > 0)
  }
  if (grouping === 'status') {
    return STATUS_ORDER.map((status) => ({
      key: status,
      label: STATUS_LABELS[status],
      opportunities: sorted.filter((opportunity) => opportunity.status === status),
    })).filter((group) => group.opportunities.length > 0)
  }
  const byFirm = new Map<string, OpportunityGroup>()
  for (const opportunity of sorted) {
    // "Jane Street" and "jane street" are the same firm.
    const key = opportunity.company.toLocaleLowerCase()
    const group = byFirm.get(key) ?? { key, label: opportunity.company, opportunities: [] }
    group.opportunities.push(opportunity)
    byFirm.set(key, group)
  }
  return [...byFirm.values()].sort((a, b) => a.label.localeCompare(b.label, 'en', { sensitivity: 'base' }))
}

export interface OpportunityFilter {
  track: Track | 'all'
  kind: OpportunityKind | 'all'
  classYear: GradYear | 'all'
}

export const ALL_OPPORTUNITIES: OpportunityFilter = { track: 'all', kind: 'all', classYear: 'all' }

export function filterOpportunities(opportunities: Opportunity[], filter: OpportunityFilter): Opportunity[] {
  return opportunities.filter(
    (opportunity) =>
      (filter.track === 'all' || opportunity.track === filter.track) &&
      (filter.kind === 'all' || opportunity.kind === filter.kind) &&
      (filter.classYear === 'all' || opportunity.classYears.includes(filter.classYear)),
  )
}

/** The reason an entry can't be saved, or null if it's fine. Expects trimmed text. */
export function validateOpportunity(input: OpportunityInput): string | null {
  if (!input.company) return 'Enter the company.'
  if (!input.program) return 'Enter the program’s name.'
  if (input.classYears.length === 0) return 'Pick at least one graduation year.'
  if (input.deadline !== null && !/^\d{4}-\d{2}-\d{2}$/.test(input.deadline)) return 'Enter the deadline as a date.'
  if (input.url) {
    let parsed: URL
    try {
      parsed = new URL(input.url)
    } catch {
      return 'Enter the link as a full web address, starting with https://.'
    }
    if (parsed.protocol !== 'https:') return 'Use an https:// link.'
  }
  return null
}

function isOpportunity(value: unknown): value is Opportunity {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<Opportunity>
  return (
    typeof entry.id === 'string' &&
    typeof entry.company === 'string' &&
    typeof entry.program === 'string' &&
    Object.hasOwn(TRACK_LABELS, entry.track ?? '') &&
    (entry.kind === 'exploratory' || entry.kind === 'internship') &&
    Array.isArray(entry.classYears) &&
    entry.classYears.every((year) => GRAD_YEARS.includes(year)) &&
    (entry.deadline === null || typeof entry.deadline === 'string') &&
    typeof entry.url === 'string' &&
    STATUSES.includes(entry.status as ApplicationStatus) &&
    typeof entry.notes === 'string' &&
    (entry.edited === undefined || typeof entry.edited === 'boolean') &&
    (entry.updatedAt === undefined || (typeof entry.updatedAt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(entry.updatedAt)))
  )
}

/** Saved entries, dropping any that are damaged; null if nothing was ever saved. */
export function readOpportunities(stored: unknown): Opportunity[] | null {
  return Array.isArray(stored) ? stored.filter(isOpportunity) : null
}
