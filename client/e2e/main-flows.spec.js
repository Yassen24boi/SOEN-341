import { randomUUID } from 'node:crypto'
import { expect, request, test } from '@playwright/test'

const API_URL = 'http://127.0.0.1:5000'
const DEMO_RECRUITER_EMAIL = 'demo.recruiter@e2e.careerconnect.test'
const DEMO_RECRUITER_PASSWORD = 'E2E-Recruiter-123'
const DEMO_SEEKER_EMAIL = 'demo.seeker@e2e.careerconnect.test'
const DEMO_SEEKER_PASSWORD = 'E2E-Seeker-123'
const SEEDED_JOB_TITLE = 'E2E Seed: Frontend Engineer'
const testResume = Buffer.from('%PDF-1.4\n% Synthetic E2E resume fixture\n%%EOF\n')

async function signIn(page, email, password) {
  await page.goto('/login')
  await page.getByLabel('Email:').fill(email)
  await page.getByLabel('Password:').fill(password)
  const loginResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/auth/login' && response.request().method() === 'POST'
  )
  await page.getByRole('button', { name: 'Sign In' }).click()
  const response = await loginResponse
  const body = await response.json()
  expect(response.status(), JSON.stringify(body)).toBe(200)
  await page.waitForURL((url) => url.pathname !== '/login')
}

async function expectApplicationInHistory(page, jobTitle, status) {
  const applicationsResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === '/api/applications' && response.request().method() === 'GET'
  )
  await page.goto('/applications')
  const response = await applicationsResponse
  expect(response.ok()).toBeTruthy()
  const applications = await response.json()
  expect(applications).toEqual(
    expect.arrayContaining([
      expect.objectContaining({
        status,
        job: expect.objectContaining({ title: jobTitle })
      })
    ])
  )

  const seekerApplication = page.locator('.app-list .posting').filter({ hasText: jobTitle })
  await expect(seekerApplication).toBeVisible()
  await expect(seekerApplication.locator('.pill')).toHaveText(status)
}

async function getSeededJobId(api) {
  const response = await api.get(`${API_URL}/api/jobs?q=${encodeURIComponent('E2E Seed')}`)
  expect(response.ok()).toBeTruthy()
  const { jobs } = await response.json()
  const seededJob = jobs.find((job) => job.title === SEEDED_JOB_TITLE)
  expect(seededJob, 'the E2E seed job should exist').toBeTruthy()
  return seededJob._id
}

async function viewApplicationsFor(page, jobTitle, applicantEmail) {
  const posting = page.locator('.posting').filter({ hasText: jobTitle })
  await expect(posting).toBeVisible()
  await posting.getByRole('button', { name: 'View applications' }).click()
  const application = page.locator('.app-card').filter({ hasText: applicantEmail })
  await expect(application).toBeVisible()
  return application
}

test.beforeEach(async ({ page }) => {
  page.on('dialog', (dialog) => dialog.accept())
})

test('job seeker registers, applies, and sees a recruiter status update', async ({ page }) => {
  const email = `e2e-seeker-${randomUUID()}@example.test`
  const password = 'E2E-Seeker-123'
  const displayName = 'E2E Regression Seeker'
  const api = await request.newContext()

  try {
    await page.goto('/create-account')
    await page.getByLabel('Full Name:').fill(displayName)
    await page.getByLabel('Email:').fill(email)
    await page.getByLabel('Password:').fill(password)
    await page.getByLabel('I am a:').selectOption('jobseeker')
    const registrationResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/auth/register') && response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Create account' }).click()
    const registered = await registrationResponse
    const registrationBody = await registered.json()
    expect(registered.status(), JSON.stringify(registrationBody)).toBe(201)
    await expect(page).toHaveURL(/\/profile\/edit$/)

    await page.locator('input[type="file"]').setInputFiles({
      name: `e2e-resume-${randomUUID()}.pdf`,
      mimeType: 'application/pdf',
      buffer: testResume
    })
    const uploadResponse = page.waitForResponse(
      (response) => response.url().endsWith('/api/profile/resume') && response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Upload CV' }).click()
    expect((await uploadResponse).ok()).toBeTruthy()
    await expect(page.locator('input[type="file"]')).toHaveValue('')

    const jobId = await getSeededJobId(api)
    await page.goto(`/jobs/${jobId}`)
    await page.getByRole('button', { name: 'Apply now' }).click()
    await expect(page.getByRole('heading', { name: 'Select CV for Application' })).toBeVisible()
    const applicationResponse = page.waitForResponse(
      (response) => response.url().endsWith(`/api/jobs/${jobId}/apply`) && response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Confirm application' }).click()
    expect((await applicationResponse).status()).toBe(201)
    await expect(page.getByRole('heading', { name: 'Application submitted' })).toBeVisible()

    await page.getByRole('button', { name: 'Logout' }).click()
    await signIn(page, DEMO_RECRUITER_EMAIL, DEMO_RECRUITER_PASSWORD)
    await expect(page).toHaveURL(/\/recruiter$/)

    const application = await viewApplicationsFor(page, SEEDED_JOB_TITLE, email)
    await application.click()
    await expect(page).toHaveURL(/\/recruiter\/applications\//)
    await page.locator('#detail-app-status').selectOption('Under Review')
    await expect(page.locator('#detail-app-status')).toHaveValue('Under Review')

    await page.getByRole('button', { name: 'Logout' }).click()
    await signIn(page, email, password)
    await expectApplicationInHistory(page, SEEDED_JOB_TITLE, 'Under Review')
  } finally {
    await api.dispose()
  }
})

test('recruiter posts a job, reviews an application, and sends an interview invitation', async ({ page }) => {
  const jobTitle = `E2E Regression Posting ${randomUUID()}`
  const api = await request.newContext()
  const tomorrow = new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)
  const interviewDate = [
    tomorrow.getFullYear(),
    String(tomorrow.getMonth() + 1).padStart(2, '0'),
    String(tomorrow.getDate()).padStart(2, '0')
  ].join('-')

  try {
    await signIn(page, DEMO_RECRUITER_EMAIL, DEMO_RECRUITER_PASSWORD)
    await expect(page).toHaveURL(/\/recruiter$/)
    await page.getByRole('link', { name: 'Dashboard' }).click()
    await expect(page.getByRole('heading', { name: 'Create a job posting' })).toBeVisible()
    await page.getByRole('textbox', { name: 'Job title' }).fill(jobTitle)
    await page.getByRole('textbox', { name: 'Company' }).fill('E2E Demo Company')
    await page
      .getByRole('textbox', { name: 'Description' })
      .fill('A posting created by the end-to-end regression test.')

    const createdJobResponse = page.waitForResponse(
      (response) => new URL(response.url()).pathname === '/api/jobs' && response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Post job' }).click()
    const createdJob = await createdJobResponse
    expect(createdJob.status()).toBe(201)
    const job = await createdJob.json()
    await expect(page).toHaveURL(/\/recruiter$/)
    await expect(page.locator('.posting').filter({ hasText: jobTitle })).toBeVisible()

    await page.getByRole('button', { name: 'Logout' }).click()
    await signIn(page, DEMO_SEEKER_EMAIL, DEMO_SEEKER_PASSWORD)
    await expect(page).toHaveURL(/\/profile$/)
    await page.goto(`/jobs/${job._id}`)
    await page.getByRole('button', { name: 'Apply now' }).click()
    await expect(page.getByRole('heading', { name: 'Select CV for Application' })).toBeVisible()
    await page.getByRole('button', { name: 'Confirm application' }).click()
    await expect(page.getByRole('heading', { name: 'Application submitted' })).toBeVisible()

    await page.getByRole('button', { name: 'Logout' }).click()
    await signIn(page, DEMO_RECRUITER_EMAIL, DEMO_RECRUITER_PASSWORD)
    const application = await viewApplicationsFor(page, jobTitle, DEMO_SEEKER_EMAIL)
    await application.click()
    await expect(page).toHaveURL(/\/recruiter\/applications\//)
    await page.locator('#detail-app-status').selectOption('Interview')
    await expect(page.getByText('Invite E2E Demo Seeker to an interview')).toBeVisible()
    await page.getByLabel('Date').fill(interviewDate)
    await page.getByLabel('Time').fill('10:00')
    await page.getByLabel('Location or meeting link').fill('https://meet.example.test/e2e')

    const invitationResponse = page.waitForResponse(
      (response) =>
        /\/api\/applications\/[^/]+\/interview$/.test(response.url()) && response.request().method() === 'POST'
    )
    await page.getByRole('button', { name: 'Send invitation' }).click()
    expect((await invitationResponse).status()).toBe(201)
    await expect(page.getByRole('status')).toContainText('Interview invitation sent')
    await expect(page.locator('#detail-app-status')).toHaveValue('Interview')

    await page.getByRole('button', { name: 'Logout' }).click()
    await signIn(page, DEMO_SEEKER_EMAIL, DEMO_SEEKER_PASSWORD)
    await expectApplicationInHistory(page, jobTitle, 'Interview')
    const seekerApplication = page.locator('.app-list .posting').filter({ hasText: jobTitle })
    await expect(seekerApplication.getByRole('link', { name: 'https://meet.example.test/e2e' })).toBeVisible()
  } finally {
    await api.dispose()
  }
})
