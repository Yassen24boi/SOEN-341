# UI audit (US-49, Task 49.1)

Reviewed on 1 December 2026 at 100% browser zoom and desktop width (about 1900 px), as a student and as a recruiter, on: login, create account, student home (applications), job list, job details, profile, saved jobs, notifications, recruiter home, create and edit posting, and company profile. Tablet and mobile widths are checked separately under Task 49.4. Screenshots of the current state are in `Documentation/ui-audit/`.

## 1. Layout and spacing
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 1.1 | The content column width changes from page to page: about 420 px (login, create account), 445 px (profile), 610 px (student home, job details, saved jobs), 680 px (company profile form), 930 px (job list, recruiter pages). The layout jumps when navigating. | All pages | High |
| 1.2 | On the company profile page the form is narrower than the "Public company card preview" below it. | Company profile | Low |
| 1.3 | Job cards have empty space under the tags, so each card is taller than its content. | Job list | Low |
| 1.4 | Recruiter posting rows squeeze many chips (status, type, salary, deadline, counts) into one line. | Recruiter home | Medium |
| 1.5 | The company card on job details shows only the name and a letter avatar, with empty space under it. | Job details | Low |

## 2. Typography and contrast
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 2.1 | Some text is much smaller than the rest: chart axis labels, chips and tags. | Home, job list, recruiter home | Medium |
| 2.2 | Some text has low contrast on the dark background: the "My CVs" heading, the "Reset" button, placeholders and secondary text. | Profile, job list, forms | Medium |
| 2.3 | The page heading style differs: most pages have a small teal label above a large title, but "My Profile" has no label and uses a different layout. The "My CVs" heading is centered while the rest is left-aligned. | Profile | Medium |

## 3. Buttons and controls
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 3.1 | Buttons are not a consistent set: teal filled (Apply now, Show my matches), outlined (Back, Edit, Close), full width (Save company profile), plus a white "Download", a different green "Preview" and a filled red "Delete" on the profile card. | Profile, job details, forms | High |
| 3.2 | The profile CV card is white with dark text inside a dark theme, so it clashes with every other card. | Profile | High |
| 3.3 | Destructive actions look different: red text (recruiter rows, Withdraw), filled red button (profile card). | Recruiter home, home, profile | Medium |
| 3.4 | Native browser controls are not themed: the file picker ("Choose file / No file chosen") and the date input (`yyyy-mm-dd`). | Company profile, posting forms | Medium |
| 3.5 | After clicking a menu item, a square teal focus box appears around it, while the current page uses an underline, so there are two different highlight styles. | Navbar | Low |

## 4. Forms and feedback
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 4.1 | The create and edit posting forms have placeholders instead of labels (except "Apply before"), so the field name disappears while typing. Company profile and the account forms use labels above fields. | Create and edit posting | High |
| 4.2 | Labels are inconsistent: some end with a colon ("Email:", "Search:", "Filter by Status:", "Full Name:"), others don't ("Company name *", "Your job title"). | Login, home, profile, company profile | Low |
| 4.3 | Errors and success messages use a native browser pop-up (`alert()`): "could not reach the server" and "Welcome back, m!". | Login | High |

## 5. Wording and formats
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 5.1 | Capitalization differs: "Back to Job Board" vs "Back to job board"; "Full-time" (job list) vs "full-time" (job details, recruiter home). | Home, job details, lists | Low |
| 5.2 | Date formats differ: the form uses `yyyy-mm-dd`, the pages show `dd/mm/yyyy`, the chart shows "14 Sept" and "5 Oct" ("Sept" is not the same abbreviation style as the rest), and notifications show seconds. | Posting forms, job pages, home, notifications | Medium |
| 5.3 | Statistics are presented differently: student home uses boxed cards, recruiter home shows plain numbers. | Home, recruiter home | Medium |
| 5.4 | Status names don't match: the stat cards use Pending, Interview, Offered, Rejected, while the breakdown below uses Applied, Under Review, Interview, Offered, Rejected, Withdrawn. | Student home | Medium |

## 6. Navigation
| # | Issue | Where | Priority |
| --- | --- | --- | --- |
| 6.1 | The student "Home" menu item opens a page titled "My Job Applications", so the name doesn't match the page. | Student home | Medium |
| 6.2 | The page reached through "Home" starts with a "Back to Job Board" button, which is odd for a landing page. | Student home | Low |
| 6.3 | The "Recommended for you" block appears on both the home page and the job list. | Home, job list | Low |

## Priorities for the redesign
1. Shared style guide: one page width, a type scale, and color tokens with enough contrast (1.1, 2.1, 2.2).
2. One button system with primary, secondary and danger variants, and a themed card and form style (3.1, 3.2, 3.3, 4.1).
3. Replace the pop-up messages with inline messages (4.3).
4. Wording, status and format cleanup (5.1 to 5.4, 6.1).