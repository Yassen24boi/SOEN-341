import { useEffect, useState } from 'react'

const API = 'http://localhost:5000/api/saved-jobs'

function SaveJobButton({ jobId }) {
  const token = localStorage.getItem('token')
  const isJobSeeker = localStorage.getItem('role') === 'jobseeker'

  const [saved, setSaved] = useState(false)
  const [loading, setLoading] = useState(true)
  const [updating, setUpdating] = useState(false)
  const [error, setError] = useState('')
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (!token || !isJobSeeker) return

    const controller = new AbortController()

    async function loadSavedState() {
      try {
        const res = await fetch(API, {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal
        })

        const data = await res.json()

        if (!res.ok) {
          throw new Error(data.message || 'Could not check saved jobs')
        }

        if (!controller.signal.aborted) {
          setSaved(data.some(item => item.job_id?._id === jobId))
          setReady(true)
        }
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

    loadSavedState()

    return () => controller.abort()
  }, [jobId, token, isJobSeeker])

  async function toggleSaved() {
    setUpdating(true)
    setError('')

    try {
      const res = await fetch(`${API}/${jobId}`, {
        method: saved ? 'DELETE' : 'PUT',
        headers: { Authorization: `Bearer ${token}` }
      })

      const data = await res.json()

      if (!res.ok) {
        throw new Error(data.message || 'Could not update saved job')
      }

      setSaved(data.saved)
    } catch (err) {
      setError(err.message)
    } finally {
      setUpdating(false)
    }
  }

  if (!token || !isJobSeeker) return null

  return (
    <div>
      <button
        type="button"
        className="btn small"
        aria-pressed={saved}
        disabled={loading || updating || !ready}
        onClick={toggleSaved}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 8,
          color: saved ? 'var(--accent)' : undefined
        }}
      >
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill={saved ? 'currentColor' : 'none'}
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <path d="M6 3h12v18l-6-4-6 4V3Z" />
        </svg>

        {loading
          ? 'Loading...'
          : updating
            ? 'Updating...'
            : saved
              ? 'Saved — Unsave'
              : 'Save job'}
      </button>

      {error && <p role="alert">{error}</p>}
    </div>
  )
}

export default SaveJobButton