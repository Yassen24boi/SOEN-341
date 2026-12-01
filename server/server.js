require('dotenv').config({ quiet: true })
const express = require('express')
const rateLimit = require('express-rate-limit')
const mongoose = require('mongoose')
const savedJobRoutes = require('./routes/savedJobRoutes')
const cors = require('cors')
const connectDB = require('./config/db')
const authRoutes = require('./routes/authRoutes')
const profileRoutes = require('./routes/profileRoutes')
const jobRoutes = require('./routes/jobRoutes')
const applicationRoutes = require('./routes/applicationRoutes')
const notificationRoutes = require('./routes/notificationRoutes')
const resumeRoutes = require('./routes/resumeRoutes')
const recruiterRoutes = require('./routes/recruiterRoutes')
const { startReminderJob, processReminders } = require('./services/reminderJob')
const path = require('path')

const app = express()

// Only connect to DB if not running tests
if (process.env.NODE_ENV !== 'test') {
  connectDB()
  startReminderJob()

  mongoose.connection.once('open', () => {
    processReminders(new Date()).catch((err) => {
      console.error('[reminderJob] Initial reminder execution failed:', err)
    })
  })
}

app.use(cors())
app.use(express.json())

// Rate limiting (US-44): general limit for the whole API, stricter for login/register
const rateLimitOptions = {
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip: () => process.env.NODE_ENV === 'test'
}

const apiLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 15 * 60 * 1000,
  limit: 300,
  message: { message: 'Too many requests, please try again later.' }
})

const authLimiter = rateLimit({
  ...rateLimitOptions,
  windowMs: 15 * 60 * 1000,
  limit: 30,
  message: { message: 'Too many login attempts, please try again later.' }
})

app.use('/api', apiLimiter)
app.use('/api/auth', authLimiter)

app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes)
app.use('/api/saved-jobs', savedJobRoutes)
app.use('/api/profile', profileRoutes)
app.use('/api/jobs', jobRoutes)
app.use('/api/notifications', notificationRoutes)
app.use('/api/applications', applicationRoutes)
app.use('/api/resumes', resumeRoutes)
app.use('/api/recruiter', recruiterRoutes)

// Only listen on port if NOT in test environment
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
}

// Export app for testing purposes
module.exports = app
