const request = require('supertest')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const app = require('../server')
const User = require('../models/User')
const RecruiterProfile = require('../models/RecruiterProfile')
const Job = require('../models/Job')

jest.setTimeout(30000)

const RUN_ID = Date.now()

describe('Recruiter profile API', () => {
  let recruiter
  let otherRecruiter
  let jobSeeker
  let recruiterToken
  let otherRecruiterToken
  let jobSeekerToken

  const auth = (token) => ({ Authorization: `Bearer ${token}` })
  const validProfile = (overrides = {}) => ({
    job_title: 'Talent Acquisition Manager',
    company_name: 'Example Company',
    company_website: 'https://example.com',
    company_size: '50-200',
    company_description: 'A company hiring great people.',
    ...overrides
  })

  beforeAll(async () => {
    if (mongoose.connection.readyState === 0) {
      await mongoose.connect(process.env.DATABASE_URL || 'mongodb://127.0.0.1:27017/careerconnect_test', {
        serverSelectionTimeoutMS: 10000
      })
    }

    const makeUser = (name, role) => User.create({
      fullName: name,
      email: `recruiter-profile-${name.replace(/\s/g, '-')}-${RUN_ID}@example.com`,
      password: 'password123',
      role
    })

    ;[recruiter, otherRecruiter, jobSeeker] = await Promise.all([
      makeUser('Owner', 'recruiter'),
      makeUser('Other-Owner', 'recruiter'),
      makeUser('Job-Seeker', 'jobseeker')
    ])

    const secret = process.env.JWT_SECRET || 'secret_key'
    recruiterToken = jwt.sign({ userId: recruiter._id }, secret, { expiresIn: '1h' })
    otherRecruiterToken = jwt.sign({ userId: otherRecruiter._id }, secret, { expiresIn: '1h' })
    jobSeekerToken = jwt.sign({ userId: jobSeeker._id }, secret, { expiresIn: '1h' })
  })

  afterAll(async () => {
    const ids = [recruiter?._id, otherRecruiter?._id, jobSeeker?._id].filter(Boolean)
    await RecruiterProfile.deleteMany({ user_id: { $in: ids } })
    await Job.deleteMany({ recruiter: { $in: ids } })
    await User.deleteMany({ _id: { $in: ids } })
    if (mongoose.connection.readyState === 1) await mongoose.connection.close()
  })

  afterEach(async () => {
    if (recruiter?._id) await RecruiterProfile.deleteMany({ user_id: recruiter._id })
    if (otherRecruiter?._id) await RecruiterProfile.deleteMany({ user_id: otherRecruiter._id })
  })

  it('requires authentication and recruiter role', async () => {
    const anonymous = await request(app).get('/api/recruiter/profile')
    const jobSeekerResponse = await request(app)
      .get('/api/recruiter/profile')
      .set(auth(jobSeekerToken))

    expect(anonymous.statusCode).toBe(401)
    expect(jobSeekerResponse.statusCode).toBe(403)
  })

  it('returns only the authenticated recruiter profile and allows the owner to edit it', async () => {
    await RecruiterProfile.create({ user_id: otherRecruiter._id, ...validProfile({ company_name: 'Other Company' }) })

    const save = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .send(validProfile())
    const ownProfile = await request(app)
      .get('/api/recruiter/profile')
      .set(auth(recruiterToken))

    expect(save.statusCode).toBe(200)
    expect(save.body.company_name).toBe('Example Company')
    expect(String(save.body.user_id)).toBe(String(recruiter._id))
    expect(ownProfile.statusCode).toBe(200)
    expect(ownProfile.body.company_name).toBe('Example Company')

    const edit = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .send(validProfile({ company_name: 'Updated Company', user_id: otherRecruiter._id }))
    const otherProfile = await RecruiterProfile.findOne({ user_id: otherRecruiter._id })

    expect(edit.statusCode).toBe(200)
    expect(edit.body.company_name).toBe('Updated Company')
    expect(String(edit.body.user_id)).toBe(String(recruiter._id))
    expect(otherProfile.company_name).toBe('Other Company')
  })

  it('rejects invalid company URLs without creating or changing a profile', async () => {
    const invalid = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .send(validProfile({ company_website: 'not-a-valid-url' }))

    expect(invalid.statusCode).toBe(400)
    expect(invalid.body.errors.company_website).toBe('Invalid URL format')
    expect(await RecruiterProfile.findOne({ user_id: recruiter._id })).toBeNull()
  })

  it('uploads a company logo and rejects non-image files', async () => {
    const image = Buffer.from('fake png test data')
    const saved = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .field('company_name', 'Example Company')
      .field('company_website', 'https://example.com')
      .attach('logo', image, { filename: 'company.png', contentType: 'image/png' })

    expect(saved.statusCode).toBe(200)
    expect(saved.body.logo_path).toMatch(/^\/uploads\/[a-f0-9]+\.png$/)

    const invalid = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .field('company_name', 'Example Company')
      .attach('logo', Buffer.from('not an image'), { filename: 'company.txt', contentType: 'text/plain' })

    expect(invalid.statusCode).toBe(400)
    expect(invalid.body.message).toMatch(/JPG, PNG, GIF or WEBP/)

    const savedLogo = await RecruiterProfile.findOne({ user_id: recruiter._id })
    const logoFile = require('path').join(__dirname, '..', 'uploads', savedLogo.logo_path.replace('/uploads/', ''))
    await require('fs/promises').unlink(logoFile)
  })

  it('uses the saved company name on new jobs and includes the company card data in job details', async () => {
    await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .send(validProfile())

    const created = await request(app)
      .post('/api/jobs')
      .set(auth(recruiterToken))
      .send({
        title: `Recruiter Profile Job ${RUN_ID}`,
        company: 'Manually entered company',
        description: 'Details for the recruiter profile integration test'
      })
    const detail = await request(app).get(`/api/jobs/${created.body._id}`)

    expect(created.statusCode).toBe(201)
    expect(created.body.company).toBe('Example Company')
    expect(detail.statusCode).toBe(200)
    expect(detail.body.companyProfile.company_name).toBe('Example Company')
    expect(detail.body.companyProfile.company_website).toBe('https://example.com')
  })

  it('requires a company name', async () => {
    const response = await request(app)
      .put('/api/recruiter/profile')
      .set(auth(recruiterToken))
      .send(validProfile({ company_name: '   ' }))

    expect(response.statusCode).toBe(400)
    expect(response.body.errors.company_name).toBe('Company name is required')
    expect(await RecruiterProfile.findOne({ user_id: recruiter._id })).toBeNull()
  })
})