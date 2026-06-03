#!/usr/bin/env node
/**
 * Prints paths to Playwright artifacts after a test run.
 * Invoked by: npm run test:e2e:run-and-report
 */
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');

const artifacts = [
  { label: 'HTML report (interactive)', path: 'playwright-report/index.html', open: 'npm run test:e2e:report' },
  { label: 'RTM coverage matrix (markdown)', path: 'docs/10-playwright-rtm-coverage.md' },
  { label: 'JSON results', path: 'test-results/playwright-report.json' },
  { label: 'JUnit XML (CI)', path: 'test-results/junit.xml' },
  { label: 'Traces / screenshots (failures)', path: 'test-results/' },
];

console.log('\n--- Playwright test reports ---\n');

for (const { label, path: rel, open } of artifacts) {
  const full = path.join(root, rel);
  const exists = fs.existsSync(full);
  const status = exists ? '✓' : '—';
  console.log(`${status} ${label}`);
  console.log(`    ${full}`);
  if (open && exists) console.log(`    Open: ${open}`);
  console.log('');
}

console.log('View HTML report:  npm run test:e2e:report');
console.log('RTM matrix:        docs/10-playwright-rtm-coverage.md\n');
