const express = require('express')
const request = require('supertest')
const jwt = require('jsonwebtoken')

jest.mock('../models/SavedJob', () => ({
  find: jest.fn(),
  updateOne: jest.fn(),
  deleteOne: jest.fn()
}))

jest.mock('../models/Job', () => ({
  findById: jest.fn()
}))

jest.mock('../models/User', () => ({
  findById: jest.fn()
}))

const SavedJob = require('../models/SavedJob')
const Job = require('../models/Job')
const User = require('../models/User')
const savedJobRoutes = require('../routes/savedJobRoutes')

const app = express()
app.use(express.json())
app.use('/api/saved-jobs', savedJobRoutes)

const userId = '507f1f77bcf86cd799439011'
const jobId = '507f1f77bcf86cd799439012'

let token

beforeEach(() => {
  jest.resetAllMocks()

  process.env.JWT_SECRET = 'saved-jobs-test-secret'
  token = jwt.sign({ userId }, process.env.JWT_SECRET)

  User.findById.mockReturnValue({
    select: jest.fn().mockResolvedValue({ role: 'jobseeker' })
  })

  Job.findById.mockResolvedValue({
    _id: jobId,
    status: 'open',
    deadline: null
  })
})

function authenticate(req) {
  return req.set('Authorization', `Bearer ${token}`)
}

describe('US-48: Saved jobs API', () => {
  test('requires authentication', async () => {
    const res = await request(app).get('/api/saved-jobs')

    expect(res.status).toBe(401)
    expect(SavedJob.find).not.toHaveBeenCalled()
  })

  test('rejects recruiters', async () => {
    User.findById.mockReturnValue({
      select: jest.fn().mockResolvedValue({ role: 'recruiter' })
    })

    const res = await authenticate(
      request(app).put(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(403)
    expect(SavedJob.updateOne).not.toHaveBeenCalled()
  })

  test('saves the job for the authenticated user using an upsert', async () => {
    SavedJob.updateOne.mockResolvedValue({ upsertedCount: 1 })

    const res = await authenticate(
      request(app).put(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(200)
    expect(res.body.saved).toBe(true)

    expect(SavedJob.updateOne).toHaveBeenCalledWith(
      { user_id: userId, job_id: jobId },
      {
        $setOnInsert: {
          user_id: userId,
          job_id: jobId,
          saved_at: expect.any(Date)
        }
      },
      { upsert: true, runValidators: true }
    )
  })

  test('duplicate save requests return success', async () => {
    SavedJob.updateOne.mockRejectedValue({ code: 11000 })

    const res = await authenticate(
      request(app).put(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(200)
    expect(res.body.saved).toBe(true)
  })

  test('lists only the authenticated user saved jobs', async () => {
    const records = [{
      _id: 'saved-record',
      user_id: userId,
      job_id: { _id: jobId, title: 'Software Developer' }
    }]

    const query = {
      populate: jest.fn().mockReturnThis(),
      sort: jest.fn().mockReturnThis(),
      lean: jest.fn().mockResolvedValue(records)
    }

    SavedJob.find.mockReturnValue(query)

    const res = await authenticate(
      request(app).get('/api/saved-jobs')
    )

    expect(res.status).toBe(200)
    expect(res.body).toEqual(records)
    expect(SavedJob.find).toHaveBeenCalledWith({ user_id: userId })
    expect(query.populate).toHaveBeenCalledWith('job_id')
  })

  test('unsaves only the authenticated user bookmark', async () => {
    SavedJob.deleteOne.mockResolvedValue({ deletedCount: 1 })

    const res = await authenticate(
      request(app).delete(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(200)
    expect(res.body.saved).toBe(false)

    expect(SavedJob.deleteOne).toHaveBeenCalledWith({
      user_id: userId,
      job_id: jobId
    })
  })

  test('rejects an invalid job ID', async () => {
    const res = await authenticate(
      request(app).put('/api/saved-jobs/invalid')
    )

    expect(res.status).toBe(400)
    expect(SavedJob.updateOne).not.toHaveBeenCalled()
  })

  test('returns 404 for a missing job', async () => {
    Job.findById.mockResolvedValue(null)

    const res = await authenticate(
      request(app).put(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(404)
    expect(SavedJob.updateOne).not.toHaveBeenCalled()
  })

  test.each(['closed', 'archived'])(
    'rejects saving a %s job',
    async status => {
      Job.findById.mockResolvedValue({ _id: jobId, status })

      const res = await authenticate(
        request(app).put(`/api/saved-jobs/${jobId}`)
      )

      expect(res.status).toBe(409)
      expect(SavedJob.updateOne).not.toHaveBeenCalled()
    }
  )

  test('rejects saving a job with a past deadline', async () => {
    Job.findById.mockResolvedValue({
      _id: jobId,
      status: 'open',
      deadline: new Date('2000-01-01')
    })

    const res = await authenticate(
      request(app).put(`/api/saved-jobs/${jobId}`)
    )

    expect(res.status).toBe(409)
    expect(SavedJob.updateOne).not.toHaveBeenCalled()
  })
})