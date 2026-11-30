const express = require('express')
const mongoose = require('mongoose')
const SavedJob = require('../models/SavedJob')
const Job = require('../models/Job')
const User = require('../models/User')
const requireAuth = require('../middleware/auth')

const router = express.Router()

// All saved-job endpoints require a logged-in job seeker.
router.use(requireAuth)

router.use(async (req, res, next) => {
  try {
    const user = await User.findById(req.userId).select('role')

    if (!user || user.role !== 'jobseeker') {
      return res.status(403).json({ message: 'Job seekers only' })
    }

    next()
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Could not verify user' })
  }
})

// GET /api/saved-jobs
// Return this user's saved jobs, newest first.
router.get('/', async (req, res) => {
  try {
    const savedJobs = await SavedJob.find({ user_id: req.userId })
      .populate('job_id')
      .sort({ saved_at: -1, _id: -1 })
      .lean()

    res.json(savedJobs)
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Could not load saved jobs' })
  }
})

// Validate job IDs for save and unsave requests.
router.param('jobId', (req, res, next, jobId) => {
  if (!mongoose.isValidObjectId(jobId)) {
    return res.status(400).json({ message: 'Invalid job ID' })
  }

  next()
})

// PUT /api/saved-jobs/:jobId
// Repeating this request does not create duplicate saved jobs.
router.put('/:jobId', async (req, res) => {
  try {
    const job = await Job.findById(req.params.jobId)

    if (!job) {
      return res.status(404).json({ message: 'Job not found' })
    }

    if (
      job.status !== 'open' ||
      (job.deadline && job.deadline <= new Date())
    ) {
      return res.status(409).json({
        message: 'This job is no longer available to save'
      })
    }

    await SavedJob.updateOne(
      {
        user_id: req.userId,
        job_id: job._id
      },
      {
        $setOnInsert: {
          user_id: req.userId,
          job_id: job._id,
          saved_at: new Date()
        }
      },
      {
        upsert: true,
        runValidators: true
      }
    )

    res.json({ message: 'Job saved', saved: true })
  } catch (err) {
    // Concurrent save requests can hit the unique index.
    // The job is already saved, so return success.
    if (err.code === 11000) {
      return res.json({ message: 'Job saved', saved: true })
    }

    console.error(err)
    res.status(500).json({ message: 'Could not save job' })
  }
})

// DELETE /api/saved-jobs/:jobId
// Only removes the current user's bookmark.
// Also works if the original job has been deleted.
router.delete('/:jobId', async (req, res) => {
  try {
    await SavedJob.deleteOne({
      user_id: req.userId,
      job_id: req.params.jobId
    })

    res.json({ message: 'Job unsaved', saved: false })
  } catch (err) {
    console.error(err)
    res.status(500).json({ message: 'Could not unsave job' })
  }
})

module.exports = router