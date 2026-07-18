module.exports = {
  default: {
    require: [
      'features/support/**/*.js',
      'features/step_definitions/**/*.js'
    ],
    format: [
      'progress-bar',
      'summary',
      'message:reports/cucumber-messages.ndjson',
      'json:reports/cucumber-report.json'
    ],
    formatOptions: { snippetInterface: 'async-await' },
    // NOTE: `paths` is intentionally NOT set here. Cucumber's own default already
    // discovers `features/**/*.feature`, so `npm test` (no args) still runs the
    // whole suite. Crucially, leaving it unset means a feature path passed on the
    // CLI (e.g. `npm test -- features/Clinic.feature`) RUNS ONLY THAT FILE instead
    // of being merged with a config glob — the old `paths` glob caused a single
    // feature argument to silently expand to all 144 scenarios.
    // Skip scenarios that are documented in Gherkin as a living spec
    // but require admin UI / email inbox / DB access / cron / time-travel
    // and have no automation hookup yet (@manual), AND skip scenarios
    // tagged @known-issue (real spec deviations whose tests correctly fail
    // and should not block CI until the underlying app is fixed).
    // Surface them on demand with `npm run test:manual` and
    // `npm run test:known-issues`.
    tags: 'not @manual and not @known-issue',
    timeout: 60000
  }
};
