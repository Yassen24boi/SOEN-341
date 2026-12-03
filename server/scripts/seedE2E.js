const fs = require('fs')
const path = require('path')
const mongoose = require('mongoose')
const Application = require('../models/Application')
const Interview = require('../models/Interview')
const Job = require('../models/Job')
const Notification = require('../models/Notification')
const Profile = require('../models/Profile')
const RecruiterProfile = require('../models/RecruiterProfile')
const User = require('../models/User')

const EXPECTED_DATABASE_NAME = 'careerconnect_e2e_test'
const UPLOAD_DIRECTORY = path.join(__dirname, '..', 'uploads')
const recruiterEmail = 'demo.recruiter@e2e.careerconnect.test'
const seekerEmail = 'demo.seeker@e2e.careerconnect.test'

function getE2EDatabaseUrl() {
  const databaseUrl = process.env.E2E_DATABASE_URL
  if (!databaseUrl) {
    throw new Error('E2E_DATABASE_URL must point to the dedicated E2E test database.')
  }

  const databaseName = decodeURIComponent(new URL(databaseUrl).pathname.slice(1))
  if (databaseName !== EXPECTED_DATABASE_NAME) {
    throw new Error(`Refusing to seed database "${databaseName}"; expected "${EXPECTED_DATABASE_NAME}".`)
  }

  return databaseUrl
}

async function clearE2EData() {
  const e2eUsers = await User.find({
    $or: [{ email: { $in: [recruiterEmail, seekerEmail] } }, { email: /^e2e-seeker-[\w-]+@example\.test$/ }]
  })
  const userIds = e2eUsers.map((user) => user._id)
  const jobs = await Job.find({
    $or: [{ recruiter: { $in: userIds } }, { title: /^E2E Seed:/ }]
  }).select('_id')
  const jobIds = jobs.map((job) => job._id)
  const applications = await Application.find({
    $or: [{ applicant: { $in: userIds } }, { job: { $in: jobIds } }]
  }).select('_id')
  const applicationIds = applications.map((application) => application._id)

  await Interview.deleteMany({ application: { $in: applicationIds } })
  await Notification.deleteMany({
    $or: [{ recipient: { $in: userIds } }, { job: { $in: jobIds } }, { application: { $in: applicationIds } }]
  })
  await Application.deleteMany({ _id: { $in: applicationIds } })
  await Job.deleteMany({ _id: { $in: jobIds } })
  await Profile.deleteMany({ user_id: { $in: userIds } })
  await RecruiterProfile.deleteMany({ user_id: { $in: userIds } })
  await User.deleteMany({ _id: { $in: userIds } })

  for (const filename of fs.readdirSync(UPLOAD_DIRECTORY)) {
    if (/^e2e-resume-[\w-]+\.pdf$/i.test(filename)) {
      fs.unlinkSync(path.join(UPLOAD_DIRECTORY, filename))
    }
  }
}

async function seed() {
  await mongoose.connect(getE2EDatabaseUrl())
  await clearE2EData()

  const [recruiter, seeker] = await Promise.all([
    User.create({
      fullName: 'E2E Demo Recruiter',
      email: recruiterEmail,
      password: 'E2E-Recruiter-123',
      role: 'recruiter'
    }),
    User.create({
      fullName: 'E2E Demo Seeker',
      email: seekerEmail,
      password: 'E2E-Seeker-123',
      role: 'jobseeker',
      resumes: [{ filename: 'demo-resume.pdf', label: 'Demo CV', isDefault: true }]
    })
  ])

  await Promise.all([
    RecruiterProfile.create({
      user_id: recruiter._id,
      job_title: 'Talent Acquisition Manager',
      company_name: 'E2E Demo Company',
      company_website: 'https://example.test',
      company_size: '1-10',
      company_description: 'Synthetic company data for E2E regression tests.'
    }),
    Profile.create({
      user_id: seeker._id,
      headline: 'E2E Demo Software Engineer',
      location: 'Montreal',
      skills: ['JavaScript', 'React', 'Node.js']
    })
  ])

  const job = await Job.create({
    recruiter: recruiter._id,
    title: 'E2E Seed: Frontend Engineer',
    company: 'E2E Demo Company',
    location: 'Montreal',
    category: 'Software',
    type: 'full-time',
    description: 'Seeded open posting used by the end-to-end regression suite.',
    requirements: 'React and JavaScript'
  })
  const application = await Application.create({
    job: job._id,
    applicant: seeker._id,
    resumeFilename: 'demo-resume.pdf'
  })

  await Notification.create({
    recipient: recruiter._id,
    type: 'new_application',
    message: 'A new candidate applied to the E2E Seed: Frontend Engineer posting.',
    application: application._id,
    job: job._id
  })

  console.log('E2E database seeded.')
  console.log(`Demo recruiter: ${recruiterEmail}`)
  console.log(`Demo seeker: ${seekerEmail}`)
  console.log(`Seed job: ${job.title} (${job._id})`)
}

seed()
  .catch((err) => {
    console.error('Could not seed E2E database:', err.message)
    process.exitCode = 1
  })
  .finally(async () => {
    if (mongoose.connection.readyState !== 0) {
      await mongoose.disconnect()
    }
  })
