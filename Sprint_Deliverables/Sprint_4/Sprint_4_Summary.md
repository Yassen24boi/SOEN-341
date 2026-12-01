# Sprint 4 Summary Report

**Project:** CareerConnect – Job Search and Application Tracking Platform  
**Course:** SOEN 341 – Software Process

### 1. Sprint Objectives

Sprint 4 focused on refining CareerConnect’s existing features, improving usability, expanding automated testing, and strengthening software quality practices. Key objectives included improving AI-assisted job-search functionality, introducing saved jobs, redesigning notification access, and establishing consistent code review, coding standards, and security analysis processes.

### 2. Features and Functionality Implemented

The notification interface was redesigned through **US-49**, replacing the separate Notifications navigation tab with a bell icon and unread-count badge. Users can open a compact dropdown without leaving their current page, view notifications, and mark individual or all notifications as read. The dropdown supports closing through an outside click or the Escape key. Frontend acceptance tests were added and passed.

Saved-job functionality was developed through **US-48**. Backend endpoints allow job seekers to save, unsave, and retrieve bookmarked postings. Bookmark controls were added to both job cards and individual posting pages, alongside a dedicated Saved Jobs page. Backend and frontend tests were added. Integration with saved-job deadline reminders remained outstanding at the last recorded update.

Testing improvements under **US-47** expanded backend coverage reporting to include services, database configuration, and the server entry point. The recorded CI run passed **192 tests across 11 suites**, achieving **88.16% line coverage**. The report identified additional testing needs in database connection handling, resume text extraction, and AI communication services.

Code review practices were strengthened through **US-45**, including a pull request checklist covering correctness, maintainability, security, performance, testing, and documentation. A team review rota was documented, and GitHub rules were configured to require an approving review and successful CI checks on `main`.

Additional quality work included CodeQL static analysis and input-validation fixes under **US-44**, alongside shared ESLint/Prettier configuration and contribution guidelines under **US-46**.

### 3. Team Innovation and Original Features

The notification dropdown made updates accessible within the user’s existing workflow. Combined with unread tracking and application navigation links, this improved access to recruitment activity.

Saved jobs introduced a way for job seekers to organize opportunities before applying. The platform also continued developing AI-assisted functionality, including job-specific resume feedback and personalized job recommendations.

### 4. Challenges and Resolutions

One challenge was integrating the notification dropdown without disrupting the navbar or dashboard layout. This was addressed through positioning and styling changes that allowed the panel to appear over the current page.

Another challenge involved isolating changes across feature branches. Creating clean branches from `develop` and transferring only the relevant commits helped prevent unrelated work from appearing in pull requests.

Expanded coverage reporting revealed gaps that were not visible in the earlier configuration. These findings supported module-specific testing assignments. Security scanning also identified input-validation concerns, leading to targeted fixes and follow-up work for remaining alerts.

### 5. Team Contributions

- **Yassen Hegazy:** Coordinated sprint work as Scrum Master, redesigned notification access, implemented saved-job functionality and associated tests, expanded coverage reporting, and established the PR review checklist, review rota, and branch protection configuration.
- **Noor Rabie:** Contributed AI and resume-related functionality, including job-specific feedback and recommendations. Remaining AI-service coverage gaps were identified for follow-up.
- **Michel Yosufov:** Contributed static analysis setup, input-validation security fixes, coding-standard tooling, and contribution documentation.
- **Julia Kyrychuk and Jose David Torres:** Their detailed Sprint 4 contributions should be added from their completed issues and merged pull requests before final submission.

### 6. Repository Reference

**GitHub Repository:** [Yassen24boi/SOEN-341](https://github.com/Yassen24boi/SOEN-341)

Remaining work includes confirming saved-job deadline reminders, completing identified test gaps, verifying the final coverage threshold and badge, and collecting acceptance evidence for the review process.
