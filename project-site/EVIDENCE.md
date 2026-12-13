# Evidence sources and limits

The [November 29 public-site verification](../docs/testing/project-site-evidence/2026-11-29/README.md) retains genuine Pages deployment provenance, anonymous browser results and screenshots. It distinguishes the deployed `3c9a9bd` release from newer `dev` artifacts and records GitHub documentation-link 429/503 responses rather than claiming full link acceptance.

This website indexes evidence; its own build does not execute or establish the application's O1-O4 acceptance criteria. All four objectives remain partially verified.

## Retained fidelity and local performance artifacts

The [November 29 evidence record](../docs/testing/final-verification-evidence.md) retains release-revision fixture verification: 321/321 matching fields across 12 source cases, two correctly failing corruption controls, and 12 passing regression tests including independent DRNA expected-date validation. This is not a 321-record live-source accuracy measurement.

The original November 3 local k6 acceptance, smoke, and two threshold-control JSON reports were recovered and copied unchanged into `public/evidence/performance/2026-11-03/`. The acceptance report verifies 50 configured VUs for ten minutes, 71,676 requests, the documented endpoint p95 latencies and zero HTTP error rates. Earlier claims that the raw report was absent are superseded by these retained artifacts. No original terminal capture or exact tested working-tree revision was recovered. Hosted performance remains pending.

Objective download entries point to reviewed JSON/CSV and provenance files under `public/evidence/`, which the website build copies into its output. Run `node scripts/check-final-evidence.mjs` from the repository root to check integrity and summary claims without running a load test. Packaging these files does not establish that a release has deployed them or complete O1-O3 acceptance.

## Passing browser evidence

The [Frontend CI run 44344283550](https://github.com/diegorobles2/puerto-rico-beach-monitoring/actions/runs/44344283550), created November 18, 2026 at 16:11:22 UTC, completed successfully for source commit `6a7f79113c0b6d7845652e9d914750e3f873a310`. Its logs record:

- 49/49 Playwright Chromium tests passed, including discovery, stale/unavailable conditions, refresh failures, keyboard access, and accessibility scans.
- 103/103 frontend unit/component tests passed across 13 files.

These are dated fixture-based results, not a claim that this is the latest run. The objective summaries count the full browser suite once; they do not imply 49 tests per objective. Earlier failed local runs do not supersede this successful CI evidence. No generated browser report is bundled in this site.

The [accessibility record](../docs/testing/accessibility.md) distinguishes automated and browser-assisted checks from subsequent reviewer-reported manual verification. The December 9 documentation records reported passes for screen-reader interaction, browser zoom, High Contrast, physical-device interaction, non-color status communication, and reduced-motion behavior. These results do not establish complete WCAG 2.2 AA conformance.

Repository-documentation links on the built website follow the checkout's build commit, not the older test-run commit, so they include subsequent evidence corrections.

## Human usability evaluation

The [human usability evaluation record](../docs/testing/usability-evidence/README.md) documents questionnaire responses from 11 participants. All participants reported successfully finding a beach and accessing its details, and the average interface clarity rating was 4.36 out of 5.

Aggregate results are available in `public/evidence/usability/survey-summary.csv`. Individual participant responses are not published. The questionnaire provides empirical usability evidence but does not conclusively establish the original 90% six-task completion threshold. O4 therefore remains partially verified.

## Deployed demo check

On November 28, 2026, an unauthenticated GET of `https://pr-beach-frontend.onrender.com` returned HTTP 200 with the title "Puerto Rico Beach Monitoring". A GET of `https://pr-beach-api.onrender.com/health` timed out after 15 seconds. The demo link identifies an existing deployed frontend; this check does not establish backend availability, loaded map/conditions, live data accuracy, or hosted performance.

No deployment settings, application records, or credentials were changed for these checks.
