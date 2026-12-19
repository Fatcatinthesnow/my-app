import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import App from './App'
import { STARTER_OPPORTUNITIES } from './quant/internships'

function openTracker() {
  window.location.hash = '#/career/internships'
  return render(<App />)
}

function rows() {
  return within(screen.getByRole('region', { name: 'Programs and internships' })).getAllByRole('listitem')
}

describe('internship tracker screen', () => {
  it('starts with the researched list and filters it', () => {
    openTracker()
    expect(screen.getByRole('link', { name: 'Career', current: true })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'Internships', current: 'page' })).toBeInTheDocument()
    const all = rows().length
    expect(screen.getAllByText('Jane Street').length).toBeGreaterThan(1)

    fireEvent.change(screen.getByLabelText('Filter by track'), { target: { value: 'swe' } })
    const swe = rows()
    expect(swe.length).toBeLessThan(all)
    for (const row of swe) expect(row).toHaveTextContent('SWE')

    fireEvent.change(screen.getByLabelText('Filter by type'), { target: { value: 'exploratory' } })
    fireEvent.change(screen.getByLabelText('Filter by graduation year'), { target: { value: '2030' } })
    for (const row of rows()) expect(row).toHaveTextContent(/Exploratory.*Class of (2029 & )?2030/)
  })

  it('remembers a status change after a reload', () => {
    const { unmount } = openTracker()
    fireEvent.change(screen.getByLabelText('Status for Five Rings LINK Software Development Intensive'), {
      target: { value: 'applied' },
    })
    unmount()
    openTracker()
    expect(screen.getByLabelText('Status for Five Rings LINK Software Development Intensive')).toHaveValue('applied')
  })

  it('adds a program, rejects one without a company, and removes after confirming', () => {
    openTracker()
    fireEvent.click(screen.getByRole('button', { name: 'Add a program' }))
    fireEvent.change(screen.getByLabelText('Program'), { target: { value: 'Quant Trading Intern' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('alert')).toHaveTextContent('Enter the company.')

    fireEvent.change(screen.getByLabelText('Company'), { target: { value: 'Old Mission' } })
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'internship' } })
    fireEvent.change(screen.getByLabelText('Deadline (optional)'), { target: { value: '2099-01-15' } })
    fireEvent.click(screen.getByRole('button', { name: 'Add' }))
    expect(screen.getByRole('status')).toHaveTextContent('Added Old Mission Quant Trading Intern.')
    expect(screen.getByLabelText('Status for Old Mission Quant Trading Intern')).toHaveValue('not-applied')

    fireEvent.click(screen.getByRole('button', { name: 'Remove Old Mission Quant Trading Intern' }))
    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))
    expect(screen.queryByLabelText('Status for Old Mission Quant Trading Intern')).not.toBeInTheDocument()
    expect(screen.getByRole('status')).toHaveTextContent('Removed Old Mission Quant Trading Intern.')
  })

  it('groups by days left by default, or by firm A to Z, and remembers the choice', () => {
    const { unmount } = openTracker()
    const sections = () => screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
    const undated = STARTER_OPPORTUNITIES.filter((opportunity) => opportunity.deadline === null).length
    expect(sections()).toContain(`No deadline yet · ${undated}`)
    expect(sections().at(-1)).toMatch(/^(No deadline yet|Closed)/)

    fireEvent.change(screen.getByLabelText('Group by'), { target: { value: 'firm' } })
    const firms = sections().map((title) => title!.replace(/ · \d+$/, ''))
    expect(firms).toEqual([...firms].sort((a, b) => a.localeCompare(b)))
    const janeStreetCount = STARTER_OPPORTUNITIES.filter((opportunity) => opportunity.company === 'Jane Street').length
    const janeStreet = screen.getByRole('region', { name: `Jane Street · ${janeStreetCount}` })
    expect(within(janeStreet).getAllByRole('listitem')).toHaveLength(janeStreetCount)

    unmount()
    openTracker()
    expect(screen.getByLabelText('Group by')).toHaveValue('firm')
  })

  it('adds the actuarial programs to a list saved before them, keeping statuses, and filters to Actuarial', () => {
    const before = STARTER_OPPORTUNITIES.filter((opportunity) => opportunity.track !== 'actuarial')
    const saved = before.map((opportunity) =>
      opportunity.program.startsWith('LINK') ? { ...opportunity, status: 'applied' } : opportunity,
    )
    localStorage.setItem('studyTracker.internships', JSON.stringify(saved))
    localStorage.setItem('studyTracker.internshipsOffered', JSON.stringify(before.map((opportunity) => opportunity.id)))

    const { unmount } = openTracker()
    expect(screen.getByLabelText('Status for Five Rings LINK Software Development Intensive')).toHaveValue('applied')
    fireEvent.change(screen.getByLabelText('Filter by track'), { target: { value: 'actuarial' } })
    const actuarial = rows()
    expect(actuarial).toHaveLength(STARTER_OPPORTUNITIES.length - before.length)
    for (const row of actuarial) expect(row).toHaveTextContent('Actuarial')
    expect(screen.getByText('Actuarial Career Discovery Sophomore Mentor Program ↗')).toBeInTheDocument()

    unmount()
    openTracker()
    expect(screen.getByText(`${STARTER_OPPORTUNITIES.length} tracked`, { exact: false })).toBeInTheDocument()
  })

  it('adds the IB programs to a list saved before them, once, and filters to IB', () => {
    const firstList = STARTER_OPPORTUNITIES.filter((opportunity) => opportunity.track !== 'ib')
    const saved = firstList.map((opportunity) =>
      opportunity.program.startsWith('LINK') ? { ...opportunity, status: 'applied' } : opportunity,
    )
    localStorage.setItem('studyTracker.internships', JSON.stringify(saved))

    const { unmount } = openTracker()
    expect(screen.getByLabelText('Status for Five Rings LINK Software Development Intensive')).toHaveValue('applied')
    fireEvent.change(screen.getByLabelText('Filter by track'), { target: { value: 'ib' } })
    const ib = rows()
    expect(ib).toHaveLength(STARTER_OPPORTUNITIES.length - firstList.length)
    for (const row of ib) expect(row).toHaveTextContent('IB')

    unmount()
    openTracker()
    expect(screen.getByText(`${STARTER_OPPORTUNITIES.length} tracked`, { exact: false })).toBeInTheDocument()
  })

  it('groups by status with offers first and not applied last', () => {
    openTracker()
    fireEvent.change(screen.getByLabelText('Status for Five Rings LINK Software Development Intensive'), {
      target: { value: 'offer' },
    })
    fireEvent.change(screen.getByLabelText('Status for Citadel Discover Citadel'), { target: { value: 'rejected' } })
    fireEvent.change(screen.getByLabelText('Group by'), { target: { value: 'status' } })

    const sections = screen.getAllByRole('heading', { level: 3 }).map((heading) => heading.textContent)
    expect(sections).toEqual(['Offer · 1', 'Rejected · 1', `Not applied · ${STARTER_OPPORTUNITIES.length - 2}`])
  })
})

