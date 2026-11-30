const mongoose = require('mongoose')

const savedJobSchema = new mongoose.Schema({
  user_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  job_id: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Job',
    required: true
  },
  saved_at: {
    type: Date,
    default: Date.now
  }
})

// A user can save a particular job only once.
savedJobSchema.index(
  { user_id: 1, job_id: 1 },
  { unique: true }
)

savedJobSchema.index({ user_id: 1, saved_at: -1 })

module.exports = mongoose.model(
  'SavedJob',
  savedJobSchema,
  'saved_jobs'
)