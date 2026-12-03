import { fireEvent, render, screen, waitFor, within } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter } from 'react-router-dom'
import RecruiterProfile from '../RecruiterProfile'

const savedProfile = {
  job_title: 'Talent Acquisition Manager',
  company_name: 'Example Company',
  company_website: 'https://example.com',
  company_size: '50-200',
  company_description: 'A company hiring great people.',
  logo_path: ''
}

function response(body, ok = true) {
  return { ok, json: async () => body }
}

describe('Recruiter company profile acceptance tests', () => {
  const originalFetch = global.fetch

  beforeEach(() => {
    localStorage.setItem('token', 'test-token')
    global.fetch = jest.fn()
  })

  afterEach(() => {
    global.fetch = originalFetch
    localStorage.clear()
  })

  test('AT-41.1: saved company details appear in the public profile preview', async () => {
    global.fetch.mockResolvedValueOnce(response({})).mockResolvedValueOnce(response(savedProfile))

    render(
      <MemoryRouter>
        <RecruiterProfile />
      </MemoryRouter>
    )

    fireEvent.change(await screen.findByLabelText(/Company name/), {
      target: { value: savedProfile.company_name }
    })
    fireEvent.change(screen.getByLabelText(/Company website/), {
      target: { value: savedProfile.company_website }
    })
    fireEvent.change(screen.getByLabelText(/Company description/), {
      target: { value: savedProfile.company_description }
    })
    fireEvent.click(screen.getByRole('button', { name: 'Save company profile' }))

    const companyCard = within(await screen.findByRole('region', { name: 'Company information' }))
    expect(await screen.findByRole('status')).toHaveTextContent('Company profile saved')
    expect(companyCard.getByRole('heading', { name: 'Example Company' })).toBeInTheDocument()
    expect(companyCard.getByText(savedProfile.company_description)).toBeInTheDocument()
    expect(companyCard.getByRole('link', { name: 'Visit company website' })).toHaveAttribute(
      'href',
      'https://example.com'
    )
    expect(global.fetch).toHaveBeenCalledTimes(2)
    expect(global.fetch.mock.calls[1][1].body.get('company_name')).toBe(savedProfile.company_name)
    expect(global.fetch.mock.calls[1][1].body.get('company_website')).toBe(savedProfile.company_website)
    expect(global.fetch.mock.calls[1][1].body.get('company_description')).toBe(savedProfile.company_description)
  })

  test('AT-41.2: an invalid website displays a format error and does not save changes', async () => {
    global.fetch.mockResolvedValueOnce(response(savedProfile))

    render(
      <MemoryRouter>
        <RecruiterProfile />
      </MemoryRouter>
    )

    const websiteInput = await screen.findByLabelText(/Company website/)
    const companyCard = within(screen.getByRole('region', { name: 'Company information' }))
    expect(companyCard.getByRole('heading', { name: 'Example Company' })).toBeInTheDocument()
    expect(companyCard.getByText(savedProfile.company_description)).toBeInTheDocument()
    expect(companyCard.getByRole('link', { name: 'Visit company website' })).toHaveAttribute(
      'href',
      'https://example.com'
    )

    fireEvent.change(websiteInput, { target: { value: 'not-a-valid-url' } })
    fireEvent.change(screen.getByLabelText(/Company name/), { target: { value: 'Unsaved Company' } })
    fireEvent.click(screen.getByRole('button', { name: 'Save company profile' }))

    expect(await screen.findByText('Invalid URL format')).toBeInTheDocument()
    expect(websiteInput).toHaveAttribute('aria-invalid', 'true')
    await waitFor(() => expect(global.fetch).toHaveBeenCalledTimes(1))
  })
})
