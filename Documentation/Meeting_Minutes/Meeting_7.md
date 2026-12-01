# Team Meeting Minutes

**Project:** CareerConnect – Job Search and Application Tracking Platform  
**Date:** 2026-11-29  
**Time:** 7:00 PM to 7:50 PM  
**Location:** Discord

## Attendance

- Yassen Hegazy — Present
- Julia Kyrychuk — Present
- Noor Rabie — Present
- Jose David Torres — Present
- Michel Yosufov — Present

## Sprint Discussions

- **Progress Update:** Reviewed the notification dropdown, saved-job functionality, automated tests, and PR review configuration.
- **Sprint 4 Planning:** Prioritized remaining test gaps, saved-job deadline reminders, security fixes, and final documentation.
- **Requirements & AI Logs:** Discussed recording validation results in PRs, completing reviewer checklists, and updating AI usage logs.
- **Blockers:** Some AI-service functions lack direct tests, and saved-job reminders still require integration and acceptance testing.

## Decisions Made

- Raise the global backend coverage threshold to 80%.
- Assign missing tests according to module ownership.
- Require one non-author approval and passing CI checks on `main`.
- Use the review rota to distribute review responsibilities.
- Keep security fixes and repository-wide formatting in separate PRs.

## Action Items

- **Complete coverage configuration, badge, and threshold verification** — Assigned to: Yassen — Due: 2026-12-01
- **Add missing AI and resume-service tests** — Assigned to: Noor — Due: 2026-12-01
- **Review dashboard tests and documentation** — Assigned to: Julia — Due: 2026-12-01
- **Complete saved-job reminder integration and tests** — Assigned to: Jose David and Yassen — Due: 2026-12-02
- **Address static-analysis findings and finalize coding standards** — Assigned to: Michel — Due: 2026-12-02
- **Collect acceptance evidence and update issue statuses** — Assigned to: All members — Due: 2026-12-02
