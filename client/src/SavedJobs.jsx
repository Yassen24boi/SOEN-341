import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

const API = 'http://localhost:5000/api/saved-jobs'

function SavedJobs() {
  const [savedJobs, setSavedJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [removingId, setRemovingId] = useState(null)

  const token = localStorage.getItem('token')
  const isJobSeeker = localStorage.getItem('role') === 'jobseeker'

  useEffect(() => {
    if (!isJobSeeker) return

    const controller = new AbortController()

    async function loadSavedJobs() {
      try {
        const res = await fetch(API, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })

        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.message || 'Could not load saved jobs')
        }

        setSavedJobs(data)
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message)
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false)
        }
      }
    }

    loadSavedJobs()

    return () => controller.abort()
  }, [token, isJobSeeker])

  async function unsaveJob(jobId) {
    setRemovingId(jobId)
    setError('')

    try {
      const res = await fetch(`${API}/${jobId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not unsave job')
      }

      setSavedJobs(current =>
        current.filter(item => {
          const id = item.job_id?._id || item.job_id
          return id !== jobId
        })
      )
    } catch (err) {
      setError(err.message)
    } finally {
      setRemovingId(null)
    }
  }

  if (!isJobSeeker) {
    return (
      <div className="page narrow">
        <h1>Saved Jobs</h1>
        <p>This feature is available to job seekers.</p>
      </div>
    )
  }

  return (
    <div className="page narrow">
      <span className="eyebrow">Come back when you’re ready</span>
      <h1>Saved Jobs</h1>

      {loading && <p className="muted">Loading saved jobs...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && savedJobs.length === 0 && (
        <div className="card" style={{ padding: 24 }}>
          <p>You haven’t saved any jobs yet.</p>
          <Link to="/jobs" className="btn small">
            Browse jobs
          </Link>
        </div>
      )}

      {savedJobs.map(item => {
        const job = item.job_id

        // A saved record can remain after its posting is deleted.
        if (!job) {
          return (
            <article
              key={item._id}
              className="card"
              style={{ padding: 20, marginBottom: 12 }}
            >
              <p className="muted">This posting is no longer available.</p>
            </article>
          )
        }

        const unavailable =
          job.status !== 'open' ||
          (job.deadline && new Date(job.deadline) <= new Date())

        return (
          <article
            key={item._id}
            className="card"
            style={{ padding: 20, marginBottom: 12 }}
          >
            <h3>{job.title}</h3>

            <p className="job-co">
              {job.company}
              {job.location && ` · ${job.location}`}
            </p>

            <p className="muted">
              Saved {new Date(item.saved_at).toLocaleDateString()}
            </p>

            {job.deadline && (
              <p className="muted">
                Deadline: {new Date(job.deadline).toLocaleDateString()}
              </p>
            )}

            {unavailable && (
              <p className="muted">
                This job is no longer accepting applications.
              </p>
            )}

            <div style={{ display: 'flex', gap: 10, marginTop: 12 }}>
              {!unavailable && (
                <Link to={`/jobs/${job._id}`} className="btn small">
                  View job
                </Link>
              )}

              <button
                type="button"
                className="btn small"
                disabled={removingId !== null}
                onClick={() => unsaveJob(job._id)}
              >
                {removingId === job._id ? 'Removing...' : 'Unsave'}
              </button>
            </div>
          </article>
        )
      })}
    </div>
  )
}

export default SavedJobs