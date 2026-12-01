const express = require('express')
const multer = require('multer')
const path = require('path')
const fs = require('fs/promises')
const crypto = require('crypto')
const requireAuth = require('../middleware/auth')
const User = require('../models/User')
const RecruiterProfile = require('../models/RecruiterProfile')
const { isValidUrl } = require('../utils/profileValidation')

const router = express.Router()
const uploadDirectory = path.join(__dirname, '..', 'uploads')
const imageTypes = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.gif': 'image/gif',
  '.webp': 'image/webp'
}
const logoUpload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, callback) => {
    const extension = path.extname(file.originalname).toLowerCase()
    if (imageTypes[extension] === file.mimetype) return callback(null, true)
    callback(new Error('Logo must be a JPG, PNG, GIF or WEBP image'))
  }
})

const profileFields = ['job_title', 'company_name', 'company_website', 'company_size', 'company_description']
const responseFields = [...profileFields, 'logo_path']

function handleLogoUpload(req, res, next) {
  logoUpload.single('logo')(req, res, (err) => {
    if (!err) return next()
    return res.status(400).json({ message: err.message })
  })
}

function localLogoPath(logoPath) {
  if (!logoPath || !logoPath.startsWith('/uploads/')) return null
  const filename = path.basename(logoPath)
  if (filename !== logoPath.slice('/uploads/'.length)) return null
  return path.join(uploadDirectory, filename)
}

async function requireRecruiter(req, res, next) {
  try {
    const user = await User.findById(req.userId).select('role')
    if (!user || user.role !== 'recruiter') {
      return res.status(403).json({ message: 'Recruiters only' })
    }
    next()
  } catch (err) {
    console.error('Could not verify recruiter role:', err.message)
    res.status(500).json({ message: 'Could not verify recruiter role' })
  }
}

router.get('/profile', requireAuth, requireRecruiter, async (req, res) => {
  try {
    const profile = await RecruiterProfile.findOne({ user_id: req.userId }).lean()
    res.json(profile || Object.fromEntries(responseFields.map((field) => [field, ''])))
  } catch (err) {
    console.error('Could not load recruiter profile:', err.message)
    res.status(500).json({ message: 'Could not load recruiter profile' })
  }
})

router.put('/profile', requireAuth, requireRecruiter, handleLogoUpload, async (req, res) => {
  const errors = {}
  const values = {}

  for (const field of profileFields) {
    const value = req.body[field]
    if (value !== undefined && value !== null && typeof value !== 'string') {
      errors[field] = 'Must be text'
    }
    values[field] = typeof value === 'string' ? value.trim() : ''
  }

  if (!values.company_name) errors.company_name = 'Company name is required'
  if (values.company_website && !isValidUrl(values.company_website)) {
    errors.company_website = 'Invalid URL format'
  }
  if (Object.keys(errors).length) return res.status(400).json({ errors })

  let newLogoPath
  try {
    const currentProfile = await RecruiterProfile.findOne({ user_id: req.userId })
    if (req.file) {
      const extension = path.extname(req.file.originalname).toLowerCase()
      const allowedExtensions = ['.png', '.jpg', '.jpeg', '.gif', '.webp']
      if (!allowedExtensions.includes(extension)) {
        return res.status(400).json({ errors: { logo: 'Logo must be a PNG, JPG, GIF or WEBP image' } })
      }
      const filename = `${crypto.randomBytes(16).toString('hex')}${extension}`
      await fs.writeFile(path.join(uploadDirectory, filename), req.file.buffer)
      newLogoPath = `/uploads/${filename}`
    }

    const profile = await RecruiterProfile.findOneAndUpdate(
      { user_id: req.userId },
      {
        $set: {
          ...values,
          user_id: req.userId,
          logo_path: newLogoPath || currentProfile?.logo_path || ''
        }
      },
      { returnDocument: 'after', upsert: true, runValidators: true, setDefaultsOnInsert: true }
    )

    if (newLogoPath && currentProfile?.logo_path) {
      const oldLogoFile = localLogoPath(currentProfile.logo_path)
      if (oldLogoFile)
        await fs.unlink(oldLogoFile).catch((err) => {
          if (err.code !== 'ENOENT') console.error('Could not remove previous company logo:', err.message)
        })
    }

    res.json(profile)
  } catch (err) {
    if (newLogoPath) {
      await fs.unlink(path.join(uploadDirectory, path.basename(newLogoPath))).catch((cleanupError) => {
        if (cleanupError.code !== 'ENOENT')
          console.error('Could not remove unsaved company logo:', cleanupError.message)
      })
    }
    console.error('Could not save recruiter profile:', err.message)
    res.status(500).json({ message: 'Could not save recruiter profile' })
  }
})

module.exports = router
