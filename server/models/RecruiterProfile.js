const mongoose = require('mongoose')

const recruiterProfileSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true
    },
    job_title: { type: String, trim: true, default: '' },
    company_name: { type: String, required: true, trim: true },
    company_website: { type: String, trim: true, default: '' },
    company_size: { type: String, trim: true, default: '' },
    company_description: { type: String, trim: true, default: '' },
    logo_path: { type: String, trim: true, default: '' }
  },
  { timestamps: true }
)

module.exports = mongoose.model('RecruiterProfile', recruiterProfileSchema, 'recruiter_profiles')
