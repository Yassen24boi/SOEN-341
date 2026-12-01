import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import ResumeFeedback from './Components/ResumeFeedback'
import FeedbackHistory from './Components/FeedbackHistory'

function Profile() {
  const [profile, setProfile] = useState(null)
  const [previewUrl, setPreviewUrl] = useState(null)
  const token = localStorage.getItem('token')
  const [loading, setLoading] = useState(!!token)
  const navigate = useNavigate()

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch('http://localhost:5000/api/profile', {
          headers: { Authorization: `Bearer ${token}` }
        })
        const data = await res.json()

        if (res.status === 404) {
          setProfile(null)
        } else if (!res.ok) {
          alert(data.message || 'Could not load profile')
          return
        } else {
          // AT-06.3 Fix: The backend always sends fullName/email.
          // If 'user_id' is missing, it means the extended profile hasn't been created yet.
          if (!data || !data.user_id) {
            setProfile(null)
          } else {
            setProfile(data)
          }
        }
      } catch (err) {
        console.error(err)
        alert('Could not reach the server')
      } finally {
        setLoading(false)
      }
    }

    if (token) {
      loadProfile()
    }
  }, [token])

  // Helper function to safely display dates without timezone shifts messing up months/days
  const formatDate = (dateString) => {
    if (!dateString) return ''
    const date = new Date(dateString)
    const year = date.getUTCFullYear()
    const month = String(date.getUTCMonth() + 1).padStart(2, '0')
    const day = String(date.getUTCDate()).padStart(2, '0')
    return `${year}-${month}-${day}`
  }

  async function handleDownloadResume(filename, label) {
    try {
      // Updated URL to target the specific file
      const res = await fetch(`http://localhost:5000/api/profile/resume/${filename}`, {
        headers: { Authorization: `Bearer ${token}` }
      })

      if (!res.ok) {
        alert('Could not download resume')
        return
      }

      // Extract the correct filename and extension sent by the backend
      let downloadName = 'resume.pdf'
      const disposition = res.headers.get('content-disposition')
      if (disposition && disposition.includes('filename=')) {
        const filenameMatch = disposition.match(/filename="?([^"]+)"?/)
        if (filenameMatch && filenameMatch[1]) {
          downloadName = filenameMatch[1]
        }
      } else if (profile?.fullName && label) {
        // Fallback styling: fullname_label.ext
        const sanitizedName = profile.fullName.replace(/\s+/g, '_')
        const sanitizedLabel = label.replace(/\s+/g, '_')
        const ext = filename.substring(filename.lastIndexOf('.'))
        downloadName = `${sanitizedName}_${sanitizedLabel}_resume${ext}`
      }

      const blob = await res.blob()
      const url = window.URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = downloadName // Respects .docx, .doc, or .pdf
      document.body.appendChild(a)
      a.click()
      a.remove()
      window.URL.revokeObjectURL(url)
    } catch (err) {
      console.error(err)
      alert('Could not reach the server')
    }
  }

  const handlePreviewResume = async (filename) => {
    try {
      // Updated URL to target the specific file
      const res = await fetch(`http://localhost:5000/api/profile/resume/${filename}`, {
        headers: { Authorization: `Bearer ${token}` }
      })
      if (!res.ok) {
        alert('Could not fetch resume for preview')
        return
      }
      const blob = await res.blob()
      const url = URL.createObjectURL(blob)
      setPreviewUrl(url)
    } catch (err) {
      console.error(err)
      alert('Could not reach the server')
    }
  }

  const handleSetDefault = async (cvId) => {
    try {
      const res = await fetch(`http://localhost:5000/api/profile/resume/${cvId}/default`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${token}` }
      })
      if (res.ok) {
        window.location.reload() // Quick way to refresh the data
      } else {
        alert('Failed to set as default')
      }
    } catch (err) {
      console.error('Failed to set default', err)
    }
  }

  const handleDeleteResume = async (cvId) => {
    if (window.confirm('Are you sure you want to delete this CV?')) {
      try {
        const res = await fetch(`http://localhost:5000/api/profile/resume/${cvId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` }
        })
        if (res.ok) {
          window.location.reload()
        } else {
          alert('Failed to delete CV')
        }
      } catch (err) {
        console.error('Failed to delete CV', err)
      }
    }
  }

  if (!token) {
    return (
      <div className="page narrow">
        <p>You must be logged in to view this page.</p>
      </div>
    )
  }

  if (loading) {
    return (
      <div className="page narrow">
        <p>Loading profile...</p>
      </div>
    )
  }

  // AT-06.3: Empty state when no profile exists
  if (!profile) {
    return (
      <div className="page narrow empty-state">
        <h2>You don't have a profile yet!</h2>
        <p className="muted">Recruiters can't see you. Create a profile to stand out and manage your CVs.</p>
        <button
          type="button"
          className="btn primary"
          onClick={() => {
            localStorage.removeItem('token') // Clear token so they can log in properly
            navigate('/login')
          }}
        >
          Create Profile/Login
        </button>
      </div>
    )
  }

  // AT-06.1: Full Profile View with metadata
  return (
    <div className="display-profile">
      <h1>My Profile</h1>

      {profile?.fullName && (
        <div className="form-row">
          <label>
            <strong>Full Name:</strong>
          </label>
          <p>{profile.fullName}</p>
        </div>
      )}

      {profile?.email && (
        <div className="form-row">
          <label>
            <strong>Email:</strong>
          </label>
          <p>{profile.email}</p>
        </div>
      )}

      {profile?.headline && (
        <div className="form-row">
          <label>
            <strong>Headline:</strong>
          </label>
          <div className="view-box-style">
            <p>{profile.headline}</p>
          </div>
        </div>
      )}

      {profile?.location && (
        <div className="form-row">
          <label>
            <strong>Location:</strong>
          </label>
          <p>{profile.location}</p>
        </div>
      )}

      {profile?.phone && (
        <div className="form-row">
          <label>
            <strong>Phone:</strong>
          </label>
          <p>{profile.phone}</p>
        </div>
      )}

      {profile?.summary && (
        <div className="form-row">
          <label>
            <strong>Summary:</strong>
          </label>
          <div className="view-box-style">
            <p>{profile.summary}</p>
          </div>
        </div>
      )}

      {profile?.skills && profile.skills.length > 0 && (
        <div className="form-row">
          <label>
            <strong>Skills:</strong>
          </label>
          <div className="view-box-style">
            <p>{profile.skills.join(', ')}</p>
          </div>
        </div>
      )}

      {profile?.experience && profile.experience.length > 0 && (
        <div className="profile-section">
          <h3>Experience</h3>
          {profile.experience.map((exp, index) => (
            <div key={index} className="profile-item">
              <p>
                <strong>{exp.title}</strong> at {exp.company}
              </p>
              <p className="profile-sub">
                {exp.location && `${exp.location} | `}
                {formatDate(exp.from)} &mdash; {exp.current ? 'Present' : formatDate(exp.to)}
              </p>
            </div>
          ))}
        </div>
      )}

      {profile?.education && profile.education.length > 0 && (
        <div className="profile-section">
          <h3>Education</h3>
          {profile.education.map((edu, index) => (
            <div key={index} className="profile-item">
              <p>
                <strong>{edu.school}</strong>
              </p>
              <p className="profile-sub">
                {edu.degree} in {edu.fieldOfStudy}
              </p>
            </div>
          ))}
        </div>
      )}

      {profile?.links && (profile.links.portfolio || profile.links.linkedin || profile.links.github) && (
        <div className="profile-section">
          <h3>Links</h3>
          {profile.links.portfolio && (
            <p>
              <a href={profile.links.portfolio} target="_blank" rel="noreferrer">
                Portfolio
              </a>
            </p>
          )}
          {profile.links.linkedin && (
            <p>
              <a href={profile.links.linkedin} target="_blank" rel="noreferrer">
                LinkedIn
              </a>
            </p>
          )}
          {profile.links.github && (
            <p>
              <a href={profile.links.github} target="_blank" rel="noreferrer">
                GitHub
              </a>
            </p>
          )}
        </div>
      )}

      {profile?.resumes && profile.resumes.length > 0 && (
        <div className="cv-section">
          <h3 className="section-title">My CVs</h3>

          <div className="cv-list">
            {profile.resumes.map((cv) => (
              <div key={cv._id || cv.filename} className={`card cv-card${cv.isDefault ? ' is-default' : ''}`}>
                <div className="cv-head">
                  <h4 className="cv-title">
                    {cv.label || 'CV'}
                    {cv.isDefault && <span className="pill good">Default CV</span>}
                  </h4>
                  <p className="cv-file">
                    <strong>File:</strong> {cv.filename}
                  </p>
                  <p className="muted cv-uploaded">
                    <strong>Uploaded:</strong>{' '}
                    {cv.uploadedAt ? new Date(cv.uploadedAt).toLocaleString() : 'Recently uploaded'}
                  </p>
                </div>

                <div className="cv-actions">
                  {!cv.isDefault && (
                    <button type="button" className="btn primary" onClick={() => handleSetDefault(cv._id)}>
                      Set as Default
                    </button>
                  )}

                  <button type="button" className="btn" onClick={() => handleDownloadResume(cv.filename, cv.label)}>
                    Download
                  </button>

                  {cv.filename.toLowerCase().endsWith('.pdf') ? (
                    <button type="button" className="btn" onClick={() => handlePreviewResume(cv.filename)}>
                      Preview
                    </button>
                  ) : (
                    <button
                      type="button"
                      className="btn"
                      onClick={() =>
                        alert('Preview is only available for PDF files. Please download to view Word documents.')
                      }
                    >
                      Preview (PDF Only)
                    </button>
                  )}

                  <button type="button" className="btn danger push-right" onClick={() => handleDeleteResume(cv._id)}>
                    Delete
                  </button>
                </div>
                <ResumeFeedback resumeId={cv._id} />
              </div>
            ))}
          </div>

          {/* US-36: earlier AI feedback on these CVs */}
          <FeedbackHistory />

          {previewUrl && (
            <div className="preview-backdrop">
              <div className="preview-card">
                <div className="preview-head">
                  <h3 className="preview-title">Resume Preview</h3>
                  <button type="button" className="btn danger" onClick={() => setPreviewUrl(null)}>
                    &#10005; Close Preview
                  </button>
                </div>

                <iframe
                  className="preview-frame"
                  src={previewUrl}
                  width="100%"
                  height="100%"
                  title="Resume PDF Preview"
                />
              </div>
            </div>
          )}
        </div>
      )}

      <button type="button" className="btn primary" onClick={() => navigate('/profile/edit')}>
        Edit Profile
      </button>
    </div>
  )
}

export default Profile
