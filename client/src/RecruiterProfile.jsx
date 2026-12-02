import { useEffect, useState } from 'react'
import CompanyCard from './Components/CompanyCard'

const API = 'http://localhost:5000/api/recruiter/profile'
const EMPTY_PROFILE = {
  job_title: '',
  company_name: '',
  company_website: '',
  company_size: '',
  company_description: '',
  logo_path: ''
}

function isValidWebsite(website) {
  const candidate = /^https?:\/\//i.test(website) ? website : `https://${website}`
  try {
    const url = new URL(candidate)
    return ['http:', 'https:'].includes(url.protocol) && url.hostname.includes('.')
  } catch {
    return false
  }
}

function RecruiterProfile() {
  const token = localStorage.getItem('token')
  const [profile, setProfile] = useState(EMPTY_PROFILE)
  const [errors, setErrors] = useState({})
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [logoFile, setLogoFile] = useState(null)
  const [logoPreview, setLogoPreview] = useState('')

  useEffect(() => {
    async function loadProfile() {
      try {
        const res = await fetch(API, { headers: { Authorization: `Bearer ${token}` } })
        const data = await res.json()
        if (!res.ok) {
          setMessage(data.message || 'Could not load company profile')
          return
        }
        setProfile({ ...EMPTY_PROFILE, ...data })
      } catch (err) {
        console.error('Could not load recruiter profile:', err)
        setMessage('Could not connect to the server')
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [token])

  function handleChange(event) {
    const { name, value } = event.target
    setProfile((current) => ({ ...current, [name]: value }))
    setErrors((current) => ({ ...current, [name]: '' }))
    setMessage('')
  }

  function handleLogoChange(event) {
    const file = event.target.files?.[0] || null
    setLogoFile(file)
    setLogoPreview('')
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader()
      reader.onload = () => {
        const result = String(reader.result)
        if (result.startsWith('data:image/')) setLogoPreview(result)
      }
      reader.readAsDataURL(file)
    }
    setMessage('')
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const nextErrors = {}
    if (!profile.company_name.trim()) nextErrors.company_name = 'Company name is required'
    if (profile.company_website && !isValidWebsite(profile.company_website.trim())) {
      nextErrors.company_website = 'Invalid URL format'
    }
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return

    setSaving(true)
    setMessage('')
    try {
      const formData = new FormData()
      for (const [key, value] of Object.entries(profile)) {
        if (key !== 'logo_path') formData.append(key, value)
      }
      if (logoFile) formData.append('logo', logoFile)

      const res = await fetch(API, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`
        },
        body: formData
      })
      const data = await res.json()
      if (!res.ok) {
        setErrors(data.errors || {})
        setMessage(data.message || 'Could not save company profile')
        return
      }
      setProfile({ ...EMPTY_PROFILE, ...data })
      setLogoFile(null)
      setLogoPreview('')
      setMessage('Company profile saved')
    } catch (err) {
      console.error('Could not save recruiter profile:', err)
      setMessage('Could not connect to the server')
    } finally {
      setSaving(false)
    }
  }

  if (loading)
    return (
      <div className="page">
        <p className="muted">Loading company profile...</p>
      </div>
    )

  return (
    <div className="page wide company">
      <span className="eyebrow">Recruiter</span>
      <h1>Company profile</h1>
      <p className="muted page-intro">Share your company details with people considering your job postings.</p>

      <div className="split company-split">
        <div className="company-form-col">
          <form className="card recruiter-profile-form" onSubmit={handleSubmit} noValidate>
            <div className="field">
              <label htmlFor="job_title">Your job title</label>
              <input id="job_title" name="job_title" value={profile.job_title} onChange={handleChange} />
            </div>
            <div className="field">
              <label htmlFor="company_name">
                Company name <span aria-hidden="true">*</span>
              </label>
              <input
                id="company_name"
                name="company_name"
                value={profile.company_name}
                onChange={handleChange}
                aria-invalid={Boolean(errors.company_name)}
                aria-describedby={errors.company_name ? 'company_name-error' : undefined}
                required
              />
              {errors.company_name && (
                <span id="company_name-error" className="error">
                  {errors.company_name}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="company_website">Company website</label>
              <input
                id="company_website"
                name="company_website"
                type="text"
                inputMode="url"
                placeholder="example.com"
                value={profile.company_website}
                onChange={handleChange}
                aria-invalid={Boolean(errors.company_website)}
                aria-describedby={errors.company_website ? 'company_website-error' : undefined}
              />
              {errors.company_website && (
                <span id="company_website-error" className="error">
                  {errors.company_website}
                </span>
              )}
            </div>
            <div className="field">
              <label htmlFor="company_size">Company size</label>
              <input
                id="company_size"
                name="company_size"
                placeholder="e.g. 50-200"
                value={profile.company_size}
                onChange={handleChange}
              />
            </div>
            <div className="field">
              <label htmlFor="company_description">Company description</label>
              <textarea
                id="company_description"
                name="company_description"
                rows={5}
                value={profile.company_description}
                onChange={handleChange}
              />
            </div>
            <div className="field">
              <label htmlFor="logo">Company logo</label>
              <input
                id="logo"
                name="logo"
                type="file"
                accept="image/png,image/jpeg,image/gif,image/webp"
                onChange={handleLogoChange}
              />
              <span className="muted">JPG, PNG, GIF or WEBP, up to 5 MB.</span>
              {(logoPreview || profile.logo_path) && (
                <img
                  className="company-logo"
                  src={logoPreview || `http://localhost:5000${profile.logo_path}`}
                  alt="Company logo preview"
                />
              )}
            </div>
            <button type="submit" className="btn primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save company profile'}
            </button>
          </form>

          {message && (
            <p className="notice" role="status">
              {message}
            </p>
          )}
        </div>

        <aside className="company-preview-col">
          <h2>Public company card preview</h2>
          <p className="muted small-text">Updates as you type.</p>
          <CompanyCard profile={profile} companyName={profile.company_name} />
        </aside>
      </div>
    </div>
  )
}

export default RecruiterProfile
