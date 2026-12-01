# CareerConnect Style Guide

Sprint 4, US-49 (final UI redesign). The single source of truth is `client/src/index.css`. The rule for every page is simple: use the tokens and classes below, and do not set colors, fonts or spacing inline.

The findings that led to this guide are in `Documentation/ui-audit.md`. Screenshots of the result are in `Documentation/ui-after/`.

## 1. Why we did this (TA feedback)

| TA comment (Sprint 3) | What we did |
| --- | --- |
| Better fonts and colors | Two fonts with fallbacks, one color palette for light and dark mode, every color comes from a token. |
| A more user-friendly layout | Shared button, card, form and message styles, so the same action looks the same on every page. |
| Better use of empty space | Pages have a set container width. Edit Profile uses two columns on wide screens and one column on small screens. |

## 2. Colors

All colors are CSS variables defined on `:root`. Dark mode follows the operating system setting, and a `data-theme="light"` or `data-theme="dark"` attribute overrides it.

| Token | Light | Dark | Used for |
| --- | --- | --- | --- |
| `--bg` | #f3f7f7 | #0b1418 | Page background |
| `--surface` | #ffffff | #122027 | Cards, inputs, modals |
| `--ink` | #10202e | #e7f0f1 | Main text |
| `--muted` | #566874 | #94a8b0 | Secondary text, hints |
| `--line` | #d9e3e5 | #233740 | Borders and dividers |
| `--accent` | #0f766e | #3dc2ae | Primary buttons, focus, links |
| `--accent-ink` | #ffffff | #04211d | Text on accent backgrounds |
| `--accent-soft` | #dff3ef | #12393a | Soft accent background |
| `--accent-deep` | #0b5a54 | #7fe0d0 | Links, hover state |
| `--good` / `--good-soft` | #1a7f4b / #dcf3e5 | #5fd08f / #123324 | Success, default CV |
| `--bad` / `--bad-soft` | #b42318 / #fde4e1 | #ff8f84 / #3b1a17 | Errors, destructive actions |
| `--warm` / `--warm-soft` | #b9780f / #fdf0d5 | #f0b45a / #3a2c12 | Warnings |
| `--info` / `--info-soft` | #2457a6 / #e0eafb | #8fb4ff / #15284a | Information |

Rule: do not write hex colors in components. The only exceptions are the dark overlay behind modals and the gray frame behind the PDF preview.

## 3. Typography

Headings use Bricolage Grotesque (weights 600 to 800). Body text uses Hanken Grotesk (weights 400 to 700). Both are loaded from Google Fonts in `client/index.html`, with Segoe UI and the system font as fallbacks.

| Element | Size | Weight |
| --- | --- | --- |
| Page title (h1) | 28 to 38 px, scales with the window | 800 |
| Section title (h2) | 22 px | 700 |
| Subsection title (h3) | 18 px | 700 |
| Body text | 16 px, line height 1.5 | 400 |
| Small and secondary text | 13 to 14 px | 400 to 600 |
| Eyebrow label | 13 px, uppercase, letter spaced | 700 |

## 4. Layout and spacing

| Container | Max width | Used for |
| --- | --- | --- |
| `.page` | 960 px | Most pages |
| `.page.narrow` | 640 px | Short pages and messages |
| `.display-profile` | 640 px | Profile view |
| `.profile-form` | 1040 px | Edit Profile (two columns above 860 px, one column below) |
| `.auth-form` | 420 px | Sign in and create account |

All containers are centered and keep at least 16 px of side padding. Spacing uses steps of 8, 10, 12, 16, 24 and 32 px. Cards use a 14 px radius (`--r`), inputs and buttons use 10 px, and cards share one shadow token (`--shadow`).

## 5. Components

### Buttons

| Class | Use it for |
| --- | --- |
| `.btn` | Normal actions (Download, Preview, Cancel) |
| `.btn.primary` | The main action of an area (Save, Set as Default, Edit Profile). Submit buttons are primary automatically. |
| `.btn.danger` | Destructive actions only (Delete, Remove). Red means "this throws something away". |
| `.btn.small` | Compact actions inside cards and lists |
| `.btn.block` | Full width buttons |

Cancel is always a normal button, never red.

### Cards, pills and tags

`.card` is the standard container. `.pill` is a small status label, with the variants `good`, `warn`, `bad`, `info` and `plain` (for example the green "Default CV" pill). `.tag` is a neutral label.

### Forms

`.form-row` puts the label on the left and the field on the right, and stacks them under 560 px. Inputs, selects and textareas share one style. An invalid field uses `aria-invalid="true"`, which turns the border red, and the message appears below it in `.error`.

### Messages

`.error` for field errors, `.alert-error` for a form-level error, `.notice` for information, `.success-card` for confirmations. All use tokens.

### Modals

`.modal-backdrop` and `.modal-card` use the same tokens as the rest of the app, so the AI consent popup is correct in both light and dark mode.

## 6. Accessibility

- Keyboard focus is always visible (a 3 px accent outline on `:focus-visible`).
- Form labels are linked to their inputs with `htmlFor`.
- Animations are turned off for users who ask for reduced motion.
- Light and dark mode both follow the system setting.

## 7. Before and after

- **AI consent popup:** it was hard-coded dark. It now uses the theme tokens (`modal-light.png`, `modal-dark.png`).
- **Profile page:** inline styles were replaced with shared classes, and the "My CVs" heading now lines up with the page (`profile-light.png`, `profile-dark.png`).
- **Edit Profile page:** inline styles were replaced with shared classes. The form was a narrow column that needed scrolling, and it is now two columns on wide screens (`edit-profile-light.png`, `edit-profile-dark.png`).

## 8. Known remaining work

122 inline `style={{...}}` uses remain in 16 files, mostly in `ApplicationDetails.jsx` (31), `RecruiterHome.jsx` (20), `JobDetails.jsx` (11) and `RecruiterDashboard.jsx` (10). A temporary rule at the end of `index.css` ("bridge for pages that still use inline button colors") keeps the old inline buttons on the theme colors until those pages are converted. It should be deleted once they use the `.btn` classes.

## Update: recruiter pages and removed dashboard recommendations

The redesign now covers the recruiter side as well as the job seeker side.

- **Recruiter Home:** summary tiles and "My postings" actions in a left column, postings and applications on the right (`.page.recruiter`).
- **Company profile:** form on the left and a live preview of the public company card on the right (`.page.company`).
- **Jobs page (recruiter view):** the recommendations column only shows for job seekers, so recruiters get a two-column layout (`.no-rec`).
- **Job seeker dashboard:** "Recommended for you" was removed from this page and stays on the Jobs page only, by agreement with the team member who owns US-37.
- **Login:** the browser "Welcome" pop-ups were removed.

### Known remaining work

- About 45 native browser pop-ups (`alert()` and `confirm()`) are still used in the app. They cannot be styled and should become in-page modals, starting with the confirmations for deleting a posting and changing an application status.
- Some inline styles remain in `ApplicationDetails.jsx`, `JobDetails.jsx` and `RecruiterDashboard.jsx`.
- The `logo_path` value on the company profile shares state with the form fields. Separating it would remove a CodeQL false positive.