import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const file = new URL('../screenshots/lighthouse.json', import.meta.url);
const report = JSON.parse(readFileSync(file, 'utf8'));
assert.equal(report.configSettings.formFactor, 'mobile');
assert.equal(report.runtimeError, undefined);

const minimum = { performance: 95, accessibility: 100, 'best-practices': 95, seo: 95 };
for (const [id, min] of Object.entries(minimum)) {
  const category = report.categories[id];
  const score = Math.round(category.score * 100);
  console.log(`Mobile ${category.title}: ${score}/100`);
  if (score < min) {
    process.exitCode = 1;
    console.error(`Expected at least ${min}`);
    for (const { id, weight } of category.auditRefs) {
      const audit = report.audits[id];
      if (weight && audit.score !== null && audit.score < 1) {
        console.error(audit.title, audit.displayValue ?? audit.errorMessage ?? '');
      }
    }
  }
}
