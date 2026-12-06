# Retained fidelity and performance evidence — issue #81

Evidence was collected November 29, 2026 (UTC; America/La_Paz is UTC−04:00) against release commit `3c9a9bd252da4c496c1c188b9d0727b1a360713a`, on branch `issue-81-verification-evidence`. No application code, production data, or deployment settings were changed. No load experiment was rerun.

The reviewed artifacts live under [`project-site/public/evidence/`](../../project-site/public/evidence/) and are included in the project-site build. They become public website downloads when this branch is merged and that site is deployed; their inclusion here does not establish deployment. The original ignored load reports are preserved byte-for-byte in this tracked location.

## Source-to-API fidelity: new release-revision run

Environment: local Windows 10.0.26300, Node 22.23.5, existing locked backend dependencies. The existing verifier exercises the real parser/mappers and NestJS conditions controller over Supertest HTTP, using deterministic in-memory persistence and replay clocks. It does not contact live providers or PostgreSQL. The manifest remains version 1.

| Run | Verified result | Exit code | Artifact |
| --- | --- | ---: | --- |
| JSON baseline | 321/321 field comparisons match; 100% agreement against a 98% threshold | 0 | [JSON](../../project-site/public/evidence/fidelity/2026-11-29/baseline.json) |
| CSV baseline | Same 321 field comparisons and summary | 0 | [CSV](../../project-site/public/evidence/fidelity/2026-11-29/baseline.csv) |
| Deliberately corrupt one API case | 12 mismatches; 96.2617% agreement; correctly fails 98% threshold | 1, expected | [Control](../../project-site/public/evidence/fidelity/2026-11-29/corrupt-case.json) |
| Deliberately corrupt one API field | 1 mismatch; 99.6885% agreement; correctly fails the explicit 100% control threshold | 1, expected | [Control](../../project-site/public/evidence/fidelity/2026-11-29/corrupt-field.json) |
| Fidelity regression suite | 1 suite, 12 tests passed; 0 failed or skipped | 0 | [Jest JSON](../../project-site/public/evidence/fidelity/2026-11-29/regression-tests.json), [actual output](../../project-site/public/evidence/fidelity/2026-11-29/regression-tests.txt) |

**321 means fields, not unique records.** There are 12 source cases: ten DRNA station/date rows, one NWS forecast case, and one NWS alert case, from three captured fixture files. Comparisons include normalized and API fields, so those layers must not be counted as independent source records. Source references and capture dates are retained in each comparison. Hashes of the manifest, fixture inputs, and backend lockfile, exact commands, UTC start/end times, and exit codes are in [provenance.json](../../project-site/public/evidence/fidelity/2026-11-29/provenance.json). Successful CLI runs using `--output` have empty stdout logs.

The passing regression suite includes the independent DRNA date-conversion negative control: the production converter is forced to return `2026-01-01`, while independently transcribed expected dates remain unchanged; all ten DRNA API date comparisons must mismatch and the report must fail. It also mutates raw NWS forecast content and requires both normalized and API mismatches. These are assertions verified by the retained passing test results, rather than separate CLI date-control reports. Historical DRNA samples retain stale/unknown current status and historical `lastKnownStatus`; no freshness policy was disabled.

### Reproduce fidelity checks

#### Historical input snapshots (December 6 maintenance)

The original five inputs are now retained under
`project-site/public/evidence/fidelity/2026-11-29/inputs/`, extracted from the
recorded `sourceCommit` (`3c9a9bd`). Each copy matches its existing
`normalizedLfSha256`; provenance and result files were not rewritten. The checker
uses these revision snapshots rather than the current lockfile or fixtures, so
security dependency updates do not invalidate a past experiment. Captured
Windows byte hashes remain documentary evidence; Git snapshots are checked with
the recorded LF-normalized hashes. Regression tests verify that current
dependency changes pass, while tampered or missing historical inputs fail.
No load or fidelity experiment was rerun for this maintenance.

From `backend/`, using a supported Node version and installed locked dependencies; create the destination directory first. These are fixture checks, not load tests:

```sh
npm run verify:fidelity -- --format json --output ../project-site/public/evidence/fidelity/2026-11-29/baseline.json
npm run verify:fidelity -- --format csv --output ../project-site/public/evidence/fidelity/2026-11-29/baseline.csv
npm run verify:fidelity -- --corrupt-case drna-rw22-2026-09-21 --output ../project-site/public/evidence/fidelity/2026-11-29/corrupt-case.json
npm run verify:fidelity -- --corrupt-field drna-rw22-2026-09-21:api.status --threshold 100 --output ../project-site/public/evidence/fidelity/2026-11-29/corrupt-field.json
npm test -- --runInBand src/verification/verify-source-api-fidelity.spec.ts --json --outputFile ../project-site/public/evidence/fidelity/2026-11-29/regression-tests.json
```

The two corruption commands must exit 1. Preserve existing dated evidence before repeating these commands. The actual retained invocation used Node's `ts-node` and Jest entry points directly; provenance records those exact arguments.

## Original November 3 local k6 results

All four original JSON reports were located in `tests/load/results/` and copied without alteration. [Preservation provenance](../../project-site/public/evidence/performance/2026-11-03/provenance.json) includes SHA-256 hashes and each stored threshold outcome. The acceptance report was generated **November 4 at 00:08:42.846 UTC**, which is **November 3 at 20:08:42.846 UTC−04:00**. This explains the November 3 experiment date.

The raw acceptance report verifies target `http://localhost:3041`, environment `local`, 50 configured VUs and `vus_max=50`, configured duration `10m0s`, **71,676 HTTP requests**, and **602,091.9982 ms** total run time including lifecycle overhead. The final sampled `vus` gauge is 22 during shutdown; it is not the configured concurrency. Four preflight requests plus 17,918 completed iterations × four requests account for the total. All 71,672 measured response checks passed.

| Endpoint | Raw p95 (ms) | Rounded p95 (ms) | HTTP error rate | Stored thresholds |
| --- | ---: | ---: | ---: | --- |
| Beaches | 208.0389799999998 | 208.04 | 0% | Passed |
| Water quality | 411.18945999999966 | 411.19 | 0% | Passed |
| Ocean risk | 612.78514 | 612.79 | 0% | Passed |
| Alerts | 696.1493299999996 | 696.15 | 0% | Passed |

All nine configured thresholds passed: four endpoint p95 ≤1,000 ms, four endpoint HTTP error rates <1%, and invalid-response rate <1%. Overall HTTP error rate and invalid-response rate were both zero. For k6 rate metrics such as `http_req_failed`, `values.fails` counts false samples; it must not be read as a number of failed HTTP requests. The `rate` field is the error fraction.

- [Original acceptance JSON](../../project-site/public/evidence/performance/2026-11-03/acceptance.json): all thresholds passed.
- [Original smoke JSON](../../project-site/public/evidence/performance/2026-11-03/smoke.json): all thresholds passed; not the acceptance workload.
- [Original slow-response control](../../project-site/public/evidence/performance/2026-11-03/slow-threshold.json): contains failing thresholds, as intended.
- [Original HTTP-failure control](../../project-site/public/evidence/performance/2026-11-03/http-threshold.json): contains failing thresholds, as intended. Neither fault fixture measures application capacity.

The [contemporaneous local record](../../tests/load/local-verification.md) supplies the environment: Windows laptop, i5-1235U, 16 GB RAM, Node 23.11.0, k6 2.3.0, disposable PostgreSQL 14.19, 35 synthetic beaches and 140 observations, schedulers disabled. Hardware, database version, original process exit codes (0 for acceptance/smoke; 99 for fault controls), and exact original shell invocation are not independently embedded in the JSON. Exit codes and environment descriptions remain dated documentary evidence. No original terminal capture was found in the repository's load/evidence paths. No terminal output was reconstructed. The original dirty working-tree revision cannot be established from these reports; the later November 3 commit `febad5b` is not proof of the exact tested tree.

## Objective acceptance and hosted-performance gap

| Objective | What these artifacts support | What remains unverified |
| --- | --- | --- |
| O1 | Deterministic DRNA/NWS normalized-to-API field agreement on the 12 captured source cases; separate existing browser discovery evidence | Live-source accuracy, a larger independent source sample, and full objective acceptance are not established by 321 field comparisons |
| O2 | Replay freshness semantics and the independent sample-date regression; existing source-health history remains separate evidence | Continuous ingestion, source reachability/reliability and live publication freshness are not established by fixture replay; see the [seven-day assessment](source-health-evidence/2026-11-29/README.md) |
| O3 | Original local synthetic-data workload met its configured latency/error thresholds; negative controls record threshold failures | Hosted latency, cold-start behavior, network effects, current-release capacity and representative real-data performance remain unmeasured |

All objectives retain partial status. The verifier's 98% threshold is a fixture agreement rule, not a newly measured live-source accuracy percentage.

**Proposed hosted experiment, not executed:** obtain owner authorization for an isolated staging backend and disposable staging database, the hosting plan/cost, and the 50-VU/10-minute load. Record the deployed commit, region/resources, database version/location, dataset and scheduler settings. First run an authorized short smoke check, then the unchanged four-endpoint workload with the same thresholds. Preserve raw reports, exact commands/exit codes, warm/cold state and server/database metrics; assess cold-start requests separately. Do not target shared production or Supabase application records. If staging resources or load authorization are unavailable, report hosted acceptance as pending rather than reuse localhost measurements.

## Review and integrity

Local checks on November 29: the retained-evidence integrity command passed; project-site validator tests passed **37/37**, with no failures or skips; evidence-manifest validation, TypeScript checking and Vite production build passed. These checks validate the evidence package and site, not hosted application performance. The project-site CI workflow now runs the integrity command on subsequent qualifying changes.

The retained JSON/CSV and logs contain fixture/public source information, synthetic IDs and localhost targets. No environment files, credentials, tokens or production database rows are included. Run `node scripts/check-final-evidence.mjs` from the repository root to verify hashes, results, control outcomes and the preserved load summary. Captured input byte hashes are retained alongside LF-normalized text hashes, allowing input checks across Windows/Linux checkout line endings. `.gitattributes` prevents conversion of retained evidence bytes. Project-site evidence validation checks all declared download paths; the site build copies the artifacts into its output. This issue packages evidence and exposes remaining acceptance gaps; it does not itself certify O1–O3.
