const Interview = require('../models/Interview');
const Job = require('../models/Job');
const Notification = require('../models/Notification');
const {
  INTERVIEW_WINDOW_MS,
  POSTING_WINDOW_MS,
  findDueReminders,
  processReminders,
} = require('../services/reminderJob');

jest.mock('../models/Interview');
jest.mock('../models/Job');
jest.mock('../models/Notification');

describe('Reminder Job Service (Tasks 31.1 - 31.4)', () => {
  const MOCK_NOW = new Date('2026-12-01T14:00:00.000Z');

  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(MOCK_NOW);
    jest.clearAllMocks();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  function mockLeanResult(docs) {
    return {
      lean: jest.fn().mockResolvedValue(docs),
    };
  }

  describe('Date window queries (Task 31.1)', () => {
    test('queries interviews within [now, now + 24h] and postings within [now, now + 3d]', async () => {
      Interview.find.mockReturnValue(mockLeanResult([]));
      Job.find.mockReturnValue(mockLeanResult([]));

      await findDueReminders(new Date());

      const expectedInterviewEnd = new Date(MOCK_NOW.getTime() + INTERVIEW_WINDOW_MS);
      const expectedPostingEnd = new Date(MOCK_NOW.getTime() + POSTING_WINDOW_MS);

      expect(Interview.find).toHaveBeenCalledWith({
        scheduledAt: { $gte: MOCK_NOW, $lte: expectedInterviewEnd },
        reminder_sent: { $ne: true },
      });

      expect(Job.find).toHaveBeenCalledWith({
        closingAt: { $gte: MOCK_NOW, $lte: expectedPostingEnd },
        reminder_sent: { $ne: true },
      });
    });

    test('shifts query windows accurately when the mocked clock advances', async () => {
      Interview.find.mockReturnValue(mockLeanResult([]));
      Job.find.mockReturnValue(mockLeanResult([]));

      // Advance mocked clock by 2 hours
      jest.advanceTimersByTime(2 * 60 * 60 * 1000);
      const twoHoursLater = new Date('2026-12-01T16:00:00.000Z');

      await findDueReminders(new Date());

      expect(Interview.find).toHaveBeenCalledWith({
        scheduledAt: {
          $gte: twoHoursLater,
          $lte: new Date('2026-12-02T16:00:00.000Z'),
        },
        reminder_sent: { $ne: true },
      });

      expect(Job.find).toHaveBeenCalledWith({
        closingAt: {
          $gte: twoHoursLater,
          $lte: new Date('2026-12-04T16:00:00.000Z'),
        },
        reminder_sent: { $ne: true },
      });
    });
  });

  describe('Recipient routing & reminder_sent flag (Tasks 31.2 & 31.3)', () => {
    test('sends interview reminders to seeker and closing posting reminders to recruiter, then marks reminder_sent = true', async () => {
      const dueInterviews = [
        {
          _id: 'int_101',
          title: 'Frontend Co-op Interview',
          seeker: 'seeker_1',
          application: 'app_55',
          job: 'job_10',
          scheduledAt: new Date(MOCK_NOW.getTime() + 12 * 60 * 60 * 1000),
          reminder_sent: false,
        },
        {
          _id: 'int_boundary',
          title: '24h Exact Boundary Interview',
          seeker: 'seeker_2',
          scheduledAt: new Date(MOCK_NOW.getTime() + 24 * 60 * 60 * 1000),
          reminder_sent: false,
        },
      ];

      const duePostings = [
        {
          _id: 'job_201',
          title: 'Full Stack Developer Intern',
          recruiter: 'recruiter_1',
          closingAt: new Date(MOCK_NOW.getTime() + 2 * 24 * 60 * 60 * 1000),
          reminder_sent: false,
        },
        {
          _id: 'job_boundary',
          title: '3d Exact Boundary Posting',
          recruiter: 'recruiter_2',
          closingAt: new Date(MOCK_NOW.getTime() + 3 * 24 * 60 * 60 * 1000),
          reminder_sent: false,
        },
      ];

      Interview.find.mockReturnValue(mockLeanResult(dueInterviews));
      Job.find.mockReturnValue(mockLeanResult(duePostings));
      Interview.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Job.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Notification.create.mockResolvedValue({ _id: 'notif_generated' });

      const summary = await processReminders(new Date());

      expect(summary).toEqual({
        interviewsProcessed: 2,
        postingsProcessed: 2,
        notificationsCreated: 4,
      });

      // Verify seeker notification for interview
      expect(Notification.create).toHaveBeenCalledWith({
        recipient: 'seeker_1',
        type: 'interview_reminder',
        application: 'app_55',
        job: 'job_10',
        reminderKey: 'interview:int_101:seeker_1',
        message: 'Reminder: Frontend Co-op Interview is scheduled within the next 24 hours.',
      });

      // Verify recruiter notification for closing posting
      expect(Notification.create).toHaveBeenCalledWith({
        recipient: 'recruiter_1',
        type: 'posting_deadline',
        job: 'job_201',
        reminderKey: 'deadline:job_201:recruiter_1',
        message: 'Reminder: Full Stack Developer Intern closes within 3 days.',
      });

      // Verify reminder_sent flags are updated on both models
      expect(Interview.updateOne).toHaveBeenCalledWith(
        { _id: 'int_101' },
        { $set: { reminder_sent: true } }
      );
      expect(Interview.updateOne).toHaveBeenCalledWith(
        { _id: 'int_boundary' },
        { $set: { reminder_sent: true } }
      );
      expect(Job.updateOne).toHaveBeenCalledWith(
        { _id: 'job_201' },
        { $set: { reminder_sent: true } }
      );
      expect(Job.updateOne).toHaveBeenCalledWith(
        { _id: 'job_boundary' },
        { $set: { reminder_sent: true } }
      );
    });
  });

  describe('No-duplicate rule (Tasks 31.3 & 31.4)', () => {
    test('does not send a second reminder on the next hourly tick after reminder_sent is set', async () => {
      const interview = {
        _id: 'int_once',
        title: 'Technical Screen',
        seeker: 'seeker_9',
        scheduledAt: new Date(MOCK_NOW.getTime() + 5 * 60 * 60 * 1000),
        reminder_sent: false,
      };

      const posting = {
        _id: 'job_once',
        title: 'Backend Co-op',
        recruiter: 'recruiter_9',
        closingAt: new Date(MOCK_NOW.getTime() + 48 * 60 * 60 * 1000),
        reminder_sent: false,
      };

      // First hourly run (14:00 UTC)
      Interview.find.mockReturnValueOnce(mockLeanResult([interview]));
      Job.find.mockReturnValueOnce(mockLeanResult([posting]));
      Interview.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Job.updateOne.mockResolvedValue({ modifiedCount: 1 });
      Notification.create.mockResolvedValue({ _id: 'notif_1' });

      const firstRun = await processReminders(new Date());
      expect(firstRun.notificationsCreated).toBe(2);
      expect(Notification.create).toHaveBeenCalledTimes(2);

      // Advance mocked clock by 1 hour (15:00 UTC); reminder_sent is now true so queries return []
      jest.advanceTimersByTime(60 * 60 * 1000);
      Interview.find.mockReturnValueOnce(mockLeanResult([]));
      Job.find.mockReturnValueOnce(mockLeanResult([]));

      const secondRun = await processReminders(new Date());
      expect(secondRun).toEqual({
        interviewsProcessed: 0,
        postingsProcessed: 0,
        notificationsCreated: 0,
      });
      expect(Notification.create).toHaveBeenCalledTimes(2);
    });

    test('gracefully ignores MongoDB duplicate key error (code 11000) without crashing', async () => {
      const duplicateInterview = {
        _id: 'int_race',
        title: 'Final Round',
        seeker: 'seeker_5',
        scheduledAt: new Date(MOCK_NOW.getTime() + 3 * 60 * 60 * 1000),
        reminder_sent: false,
      };

      Interview.find.mockReturnValueOnce(mockLeanResult([duplicateInterview]));
      Job.find.mockReturnValueOnce(mockLeanResult([]));

      const dupError = new Error('E11000 duplicate key error');
      dupError.code = 11000;
      Notification.create.mockRejectedValueOnce(dupError);
      Interview.updateOne.mockResolvedValueOnce({ modifiedCount: 1 });

      const summary = await processReminders(new Date());

      expect(summary).toEqual({
        interviewsProcessed: 1,
        postingsProcessed: 0,
        notificationsCreated: 0,
      });
      expect(Interview.updateOne).toHaveBeenCalledWith(
        { _id: 'int_race' },
        { $set: { reminder_sent: true } }
      );
    });
  });
});