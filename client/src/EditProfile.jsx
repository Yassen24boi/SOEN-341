import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'

function EditProfile() {
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [headline, setHeadline] = useState('')
  const [location, setLocation] = useState('')
  const [phone, setPhone] = useState('')
  const [summary, setSummary] = useState('')
  const [skills, setSkills] = useState('')
  const [portfolio, setPortfolio] = useState('')
  const [linkedin, setLinkedin] = useState('')
  const [github, setGithub] = useState('')
  const [experience, setExperience] = useState([])
  const [education, setEducation] = useState([])
  const [errors, setErrors] = useState({})

  const [resumeFile, setResumeFile] = useState(null)
  const [resumeLabel, setResumeLabel] = useState('')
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
        if (!res.ok) {
          alert(data.message || 'Could not load profile')
          return
        }
        setFullName(data.fullName || '')
        setEmail(data.email || '')
        setHeadline(data.headline || '')
        setLocation(data.location || '')
        setPhone(data.phone || '')
        setSummary(data.summary || '')
        setSkills(data.skills ? data.skills.join(', ') : '')
        setPortfolio(data.links?.portfolio || '')
        setLinkedin(data.links?.linkedin || '')
        setGithub(data.links?.github || '')

        // Format dates correctly for HTML date inputs (YYYY-MM-DD)
        const formattedExp = (data.experience || []).map((exp) => ({
          ...exp,
          from: exp.from ? exp.from.substring(0, 10) : '',
          to: exp.to ? exp.to.substring(0, 10) : ''
        }))
        setExperience(formattedExp)

        const formattedEdu = (data.education || []).map((edu) => ({
          ...edu,
          from: edu.from ? edu.from.substring(0, 10) : '',
          to: edu.to ? edu.to.substring(0, 10) : ''
        }))
        setEducation(formattedEdu)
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

  const addExperience = () => {
    setExperience([
      ...experience,
      { title: '', company: '', location: '', from: '', to: '', current: false, description: '' }
    ])
  }

  const removeExperience = (index) => {
    const newExp = [...experience]
    newExp.splice(index, 1)
    setExperience(newExp)
  }

  const addEducation = () => {
    setEducation([...education, { school: '', degree: '', fieldOfStudy: '', from: '', to: '', current: false }])
  }

  const removeEducation = (index) => {
    const newEdu = [...education]
    newEdu.splice(index, 1)
    setEducation(newEdu)
  }

  async function handleSaveProfile(e) {
    e.preventDefault()
    setErrors({})

    // Validate experience timeline constraints
    for (let i = 0; i < experience.length; i++) {
      const exp = experience[i]
      if (exp.from && exp.to && !exp.current) {
        if (new Date(exp.to) < new Date(exp.from)) {
          alert(`Experience #${i + 1}: End date cannot be before the start date.`)
          return
        }
      }
    }

    try {
      const payload = {
        fullName,
        email,
        headline,
        location,
        phone,
        summary,
        skills,
        links: { portfolio, linkedin, github },
        experience,
        education
      }

      const profileRes = await fetch('http://localhost:5000/api/profile', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      })
      const profileData = await profileRes.json()

      if (!profileRes.ok) {
        if (profileData.errors) setErrors(profileData.errors)
        else alert(profileData.message || 'Could not save profile')
        return
      }

      if (resumeFile) {
        const formData = new FormData()
        formData.append('resumeFile', resumeFile)

        const resumeRes = await fetch('http://localhost:5000/api/profile/resume', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          body: formData
        })
        const resumeData = await resumeRes.json()
        if (!resumeRes.ok) {
          alert(resumeData.message || 'Profile saved, but resume upload failed')
          return
        }
        setResumeFile(null)
      }

      alert('Profile saved!')
      navigate('/profile')
    } catch (err) {
      console.error(err)
      alert('Could not reach the server')
    }
  }

  const handleUploadResume = async (e) => {
    e.preventDefault()

    // Assuming you have a state named 'resumeFile' storing the selected file
    if (!resumeFile) return alert('Please select a file first.')

    const formData = new FormData()
    formData.append('resumeFile', resumeFile)

    // Append the label to the payload
    formData.append('label', resumeLabel || 'CV')

    try {
      const res = await fetch('http://localhost:5000/api/profile/resume', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` }, // Do NOT set Content-Type manually with FormData
        body: formData
      })

      if (res.ok) {
        setResumeLabel('') // Clear the input after success
        window.location.reload()
      } else {
        alert('Failed to upload CV')
      }
    } catch (err) {
      console.error(err)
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

  return (
    <form onSubmit={handleSaveProfile} className="profile-form">
      <h1>Edit Profile</h1>

      <div className="form-cols">
        <div className="form-col">
          <div className="form-row">
            <label htmlFor="fullName">Full Name:</label>
            <input id="fullName" type="text" value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>

          <div className="form-row">
            <label htmlFor="email">Email:</label>
            <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
          </div>

          <div className="form-row">
            <label htmlFor="headline">Headline:</label>
            <textarea id="headline" value={headline} onChange={(e) => setHeadline(e.target.value)} />
          </div>

          <div className="form-row">
            <label htmlFor="location">Location:</label>
            <input id="location" type="text" value={location} onChange={(e) => setLocation(e.target.value)} />
          </div>

          <div className="form-row">
            <label htmlFor="phone">Phone:</label>
            <div className="field-col">
              <input
                id="phone"
                type="text"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                aria-invalid={errors.phone ? 'true' : 'false'}
              />
              {errors.phone && <span className="error">{errors.phone}</span>}
            </div>
          </div>

          <div className="form-row">
            <label htmlFor="summary">Summary:</label>
            <textarea id="summary" value={summary} onChange={(e) => setSummary(e.target.value)} />
          </div>

          <div className="form-row">
            <label htmlFor="skills">Skills (comma separated):</label>
            <input id="skills" type="text" value={skills} onChange={(e) => setSkills(e.target.value)} />
          </div>

          <div className="form-row">
            <label htmlFor="portfolio">Portfolio URL:</label>
            <div className="field-col">
              <input
                id="portfolio"
                type="text"
                value={portfolio}
                onChange={(e) => setPortfolio(e.target.value)}
                aria-invalid={errors.portfolio ? 'true' : 'false'}
              />
              {errors.portfolio && <span className="error">{errors.portfolio}</span>}
            </div>
          </div>
        </div>

        <div className="form-col">
          {/* Experience Section */}
          <div className="profile-section">
            <h3>Experience</h3>
            {experience.map((exp, index) => (
              <div key={index} className="entry-card">
                <div className="entry-row">
                  <input
                    type="text"
                    placeholder="Job Title"
                    className="grow"
                    value={exp.title}
                    onChange={(e) => {
                      const newExp = [...experience]
                      newExp[index].title = e.target.value
                      setExperience(newExp)
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Company"
                    className="grow"
                    value={exp.company}
                    onChange={(e) => {
                      const newExp = [...experience]
                      newExp[index].company = e.target.value
                      setExperience(newExp)
                    }}
                  />
                </div>

                <div className="entry-row dates">
                  <div className="date-field">
                    <label htmlFor={`startDate-${index}`}>Start Date:</label>
                    <input
                      id={`startDate-${index}`}
                      type="date"
                      value={exp.from ? exp.from.substring(0, 10) : ''}
                      onChange={(e) => {
                        const newExp = [...experience]
                        newExp[index].from = e.target.value
                        setExperience(newExp)
                      }}
                    />
                  </div>

                  <div className="date-field">
                    <label htmlFor={`endDate-${index}`}>End Date:</label>
                    <input
                      id={`endDate-${index}`}
                      type="date"
                      value={exp.to && !exp.current ? exp.to.substring(0, 10) : ''}
                      disabled={exp.current}
                      onChange={(e) => {
                        const newExp = [...experience]
                        newExp[index].to = e.target.value
                        setExperience(newExp)
                      }}
                    />
                  </div>

                  <div className="check-row">
                    <input
                      type="checkbox"
                      id={`current-${index}`}
                      checked={exp.current}
                      onChange={(e) => {
                        const newExp = [...experience]
                        newExp[index].current = e.target.checked
                        if (e.target.checked) newExp[index].to = ''
                        setExperience(newExp)
                      }}
                    />
                    <label htmlFor={`current-${index}`}>I still work here</label>
                  </div>
                </div>
                <button type="button" className="btn danger small remove" onClick={() => removeExperience(index)}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className="btn small" onClick={addExperience}>
              + Add Experience
            </button>
          </div>

          {/* Education Section */}
          <div className="profile-section">
            <h3>Education</h3>
            {education.map((edu, index) => (
              <div key={index} className="entry-card">
                <div className="entry-row">
                  <input
                    type="text"
                    placeholder="School"
                    className="grow"
                    value={edu.school}
                    onChange={(e) => {
                      const newEdu = [...education]
                      newEdu[index].school = e.target.value
                      setEducation(newEdu)
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Degree"
                    className="grow"
                    value={edu.degree}
                    onChange={(e) => {
                      const newEdu = [...education]
                      newEdu[index].degree = e.target.value
                      setEducation(newEdu)
                    }}
                  />
                  <input
                    type="text"
                    placeholder="Field of Study"
                    className="grow"
                    value={edu.fieldOfStudy}
                    onChange={(e) => {
                      const newEdu = [...education]
                      newEdu[index].fieldOfStudy = e.target.value
                      setEducation(newEdu)
                    }}
                  />
                </div>
                <button type="button" className="btn danger small remove" onClick={() => removeEducation(index)}>
                  Remove
                </button>
              </div>
            ))}
            <button type="button" className="btn small" onClick={addEducation}>
              + Add Education
            </button>
          </div>

          <div className="profile-section upload-box">
            <h3>Upload a New CV</h3>

            <div className="field-col">
              <label htmlFor="cvLabel" className="muted">
                CV Label (e.g., Software Engineer):
              </label>
              <input
                id="cvLabel"
                type="text"
                placeholder="e.g., Frontend CV"
                value={resumeLabel}
                onChange={(e) => setResumeLabel(e.target.value)}
              />
            </div>

            <input type="file" accept=".pdf,.doc,.docx" onChange={(e) => setResumeFile(e.target.files[0])} />

            <button type="button" className="btn" onClick={handleUploadResume}>
              Upload CV
            </button>
          </div>
        </div>
      </div>

      <div className="form-actions">
        <button type="submit" className="btn primary">
          Save Profile
        </button>
        <button type="button" className="btn" onClick={() => navigate('/profile')}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default EditProfile
