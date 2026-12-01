# Contributing

## Workflow
- Branch from `develop` using `feature/us-NN-short-name`. Never commit directly to `develop` or `main`.
- Open a pull request into `develop` and request your primary reviewer from the Sprint review rota.
- A PR needs one approving review and a passing CI run before it is merged.

## Naming conventions
- Variables and functions: `camelCase` (`getOwnedJob`).
- Constants: `UPPER_SNAKE_CASE` (`APPLICATION_STATUSES`).
- React components and their files: `PascalCase` (`RecruiterHome.jsx`).
- Mongoose models and their files: `PascalCase`, singular (`Job.js`).
- Route, service and util files: `camelCase` (`jobRoutes.js`, `groundingCheck.js`).
- Tests: `name.test.js` or `name.test.jsx`, in the `tests` folder of the same side.
- Database fields in new code follow the style of the existing model.

## Code style
- Prettier formats the code (no semicolons, single quotes, 120 columns). Run `npm run format` in `client` or `server` before committing.
- ESLint checks for mistakes. Run `npm run lint` in `client` or `server`. CI fails the PR if there is a lint error.
- Remove unused variables and imports instead of silencing the rule.

## Before opening a PR
1. `npm run lint` and `npm test` pass in the folder you changed.
2. The PR description links the issue it closes.