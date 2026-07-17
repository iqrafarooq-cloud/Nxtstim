# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

- `npm test` — run all Cucumber scenarios (default Chromium, **headed** by default; see "Headed vs headless" below). Runs through `scripts/run-tests.js`, which regenerates the readable HTML report after the run.
- `npm run test:login` — run only `features/login.feature`.
- `npm run test:mfa` — run only `features/MFA-auth/`.
- `npm run test:headed` — equivalent to `npm test` (sets `HEADED=true` explicitly via `cross-env`).
- Headless run: `cross-env HEADED=false npm test` (or `npx cucumber-js` with `HEADED=false` set in the shell — see the report caveat below).
- Single scenario by name: `npm test -- --name "User enables MFA via Authenticator App"` (extra args after `--` pass through to Cucumber). `npx cucumber-js --name "..."` also works but skips report generation.
- By tag: `npm test -- --tags "@authenticator-app"` (other tags in use: `@settings`, `@login`, `@trusted-device`, `@recovery-codes`, `@negative`, `@RateLimit`).
- Single feature file: `npm test -- features/login.feature`.
- Report generation: **runs automatically after any `npm test*` command** via the `scripts/run-tests.js` wrapper — it spawns Cucumber, waits for it to fully exit (so the `json:` formatter has flushed), then runs `scripts/generate-cucumber-report.js` to build a self-contained, readable `reports/cucumber-report.html` from `reports/cucumber-report.json`. Generated on both pass and fail; Cucumber's exit code is propagated. To rebuild the HTML from an existing JSON without re-running tests: `npm run test:report`.
- **Report caveat:** the report is intentionally NOT generated from a Cucumber `AfterAll` hook — Cucumber's file formatters flush on `testRunFinished`, which fires *after* `AfterAll`, so a hook would read a half-written JSON (`Unexpected end of JSON input`). If you invoke `npx cucumber-js` directly (bypassing the wrapper), run `npm run test:report` afterward to refresh the HTML.

There is no lint or type-check step; the project is plain JavaScript with CommonJS `require`.

### Headed vs headless

`features/support/hooks.js` reads `process.env.HEADED !== 'false'`, so the browser runs **headed by default**. To run headless you must explicitly set `HEADED=false`. `slowMo: 50` is also enabled in headed mode.

## Architecture

This is a Playwright + Cucumber BDD framework using a Page Object Model. The pieces fit together as follows:

1. **`cucumber.js`** registers everything under `features/support/**` and `features/step_definitions/**`, runs all `features/**/*.feature`, and sets a 60s default timeout.
2. **`features/support/world.js`** defines `CustomWorld` — a per-scenario context that holds `browser`, `context`, `page`, and `pages` (the instantiated POM objects). All step definitions read/write through `this`.
3. **`features/support/hooks.js`** owns the Playwright lifecycle:
   - `BeforeAll` launches a single shared `chromium` browser.
   - `Before` creates a fresh `context` + `page` per scenario and instantiates `this.pages.login` and `this.pages.dashboard` against that page.
   - `After` attaches a full-page screenshot to the Cucumber report on failure (saved to `reports/screenshots/`) and tears down the context.
   - `AfterAll` closes the browser. It does **not** build the HTML report (see the report caveat in Commands) — the `scripts/run-tests.js` wrapper does that after Cucumber exits.
4. **`features/pages/`** — Page Objects. `BasePage` provides shared actions (`navigate`, `type`, `click`, `getText`, etc.). Every concrete page extends it. **New pages must be wired into `hooks.js`'s `Before` block** and exposed on `this.pages` so step definitions can reach them — there is no auto-discovery.
5. **`features/step_definitions/login.steps.js`** — all step definitions live here today (logout flow included). When adding new domains, create a sibling `*.steps.js` file; Cucumber will pick it up via the glob.

### Selector strategy (important)

Page Objects do **not** use single selectors — each locator is a comma-separated list layered from most-stable to most-fragile:

```
data-testid → ARIA role / name → semantic HTML (input[type=...]) → MUI/notistack structural classes → text-content fallback
```

This is deliberate: the app under test is a Material-UI + notistack frontend with few `data-testid` hooks today. The layered selectors let the suite tolerate small DOM changes and survive partial test-id rollout. When extending a Page Object, follow the same pattern — prepend a `data-testid` candidate even if the current build doesn't expose one yet, so the suite auto-upgrades when the app team adds them.

### Validation assertions

Several `Then` steps assert "validation occurred" disjunctively — e.g. `a validation message should be displayed for the email field` passes if **either** an inline helper-text error is visible **or** the submit button is disabled. This is intentional: different MUI form states surface validation differently, and both are acceptable feedback. Keep this pattern when adding similar steps.

## App under test

- Login URL is hardcoded in `features/pages/LoginPage.js` (`https://gentle-glacier-00956ce0f-preview.eastus2.6.azurestaticapps.net/login`). To point at a different environment, change it there.
- Test accounts (valid / invalid / suspended / pending) are in `test-data/users.json`. The `_note` fields document backend state assumptions: the `suspended` and `pending` scenarios pass cleanly only if the backend has those accounts in the right state — otherwise they fall back to a generic invalid-credentials assertion.

## Probe scripts

`scripts/probe-*.js` are standalone Playwright scripts used to interactively discover/verify selectors against the live app (e.g., `node scripts/probe-dashboard.js`). They are dev-only utilities, not part of the test run, and are not wired into `cucumber.js`.

## Notes

- `features/add supervisor.feature` is wired to `features/step_definitions/supervisor.steps.js` and the `SupervisorsPage` POM — it runs against the admin "Add Supervisor" modal.
- Email-driven scenarios read from a Gmail inbox over IMAP via `features/support/gmailClient.js`. The 7 subject lines NXTSTIM sends are registered in `features/support/emailTypes.js`; subject + extractor (OTP / reset link / reactivation link) live in that single file.
- `reports/` is gitignored and regenerated each run.
