require('dotenv').config({ quiet: true })
const express = require('express')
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
const {startReminderJob, processReminders} = require('./services/reminderJob')
const path = require('path')

const app = express()

// Only connect to DB if not running tests
if (process.env.NODE_ENV !== 'test') {
  connectDB()
  startReminderJob()

  mongoose.connection.once('open', () => {
    processReminders(new Date()).catch(err => {
      console.error('[reminderJob] Initial reminder execution failed:', err)
    })
  })
}

app.use(cors())
app.use(express.json())

app.use('/uploads', express.static(path.join(__dirname, 'uploads')))

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok' })
})

app.use('/api/auth', authRoutes);
app.use('/api/saved-jobs', savedJobRoutes)
app.use('/api/profile', profileRoutes);
app.use('/api/jobs', jobRoutes);
app.use('/api/notifications', notificationRoutes)
app.use('/api/applications', applicationRoutes);
app.use('/api/resumes', resumeRoutes)
app.use('/api/recruiter', recruiterRoutes)

// Only listen on port if NOT in test environment
if (process.env.NODE_ENV !== 'test') {
  const PORT = process.env.PORT || 5000
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`))
}

// Export app for testing purposes
module.exports = app