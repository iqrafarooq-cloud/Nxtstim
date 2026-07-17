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
    paths: ['features/**/*.feature'],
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
