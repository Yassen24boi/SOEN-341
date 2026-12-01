# UI audit (US-49, Task 49.1)

Reviewed on 1 December 2026 in the browser at desktop width, as a student and as a recruiter, on: login, student home (applications), job list, job details, profile, saved jobs, recruiter home, create posting and company profile. Responsive behavior (tablet and mobile) is checked separately under Task 49.4.

## 1. Layout and spacing
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 1.1 | Content sits in a narrow centered column with large empty areas on both sides of the screen. | All pages | Medium |
| 1.2 | The column width differs from page to page (about 330 px on profile, 455 px on home, saved jobs and job details, 510 px on company profile, 695 px on job list and recruiter pages), so the layout jumps when navigating. | All pages | High |
| 1.3 | On the company profile page the form is narrower than the "Public company card preview" below it. | Company profile | Low |
| 1.4 | Job cards have a lot of empty space under the tags, so each card is taller than its content. | Job list | Low |
| 1.5 | Recruiter posting rows squeeze many chips (status, type, salary, deadline, counts) into one line at the top right. | Recruiter home | Medium |

## 2. Typography and contrast
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 2.1 | Body text, labels and links are very small (about 11 to 13 px). | All pages | High |
| 2.2 | Labels, secondary text and placeholders are dim grey or dark green on a near-black background, with low contrast. Examples: "Email:", "Password:", "New here?", "My CVs" heading, "Reset" button, chart axis labels. | Login, profile, job list, home | High |
| 2.3 | The login "Sign in" button has dark text on dark green, with low contrast. | Login | High |
| 2.4 | The page heading style differs: most pages have a small teal label above a large title, but "My Profile" has no label and a different heading style. | Profile | Medium |

## 3. Buttons and controls
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 3.1 | Buttons are not a consistent set: teal filled (Apply now, Show my matches), outlined (Back, Get AI feedback), full width (Save company profile), plus a white "Download", a different green "Preview" and a red filled "Delete" on the profile card. | Profile, job details, forms | High |
| 3.2 | The profile CV card is a white card with dark text inside a dark theme, so it clashes with every other card. | Profile | High |
| 3.3 | Native browser controls are not themed: the file picker ("Choose file / No file chosen"), the date input (`yyyy-mm-dd`), and dropdowns. | Company profile, create posting, filters | Medium |
| 3.4 | Destructive actions look different in different places: red text on recruiter rows, red filled button on the profile card. | Recruiter home, profile | Medium |

## 4. Forms and feedback
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 4.1 | The create posting form has placeholders instead of labels (except "Apply before"), so the field name disappears while typing. Company profile uses labels above fields. | Create posting | High |
| 4.2 | Labels are inconsistent: some end with a colon ("Email:", "Search:", "Filter by Status:"), others don't ("Company name *", "Your job title"). | Login, home, company profile | Low |
| 4.3 | Errors are shown with a native browser pop-up (`alert()`), for example "could not reach the server". | Login | High |

## 5. Wording and formats
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 5.1 | Capitalization differs: "Back to Job Board" vs "Back to job board"; "Full-time" vs "full-time". | Home, job details, job list, recruiter home | Low |
| 5.2 | Date formats differ: the form uses `yyyy-mm-dd`, the pages show `dd/mm/yyyy`, and the activity chart shows "14 Sept", "5 Oct" (and "Sept" is a different abbreviation from the others). | Posting form, job pages, home | Medium |
| 5.3 | The statistics are presented differently: student home uses boxed cards, recruiter home shows plain numbers. | Home, recruiter home | Medium |

## 6. Navigation
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 6.1 | The student "Home" menu item opens a page titled "My Job Applications", so the name doesn't match the page. | Student home | Medium |
| 6.2 | The page reached through "Home" starts with a "Back to Job Board" button, which is odd for a landing page. | Student home | Low |
| 6.3 | The "Recommended for you" block appears on both the home page and the job list. | Home, job list | Low |
| 6.4 | Notifications can only be reached through the bell icon. | Navbar | Low |

## Priorities for the redesign
1. Shared style guide: one page width, a type scale with larger text, tokens for colors and contrast (2.1, 2.2, 2.3, 1.2).
2. One button system with primary, secondary and danger variants, and a themed card and form style (3.1, 3.2, 3.4, 4.1).
3. Replace the pop-up errors with inline messages (4.3).
4. Wording and format cleanup (5.1, 5.2, 5.3, 6.1).