# Sprint 4 E2E Demo Script

The demo data is synthetic and intended only for the isolated E2E database.

## Prepare

From the repository root, start a local MongoDB instance, then run:

```powershell
$env:E2E_DATABASE_URL = "mongodb://127.0.0.1:27017/careerconnect_e2e_test"
Set-Location client
npx playwright install chromium
npm run test:e2e
```

`npm run test:e2e` automatically seeds the database before starting the API.
The seed command refuses to run unless `E2E_DATABASE_URL` names exactly
`careerconnect_e2e_test`. It clears only E2E-namespaced users and their related
data, then creates the demo recruiter, demo seeker, company profile, seeded job,
application, and recruiter notification.

## Demo accounts

| Role | Email | Password |
|---|---|---|
| Recruiter | `demo.recruiter@e2e.careerconnect.test` | `E2E-Recruiter-123` |
| Job seeker | `demo.seeker@e2e.careerconnect.test` | `E2E-Seeker-123` |

These are fixed test-only credentials. Do not reuse them outside the local or CI
E2E database.

## Flow 1 — Apply and review a status change

1. Register a new job seeker account.
2. Upload the supplied test resume.
3. Open the seeded Frontend Engineer posting and submit an application.
4. Sign in as the demo recruiter and open applications for the seeded posting.
5. Change the new applicant's status to **Under Review**.
6. Sign back in as the applicant and confirm the status appears in application
   history.

## Flow 2 — Post a job and send an interview invitation

1. Sign in as the demo recruiter and create a job posting.
2. Sign in as the demo job seeker and apply to that posting with the seeded CV.
3. Sign back in as the recruiter and open the candidate's application.
4. Select **Interview**, choose a future date and time, and send an invitation.
5. Sign back in as the job seeker and confirm the application is marked
   **Interview** and the invitation link appears in application history.
