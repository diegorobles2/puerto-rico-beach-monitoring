import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

const root = fileURLToPath(new URL('../', import.meta.url));
const base = 'project-site/public/evidence';
const read = path => readFileSync(resolve(root, path));
const json = path => JSON.parse(read(path).toString('utf8').replace(/^\uFEFF/, ''));
const hash = path => createHash('sha256').update(read(path)).digest('hex');
const fidelity = `${base}/fidelity/2026-11-29`;
const baseline = json(`${fidelity}/baseline.json`);
assert.equal(baseline.totalComparisons, 321);
assert.equal(baseline.comparisons.length, 321);
assert.equal(baseline.comparisons.filter(row => row.matched).length, 321);
assert.equal(new Set(baseline.comparisons.map(row => row.caseId)).size, 12);
assert.equal(baseline.passed, true);
assert.equal(baseline.mismatchCount, 0);
// Compare the serialized rows as well as the summary, preserving CSV escaping.
const csvCell = value => `"${(value === undefined ? '' : typeof value === 'string' ? value : JSON.stringify(value)).replaceAll('"', '""')}"`;
const csvRows = read(`${fidelity}/baseline.csv`).toString('utf8').trimEnd().split('\n');
assert.equal(csvRows.length, 323);
for (const [index, row] of baseline.comparisons.entries()) {
  const source = row.sourceEvidence;
  const values = [row.caseId, row.provider, row.beachId, row.stationId, source.fixture, source.sourceUrl,
    source.capturedAt ?? source.fixtureRetrievedDate ?? source.publicationDate,
    source.sampleDate ? `${source.stationId}@${source.sampleDate}` : source.forecastZone,
    row.field, row.expected, row.actual, row.matched];
  assert.equal(csvRows[index + 1], values.map(csvCell).join(','));
}
assert.equal(csvRows.at(-1), ['SUMMARY', '', '', '', '', '', '', '', 'agreementPercent', baseline.agreementPercent, '', baseline.passed].map(csvCell).join(','));
for (const [name, mismatches] of [['corrupt-case', 12], ['corrupt-field', 1]]) {
  const control = json(`${fidelity}/${name}.json`);
  assert.equal(control.comparisons.filter(row => !row.matched).length, mismatches);
  assert.equal(control.mismatchCount, mismatches);
  assert.equal(control.passed, false);
}
const tests = json(`${fidelity}/regression-tests.json`);
assert.equal(tests.success, true);
assert.equal(tests.numPassedTests, 12);
assert.equal(tests.numFailedTests + tests.numPendingTests, 0);
assert(tests.testResults.flatMap(suite => suite.assertionResults).some(test =>
  test.title.includes('incorrect production date converter') && test.status === 'passed'));
const provenance = json(`${fidelity}/provenance.json`);
for (const run of provenance.runs) assert.equal(run.exitCode, run.expectedExitCode);
for (const output of provenance.outputs) assert.equal(hash(`${fidelity}/${output.path}`), output.sha256);
for (const input of provenance.inputs) {
  // Historical evidence belongs to its recorded revision, not the current dependencies/fixtures.
  const normalized = read(`${fidelity}/inputs/${input.path}`).toString('utf8').replaceAll('\r\n', '\n');
  assert.equal(createHash('sha256').update(normalized).digest('hex'), input.normalizedLfSha256, `Historical input changed: ${input.path}`);
}
const performance = `${base}/performance/2026-11-03`;
const preserved = json(`${performance}/provenance.json`);
for (const file of preserved.files) {
  assert.equal(hash(`${base}/${file.publishedPath}`), file.sha256);
  const raw = json(`${base}/${file.publishedPath}`);
  const outcomes = Object.values(raw.metrics).flatMap(metric => Object.values(metric.thresholds ?? {}));
  assert(outcomes.length > 0);
  assert.equal(outcomes.every(outcome => outcome.ok), file.allThresholdsPassed);
  assert.equal(file.allThresholdsPassed, /\/(acceptance|smoke)\.json$/.test(file.publishedPath));
}
const load = json(`${performance}/acceptance.json`);
assert.equal(load.environment, 'local');
assert.equal(load.target, 'http://localhost:3041');
assert.equal(load.vus, 50);
assert.equal(load.metrics.vus_max.values.max, 50);
assert.equal(load.duration, '10m0s');
assert.equal(load.metrics.http_reqs.values.count, 71676);
assert.equal(load.metrics.http_req_failed.values.rate, 0);
assert.equal(load.metrics.invalid_responses.values.rate, 0);
for (const [endpoint, p95] of [['beaches', '208.04'], ['water-quality', '411.19'], ['ocean-risk', '612.79'], ['alerts', '696.15']]) {
  assert.equal(load.metrics[`http_req_duration{endpoint:${endpoint}}`].values['p(95)'].toFixed(2), p95);
  assert.equal(load.metrics[`http_req_failed{endpoint:${endpoint}}`].values.rate, 0);
}
console.log('Verified: 321 matching fields / 12 cases; CSV agreement; both corruption controls; 12 regression tests; input/copy hashes; original 50-VU, 10-minute, 71,676-request local load results. No experiment rerun.');
