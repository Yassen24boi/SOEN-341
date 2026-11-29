const express = require('express')
const requireAuth = require('../middleware/auth')
const User = require('../models/User')
const Job = require('../models/Job')
const Application = require('../models/Application')
const Notification = require('../models/Notification')
const Profile = require('../models/Profile')
const RecruiterProfile = require('../models/RecruiterProfile')
const { extractResumeText } = require('../services/resumeText')
const { buildProfileSummary, preselectJobs, recommendJobs } = require('../services/jobMatching')
const { getCachedRecommendations, saveRecommendations } = require('../services/recommendationCache')
const jwt = require('jsonwebtoken')
const mongoose = require('mongoose')
const router = express.Router()
const multer = require('multer')
const path = require('path')

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, 'uploads/'),
  filename: (req, file, cb) => {
    const cleanName = file.originalname.replace(/\s+/g, '_')
    cb(null, `${Date.now()}_${cleanName}`)
  }
})

const upload = multer({
  storage,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const allowed = ['.pdf', '.doc', '.docx']
    if (allowed.includes(path.extname(file.originalname).toLowerCase())) {
      cb(null, true)
    } else {
      cb(new Error('Only PDF, DOC or DOCX files are allowed'))
    }
  }
})

const PAGE_SIZE = 10
const APPLICATION_STATUSES = ['Applied', 'Under Review', 'Interview', 'Offered', 'Rejected', 'Withdrawn']

// Turns characters like . or ( into plain text, so a search for "c++" doesn't break the query
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Job seekers only see jobs that are open and whose deadline hasn't passed (or that have no deadline)
function visibleJobsFilter() {
  return {
    status: 'open',
    $or: [{ deadline: null }, { deadline: { $gt: new Date() } }]
  }
}


// Returns the logged-in user's id if a valid token was sent, otherwise null.
// Unlike requireAuth, it never blocks the request: logged-out visitors can still see the page.
function getOptionalUserId(req) {
  const authHeader = req.headers.authorization || ''
  if (!authHeader.startsWith('Bearer ')) return null
  try {
    return jwt.verify(authHeader.split(' ')[1], process.env.JWT_SECRET).userId
  } catch (err) {
    return null
  }
}


async function requireRecruiter(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('role')
    if (!user || user.role !== 'recruiter') {
      return res.status(403).json({ message: 'Recruiters only' })
    }
    next()
  } catch (err) {
    res.status(500).json({ message: 'Server error' })
  }
}
async function getOwnedJob(req, res) {
  const job = await Job.findById(req.params.id)
  if (!job) {
    res.status(404).json({ message: 'Job not found' })
    return null
  }
  if (String(job.recruiter) !== String(req.userId)) {
    res.status(403).json({ message: 'Not your posting' })
    return null
  }
  return job
}
// US-08, US-09, US-10: list open jobs, 10 per page, with optional keyword search and filters
router.get('/', async (req, res) => {
  try {
    const q = String(req.query.q || '').trim()
    const location = String(req.query.location || '')
    const category = String(req.query.category || '')
    const type = String(req.query.type || '')
    const page = Math.max(parseInt(req.query.page) || 1, 1)

    // Every condition in this list must be true for a job to be returned
    const conditions = [visibleJobsFilter()]
    if (q) {
      const keyword = new RegExp(escapeRegex(q), 'i')
      conditions.push({ $or: [{ title: keyword }, { company: keyword }, { description: keyword }] })
    }
    if (location) conditions.push({ location })
    if (category) conditions.push({ category })
    if (type) conditions.push({ type })
    const filter = { $and: conditions }

    const total = await Job.countDocuments(filter)
    const jobs = await Job.find(filter)
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * PAGE_SIZE)
      .limit(PAGE_SIZE)
      .select('title company location category type salaryMin salaryMax salaryPeriod deadline createdAt')
      .lean()
    res.json({ jobs, page, totalPages: Math.ceil(total / PAGE_SIZE), total })
  } catch (err) {
    res.status(500).json({ message: 'Could not load jobs' })
  }
})
// US-10: the options for the filter dropdowns
router.get('/filters', async (req, res) => {
  try {
    const locations = await Job.distinct('location', visibleJobsFilter())
    res.json({
      locations: locations.filter(Boolean).sort(),
      categories: Job.JOB_CATEGORIES,
      types: Job.schema.path('type').enumValues
    })
  } catch (err) {
    res.status(500).json({ message: 'Could not load filters' })
  }
})


// US-34 / US-37: GET /api/jobs/recommended - the 5 open jobs that best match the logged-in user's profile and CV.
// This must stay above GET /:id, otherwise "recommended" would be treated as a job id.
// The AI ranks at most 40 jobs (keeps it fast), picked by relevance from at most 500 open jobs
const MAX_JOBS_TO_RANK = 40
const MAX_JOBS_TO_CONSIDER = 500
router.get('/recommended', requireAuth, async (req, res) => {
  try {
    const user = await User.findById(req.userId)
    if (!user) {
      return res.status(404).json({ message: 'User not found' })
    }
    const profile = await Profile.findOne({ user_id: req.userId }).lean()
    // The default CV (or the first one) gives the AI more information about the user
    const cv = user.resumes.find((r) => r.isDefault) || user.resumes[0]

    // Task 37.4: only open, non-expired jobs (so never closed or archived) that the user hasn't applied to yet.
    const appliedJobIds = await Application.distinct('job', { applicant: req.userId })
    const jobs = await Job.find({ ...visibleJobsFilter(), _id: { $nin: appliedJobIds } })
      .sort({ createdAt: -1, _id: -1 })
      .limit(MAX_JOBS_TO_CONSIDER)
      .lean()

    // Task 37.3: reuse the last recommendations unless the profile, the default CV or the job list changed.
    // Applying to a job removes it from the list, so that changes the key too (AT-37.2).
    const cacheKey = JSON.stringify([
      profile?.updatedAt || null,
      cv ? `${cv._id}:${cv.filename}` : null,
      jobs.map((job) => `${job._id}:${new Date(job.updatedAt).getTime()}`)
    ])
    const cached = getCachedRecommendations(req.userId, cacheKey)
    if (cached) {
      return res.json({ recommendations: cached, cached: true })
    }

    let cvText = ''
    if (cv) {
      try {
        cvText = await extractResumeText(cv.filename)
      } catch (err) {
        console.error('Could not read CV file:', err.message)
      }
    }

    // AT-34.2: with no skills and no CV there is nothing to match on
    const profileSummary = buildProfileSummary(profile, cvText)
    if (!profileSummary) {
      return res.status(422).json({
        needsProfile: true,
        message: 'Add your skills to your profile or upload a CV to get job recommendations.'
      })
    }

    const ranked = await recommendJobs(profileSummary, preselectJobs(profileSummary, jobs, MAX_JOBS_TO_RANK))
    // Send back only what a job card needs
    const recommendations = ranked.map(({ job, matchScore, reason }) => ({
      job: {
        _id: job._id,
        title: job.title,
        company: job.company,
        location: job.location,
        category: job.category,
        type: job.type
      },
      matchScore,
      reason
    }))
    saveRecommendations(req.userId, cacheKey, recommendations)
    res.json({ recommendations, cached: false })
  } catch (err) {
    console.error('Job recommendations failed:', err.message)
    res.status(503).json({ message: 'Recommendations are unavailable, try again later' })
  }
})
// Reads the optional salary fields from a request body (salaryMin, salaryMax, salaryPeriod).
// An empty value means "no salary", so it clears the field.
function readSalary(body) {
  const values = {}
  for (const key of ['salaryMin', 'salaryMax']) {
    if (body[key] === undefined) continue
    if (body[key] === null || body[key] === '') {
      values[key] = undefined
      continue
    }
    const amount = Number(body[key])
    if (!Number.isFinite(amount) || amount < 0) {
      return { error: 'Salary must be a positive number' }
    }
    values[key] = amount
  }
  if (body.salaryPeriod !== undefined) {
    if (!['yearly', 'hourly'].includes(body.salaryPeriod)) {
      return { error: 'Salary period must be yearly or hourly' }
    }
    values.salaryPeriod = body.salaryPeriod
  }
  return { values }
}

// Reads the optional deadline (a date like 2026-11-15). The posting stays open until the end of that day.
// An empty value means "no deadline", so it clears the field.
// A new or changed deadline must be in the future. Re-saving the same deadline is always allowed
// (so editing an old posting doesn't fail just because its deadline has passed).
function readDeadline(body, existingDeadline) {
  if (body.deadline === undefined) return { values: {} }
  if (body.deadline === null || body.deadline === '') return { values: { deadline: undefined } }
  const date = new Date(/^\d{4}-\d{2}-\d{2}$/.test(body.deadline) ? `${body.deadline}T23:59:59` : body.deadline)
  if (Number.isNaN(date.getTime())) return { error: 'Deadline must be a valid date' }
  const unchanged = existingDeadline && date.getTime() === new Date(existingDeadline).getTime()
  if (!unchanged && date.getTime() <= Date.now()) return { error: 'Deadline must be a future date.' }
  return { values: { deadline: date } }
}

// Reads the optional category (must be one of the known categories) and requirements text.
// An empty value clears the field.
function readExtras(body) {
  const values = {}
  if (body.category !== undefined) {
    if (body.category === null || body.category === '') {
      values.category = undefined
    } else if (!Job.JOB_CATEGORIES.includes(body.category)) {
      return { error: 'Category is not valid' }
    } else {
      values.category = body.category
    }
  }
  if (body.requirements !== undefined) {
    values.requirements = String(body.requirements ?? '').trim() || undefined
  }
  return { values }
}

router.post('/', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const { title, company, location, type, description } = req.body
    const recruiterProfile = await RecruiterProfile.findOne({ user_id: req.userId }).select('company_name').lean()
    const postingCompany = recruiterProfile?.company_name || company
    if (!title || !postingCompany || !description) {
      return res.status(400).json({ message: 'Title, company and description are required' })
    }
    const salary = readSalary(req.body)
    if (salary.error) return res.status(400).json({ message: salary.error })
    const { salaryMin, salaryMax } = salary.values
    if (salaryMin !== undefined && salaryMax !== undefined && salaryMin > salaryMax) {
      return res.status(400).json({ message: 'Minimum salary cannot be higher than the maximum' })
    }
    const deadline = readDeadline(req.body)
    if (deadline.error) return res.status(400).json({ message: deadline.error })
    const extras = readExtras(req.body)
    if (extras.error) return res.status(400).json({ message: extras.error })
    const job = await Job.create({ recruiter: req.userId, title, company: postingCompany, location, type, description, ...salary.values, ...deadline.values, ...extras.values })
    res.status(201).json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not create posting' })
  }
})
router.get('/mine', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const jobs = await Job.find({ recruiter: req.userId }).sort({ createdAt: -1 }).lean()
    const counts = await Application.aggregate([
      { $match: { job: { $in: jobs.map((j) => j._id) } } },
      { $group: { _id: '$job', count: { $sum: 1 } } }
    ])
    const countMap = Object.fromEntries(counts.map((c) => [String(c._id), c.count]))
    const byStatus = await Application.aggregate([
      { $match: { job: { $in: jobs.map((j) => j._id) } } },
      { $group: { _id: { job: '$job', status: '$status' }, count: { $sum: 1 } } }
    ])
    const statusMap = {}
    byStatus.forEach((c) => {
      const key = String(c._id.job)
      statusMap[key] = { ...(statusMap[key] || {}), [c._id.status]: c.count }
    })
    res.json(jobs.map((j) => ({
      ...j,
      applicationCount: countMap[String(j._id)] || 0,
      statusCounts: statusMap[String(j._id)] || {}
    })))
  } catch (err) {
    res.status(500).json({ message: 'Could not load postings' })
  }
})

router.post('/:id/apply', requireAuth, upload.single('coverLetterFile'), async (req, res) => {
  try {
    const job = await Job.findById(req.params.id)
    if (!job || job.status !== 'open' || (job.deadline && job.deadline <= new Date())) return res.status(404).json({ message: 'Job not available' })

    const { resumeFilename } = req.body
    const coverLetterFilename = req.file ? req.file.filename : null

    const app = await Application.create({
      job: job._id,
      applicant: req.userId,
      resumeFilename: resumeFilename || null,
      coverLetterFilename: coverLetterFilename

    })
    try {
      await Notification.create({ recipient: job.recruiter, type: 'new_application', message: `A new candidate applied to your "${job.title}" posting.`, application: app._id, job: job._id })
    } catch (notificationError) {
      console.error('Could not create recruiter notification:', notificationError)
    }

    const populatedApp = await Application.findById(app._id).populate('job', 'title')

    res.status(201).json({
      _id: populatedApp._id,
      jobTitle: populatedApp.job.title,
      createdAt: populatedApp.createdAt,
      status: populatedApp.status,
      resumeFilename: populatedApp.resumeFilename,
    })
  } catch (err) {
    if (err.code === 11000) return res.status(409).json({ message: 'Already applied' })
    res.status(500).json({ message: 'Could not apply' })
  }
})

router.get('/:id/applications', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    const filter = { job: job._id }
    const status = String(req.query.status || '')
    if (APPLICATION_STATUSES.includes(status)) filter.status = status
    const range = {}
    if (req.query.from) {
      const from = new Date(`${req.query.from}T00:00:00`)
      if (!Number.isNaN(from.getTime())) range.$gte = from
    }
    if (req.query.to) {
      const to = new Date(`${req.query.to}T23:59:59.999`)
      if (!Number.isNaN(to.getTime())) range.$lte = to
    }
    if (Object.keys(range).length) filter.createdAt = range
    const sort = String(req.query.sort || 'newest')

    const apps = await Application.find(filter)
      .sort({ createdAt: sort === 'oldest' ? 1 : -1 })
      .populate('applicant', '-password')
    if (sort === 'name') {
      apps.sort((a, b) => (a.applicant?.fullName || '').localeCompare(b.applicant?.fullName || ''))
    }
    res.json(apps)
  } catch (err) {
    res.status(500).json({ message: 'Could not load applications' })
  }
})

// US-11: full details of one job. If the user is logged in, also says whether they already applied.
// This must stay below GET /mine, otherwise "/mine" would be treated as a job id.
router.get('/:id', async (req, res) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) {
      return res.status(404).json({ message: 'Job not found' })
    }
    const job = await Job.findById(req.params.id).lean()
    if (!job) {
      return res.status(404).json({ message: 'Job not found' })
    }

    const userId = getOptionalUserId(req)
    const alreadyApplied = userId
      ? Boolean(await Application.exists({ job: job._id, applicant: userId }))
      : false
    const companyProfile = await RecruiterProfile.findOne({ user_id: job.recruiter })
      .select('job_title company_name company_website company_size company_description logo_path')
      .lean()
    res.json({ ...job, companyProfile, alreadyApplied })
  } catch (err) {
    res.status(500).json({ message: 'Could not load job' })
  }
})

router.put('/:id', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    const { title, company, location, type, description } = req.body
    if (title !== undefined) job.title = title
    if (company !== undefined) job.company = company
    if (location !== undefined) job.location = location
    if (type !== undefined) job.type = type
    if (description !== undefined) job.description = description
    const salary = readSalary(req.body)
    if (salary.error) return res.status(400).json({ message: salary.error })
    Object.assign(job, salary.values)
    const deadline = readDeadline(req.body, job.deadline)
    if (deadline.error) return res.status(400).json({ message: deadline.error })
    Object.assign(job, deadline.values)
    const extras = readExtras(req.body)
    if (extras.error) return res.status(400).json({ message: extras.error })
    Object.assign(job, extras.values)
    if (job.salaryMin !== undefined && job.salaryMax !== undefined && job.salaryMin > job.salaryMax) {
      return res.status(400).json({ message: 'Minimum salary cannot be higher than the maximum' })
    }
    await job.save()
    res.json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not update posting' })
  }
})
router.patch('/:id/status', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    if (!['open', 'closed', 'archived'].includes(req.body.status)) {
      return res.status(400).json({ message: 'Status must be open, closed or archived' })
    }
    job.status = req.body.status
    job.archivedAt = req.body.status === 'archived' ? new Date() : undefined
    await job.save()
    res.json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not change status' })
  }
})
// US-17: close a posting (owner only)
router.patch('/:id/close', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    job.status = 'closed'
    job.archivedAt = undefined
    await job.save()
    res.json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not close posting' })
  }
})
router.delete('/:id', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    await Application.deleteMany({ job: job._id })
    await job.deleteOne()
    res.json({ message: 'Posting deleted' })
  } catch (err) {
    res.status(500).json({ message: 'Could not delete posting' })
  }
})
// US-21: archive and restore a posting (owner only)
router.patch('/:id/archive', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    job.status = 'archived'
    job.archivedAt = new Date()
    await job.save()
    res.json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not archive posting' })
  }
})
router.patch('/:id/restore', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const job = await getOwnedJob(req, res)
    if (!job) return
    if (job.status !== 'archived') {
      return res.status(400).json({ message: 'Only archived postings can be restored' })
    }
    job.status = 'closed'
    job.archivedAt = undefined
    await job.save()
    res.json(job)
  } catch (err) {
    res.status(500).json({ message: 'Could not restore posting' })
  }
})

module.exports = router