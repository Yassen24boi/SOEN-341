const cron = require('node-cron')
const Interview = require('../models/Interview')
const Job = require('../models/Job')
const Notification = require('../models/Notification')

const HOUR_MS = 60 * 60 * 1000
const INTERVIEW_WINDOW_MS = 24 * HOUR_MS;
const POSTING_WINDOW_MS = 3 * 24 * HOUR_MS;
const CRON_EXPRESSION = '0 * * * *' // every hour, at minute 0

function resolveSeekerId(interview) {
    return interview.seeker || interview.candidate || interview.candidateId || interview.userId || null;  
}
function resolveRecruiterId(posting){
    return posting.recruiter || posting.postedBy || posting.employer || posting.userId || null;
}

async function findDueReminders(now = new Date()) {
  const interviewWindowEnd = new Date(now.getTime() + INTERVIEW_WINDOW_MS);
  const postingWindowEnd = new Date(now.getTime() + POSTING_WINDOW_MS);

  const [interviews, closingPostings] = await Promise.all([
    Interview.find({
      scheduledAt: { $gte: now, $lte: interviewWindowEnd },
      reminder_sent: { $ne: true },
    }).lean(),
    Job.find({
      closingAt: { $gte: now, $lte: postingWindowEnd },
      reminder_sent: { $ne: true },
    }).lean(),
  ]);

  return { interviews, closingPostings };
}

async function createReminderNotification(payload) {
  try {
    return await Notification.create(payload);
  } catch (err) {
    if (err && err.code === 11000) {
      return null;
    }
    throw err;
  }
}

/**
 * Tasks 31.2 & 31.3: Notify seeker for upcoming interviews and recruiter for closing postings,
 * then set reminder_sent = true so each reminder is sent only once.
 */
async function processReminders(now = new Date()) {
  const { interviews, closingPostings } = await findDueReminders(now);
  let notificationsCreated = 0;

  for (const interview of interviews) {
    const seekerId = resolveSeekerId(interview);

    if (seekerId) {
      const interviewLabel = interview.title || interview.roleTitle || 'your upcoming interview';
      const created = await createReminderNotification({
        recipient: seekerId,
        type: 'interview_reminder',
        application: interview.application || null,
        job: interview.job || null,
        reminderKey: `interview:${interview._id}:${seekerId}`,
        message: `Reminder: ${interviewLabel} is scheduled within the next 24 hours.`,
      });

      if (created) {
        notificationsCreated += 1;
      }
    }

    await Interview.updateOne(
      { _id: interview._id },
      { $set: { reminder_sent: true } }
    );
  }

  for (const posting of closingPostings) {
    const recruiterId = resolveRecruiterId(posting);

    if (recruiterId) {
      const postingLabel = posting.title || 'Your job posting';
      const created = await createReminderNotification({
        recipient: recruiterId,
        type: 'posting_deadline',
        job: posting._id,
        reminderKey: `deadline:${posting._id}:${recruiterId}`,
        message: `Reminder: ${postingLabel} closes within 3 days.`,
      });

      if (created) {
        notificationsCreated += 1;
      }
    }

    await Job.updateOne(
      { _id: posting._id },
      { $set: { reminder_sent: true } }
    );
  }

  return {
    interviewsProcessed: interviews.length,
    postingsProcessed: closingPostings.length,
    notificationsCreated,
  };
}

function startReminderJob() {
  return cron.schedule(CRON_EXPRESSION, async () => {
    try {
      await processReminders(new Date());
    } catch (err) {
      console.error('[reminderJob] Hourly reminder execution failed:', err);
    }
  });
}

module.exports = {
  CRON_EXPRESSION,
  INTERVIEW_WINDOW_MS,
  POSTING_WINDOW_MS,
  findDueReminders,
  processReminders,
  startReminderJob,
};