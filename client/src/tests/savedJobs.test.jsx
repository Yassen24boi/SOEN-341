import { render, screen, fireEvent, waitFor } from '@testing-library/react'
import '@testing-library/jest-dom'
import { MemoryRouter, Routes, Route, Link } from 'react-router-dom'
import JobList from '../JobList'
import SavedJobs from '../SavedJobs'
import SaveJobButton from '../Components/SaveJobButton'

jest.mock('../Components/RecommendedJobs', () => ({
  __esModule: true,
  default: () => null
}))

const job = {
  _id: 'job-1',
  title: 'Software Developer',
  company: 'CareerConnect',
  location: 'Montreal',
  type: 'full-time',
  category: 'Software',
  status: 'open',
  createdAt: '2026-11-29T10:00:00Z'
}

let saved
let originalFetch

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem('token', 'test-token')
  localStorage.setItem('role', 'jobseeker')

  saved = false
  originalFetch = global.fetch

  global.fetch = jest.fn(async (url, options = {}) => {
    const path = new URL(url).pathname
    const method = options.method || 'GET'

    const respond = (body) => ({
      ok: true,
      json: async () => JSON.parse(JSON.stringify(body))
    })

    if (path === '/api/jobs/filters') {
      return respond({
        locations: ['Montreal'],
        categories: ['Software'],
        types: ['full-time']
      })
    }

    if (path === '/api/jobs') {
      return respond({
        jobs: [job],
        total: 1,
        page: 1,
        totalPages: 1
      })
    }

    if (path === '/api/saved-jobs' && method === 'GET') {
      return respond(
        saved
          ? [
              {
                _id: 'saved-1',
                job_id: job,
                saved_at: '2026-11-29T11:00:00Z'
              }
            ]
          : []
      )
    }

    if (path === '/api/saved-jobs/job-1' && method === 'PUT') {
      saved = true
      return respond({ saved: true })
    }

    if (path === '/api/saved-jobs/job-1' && method === 'DELETE') {
      saved = false
      return respond({ saved: false })
    }

    throw new Error(`Unexpected request: ${method} ${path}`)
  })
})

afterEach(() => {
  global.fetch = originalFetch
  localStorage.clear()
})

function renderPages() {
  return render(
    <MemoryRouter initialEntries={['/jobs']}>
      <Link to="/saved-jobs">Open saved jobs</Link>

      <Routes>
        <Route path="/jobs" element={<JobList />} />
        <Route path="/saved-jobs" element={<SavedJobs />} />
      </Routes>
    </MemoryRouter>
  )
}

describe('US-48: Saved jobs UI', () => {
  test('AT-48.1: bookmarking a job makes it appear in Saved Jobs', async () => {
    renderPages()

    const bookmark = await screen.findByRole('button', {
      name: 'Save Software Developer'
    })

    await waitFor(() => expect(bookmark).toBeEnabled())
    fireEvent.click(bookmark)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Unsave Software Developer' })).toHaveAttribute('aria-pressed', 'true')
    })

    fireEvent.click(screen.getByRole('link', { name: 'Open saved jobs' }))

    expect(await screen.findByRole('heading', { name: 'Saved Jobs' })).toBeInTheDocument()

    expect(await screen.findByRole('heading', { name: 'Software Developer' })).toBeInTheDocument()
  })

  test('saved bookmarks remain filled after remounting the job board', async () => {
    saved = true

    renderPages()

    expect(await screen.findByRole('button', { name: 'Unsave Software Developer' })).toHaveAttribute(
      'aria-pressed',
      'true'
    )
  })

  test('a saved job can be removed from the Saved Jobs page', async () => {
    saved = true

    render(
      <MemoryRouter>
        <SavedJobs />
      </MemoryRouter>
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Unsave' }))

    expect(await screen.findByText('You haven’t saved any jobs yet.')).toBeInTheDocument()

    expect(screen.queryByRole('heading', { name: 'Software Developer' })).not.toBeInTheDocument()
  })

  test('posting bookmark saves and unsaves the job', async () => {
    render(<SaveJobButton jobId="job-1" />)

    const button = await screen.findByRole('button', { name: 'Save job' })

    await waitFor(() => expect(button).toBeEnabled())
    fireEvent.click(button)

    const savedButton = await screen.findByRole('button', {
      name: 'Saved — Unsave'
    })

    expect(savedButton).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() => expect(savedButton).toBeEnabled())

    fireEvent.click(savedButton)

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Save job' })).toHaveAttribute('aria-pressed', 'false')
    })
  })

  test('recruiters do not see bookmark buttons', async () => {
    localStorage.setItem('role', 'recruiter')

    renderPages()

    await screen.findByRole('heading', { name: 'Software Developer' })

    expect(screen.queryByRole('button', { name: 'Save Software Developer' })).not.toBeInTheDocument()
  })
})
