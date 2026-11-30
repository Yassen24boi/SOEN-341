import { useState, useEffect } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import RecommendedJobs from './Components/RecommendedJobs'

const API = 'http://localhost:5000/api/jobs'
const SAVED_API = 'http://localhost:5000/api/saved-jobs'

function formatType(type) {
  return type ? type.charAt(0).toUpperCase() + type.slice(1) : ''
}

function salaryText(job) {
  const money = n =>
    `$${n.toLocaleString(undefined, { maximumFractionDigits: 2 })}`

  const unit = job.salaryPeriod === 'hourly' ? '/hour' : '/year'

  if (job.salaryMin && job.salaryMax) {
    return `${money(job.salaryMin)} - ${money(job.salaryMax)}${unit}`
  }

  if (job.salaryMin) return `From ${money(job.salaryMin)}${unit}`

  return `Up to ${money(job.salaryMax)}${unit}`
}

function JobList() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [searchText, setSearchText] = useState(searchParams.get('q') || '')
  const [result, setResult] = useState({
    jobs: [],
    page: 1,
    totalPages: 0,
    total: 0
  })
  const [filterOptions, setFilterOptions] = useState({
    locations: [],
    categories: [],
    types: []
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  const token = localStorage.getItem('token')
  const isJobSeeker = localStorage.getItem('role') === 'jobseeker'

  const [savedIds, setSavedIds] = useState([])
  const [savedLoading, setSavedLoading] = useState(true)
  const [savingId, setSavingId] = useState(null)
  const [saveError, setSaveError] = useState('')

  const location = searchParams.get('location') || ''
  const category = searchParams.get('category') || ''
  const type = searchParams.get('type') || ''
  const hasSearchOrFilters = Boolean(
    searchParams.get('q') || location || category || type
  )
  const queryString = searchParams.toString()

  function updateParams(changes) {
    setSearchParams(params => {
      const next = new URLSearchParams(params)

      Object.entries(changes).forEach(([key, value]) => {
        if (value) next.set(key, value)
        else next.delete(key)
      })

      if (!('page' in changes)) next.delete('page')

      return next
    })
  }

  // Load available filters.
  useEffect(() => {
    async function loadFilters() {
      try {
        const res = await fetch(`${API}/filters`)
        if (res.ok) setFilterOptions(await res.json())
      } catch (err) {
        console.error(err)
      }
    }

    loadFilters()
  }, [])

  // Reload jobs when the URL search, filters or page changes.
  useEffect(() => {
    let ignore = false

    async function loadJobs() {
      try {
        const res = await fetch(`${API}?${queryString}`)
        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.message || 'Could not load jobs')
        }

        if (!ignore) {
          setResult(data)
          setError('')
        }
      } catch (err) {
        console.error(err)

        if (!ignore) {
          setError('Could not load jobs. Is the server running?')
        }
      } finally {
        if (!ignore) setLoading(false)
      }
    }

    loadJobs()

    return () => {
      ignore = true
    }
  }, [queryString])

  // Wait until the user stops typing before searching.
  useEffect(() => {
    const timer = setTimeout(() => {
      const q = searchText.trim()

      if (q !== (searchParams.get('q') || '')) {
        setSearchParams(params => {
          const next = new URLSearchParams(params)

          if (q) next.set('q', q)
          else next.delete('q')

          next.delete('page')
          return next
        })
      }
    }, 300)

    return () => clearTimeout(timer)
  }, [searchText, searchParams, setSearchParams])

  // Load saved jobs so bookmarks survive page refreshes.
  useEffect(() => {
    if (!token || !isJobSeeker) return

    const controller = new AbortController()

    async function loadSavedJobs() {
      try {
        const res = await fetch(SAVED_API, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })

        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.message || 'Could not load saved jobs')
        }

        setSavedIds(
          data
            .filter(item => item.job_id)
            .map(item => item.job_id._id)
        )
      } catch (err) {
        if (!controller.signal.aborted) {
          setSaveError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setSavedLoading(false)
        }
      }
    }

    loadSavedJobs()

    return () => controller.abort()
  }, [token, isJobSeeker])

  async function toggleSavedJob(jobId) {
    const alreadySaved = savedIds.includes(jobId)

    setSavingId(jobId)
    setSaveError('')

    try {
      const res = await fetch(`${SAVED_API}/${jobId}`, {
        method: alreadySaved ? 'DELETE' : 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not update saved job')
      }

      setSavedIds(current =>
        alreadySaved
          ? current.filter(id => id !== jobId)
          : [...new Set([...current, jobId])]
      )
    } catch (err) {
      setSaveError(err.message)
    } finally {
      setSavingId(null)
    }
  }

  function resetFilters() {
    setSearchText('')
    setSearchParams({})
  }

  return (
    <div className="page">
      <span className="eyebrow">Browse openings</span>
      <h1>Find a job</h1>

      <RecommendedJobs />

      <div className="card toolbar">
        <input
          type="text"
          aria-label="Search jobs"
          placeholder="Search by title, company or keyword"
          value={searchText}
          onChange={event => setSearchText(event.target.value)}
        />

        <select
          aria-label="Location"
          value={location}
          onChange={event => updateParams({ location: event.target.value })}
        >
          <option value="">All locations</option>
          {filterOptions.locations.map(loc => (
            <option key={loc} value={loc}>{loc}</option>
          ))}
        </select>

        <select
          aria-label="Category"
          value={category}
          onChange={event => updateParams({ category: event.target.value })}
        >
          <option value="">All categories</option>
          {filterOptions.categories.map(cat => (
            <option key={cat} value={cat}>{cat}</option>
          ))}
        </select>

        <select
          aria-label="Job type"
          value={type}
          onChange={event => updateParams({ type: event.target.value })}
        >
          <option value="">All job types</option>
          {filterOptions.types.map(jobType => (
            <option key={jobType} value={jobType}>
              {formatType(jobType)}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={resetFilters}
          disabled={!hasSearchOrFilters}
        >
          Reset
        </button>
      </div>

      {loading && <p className="muted">Loading jobs...</p>}
      {error && <p className="error">{error}</p>}
      {saveError && <p role="alert">{saveError}</p>}

      {!loading && !error && result.jobs.length === 0 && (
        <div className="card" style={{ padding: 28, textAlign: 'center' }}>
          <p className="muted">
            {hasSearchOrFilters
              ? 'No jobs match your search. Try a different keyword or reset the filters.'
              : 'No jobs available right now.'}
          </p>
        </div>
      )}

      {!loading && result.total > 0 && (
        <p
          className="muted"
          style={{ fontSize: 14, margin: '4px 0 12px' }}
        >
          {result.total} job{result.total === 1 ? '' : 's'} found
        </p>
      )}

      {result.jobs.map(job => {
        const saved = savedIds.includes(job._id)

        return (
          <article
            key={job._id}
            className="card"
            style={{ position: 'relative', marginBottom: 12 }}
          >
            <Link
              to={`/jobs/${job._id}`}
              className="job-card"
              style={{
                display: 'block',
                padding: 20,
                paddingRight: isJobSeeker ? 72 : 20,
                color: 'inherit',
                textDecoration: 'none'
              }}
            >
              <div>
                <h3>{job.title}</h3>
                <div className="job-co">
                  {job.company}
                  {job.location && ` · ${job.location}`}
                </div>
              </div>

              <div className="job-meta">
                <span className="pill good">{formatType(job.type)}</span>

                {job.category && (
                  <span className="tag">{job.category}</span>
                )}

                {job.salaryMin || job.salaryMax
                  ? <span>{salaryText(job)}</span>
                  : null}

                <span>
                  Posted {new Date(job.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Link>

            {isJobSeeker && (
              <button
                type="button"
                aria-label={`${saved ? 'Unsave' : 'Save'} ${job.title}`}
                aria-pressed={saved}
                disabled={savedLoading || savingId !== null}
                onClick={() => toggleSavedJob(job._id)}
                style={{
                  position: 'absolute',
                  top: 16,
                  right: 16,
                  display: 'inline-flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  width: 40,
                  height: 40,
                  padding: 0,
                  background: 'transparent',
                  border: 'none',
                  color: saved ? 'var(--accent)' : 'var(--muted)',
                  cursor: 'pointer'
                }}
              >
                <svg
                  width="23"
                  height="23"
                  viewBox="0 0 24 24"
                  fill={saved ? 'currentColor' : 'none'}
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <path d="M6 3h12v18l-6-4-6 4V3Z" />
                </svg>
              </button>
            )}
          </article>
        )
      })}

      {result.totalPages > 1 && (
        <div className="pager">
          <button
            type="button"
            disabled={result.page <= 1}
            onClick={() => updateParams({ page: result.page - 1 })}
          >
            Previous
          </button>

          {Array.from(
            { length: result.totalPages },
            (_, index) => index + 1
          ).map(pageNumber => (
            <button
              key={pageNumber}
              type="button"
              aria-current={pageNumber === result.page ? 'page' : undefined}
              onClick={() => updateParams({ page: pageNumber })}
            >
              {pageNumber}
            </button>
          ))}

          <button
            type="button"
            disabled={result.page >= result.totalPages}
            onClick={() => updateParams({ page: result.page + 1 })}
          >
            Next
          </button>
        </div>
      )}
    </div>
  )
}

export default JobList