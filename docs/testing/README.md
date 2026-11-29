# Testing

Frontend unit tests use Vitest and React Testing Library. Backend unit and HTTP integration tests use Jest and Supertest. k6 verifies API load thresholds; browser-driven Playwright regression is tracked in #42.

- [Optional authentication](authentication.md): Supabase configuration, session lifecycle, backend token verification, public browsing, and mocked-provider acceptance tests.

- [API load and outage verification](../../tests/load/README.md): k6 workload, synthetic isolated fixtures, thresholds, and deterministic failure regression.
- [DRNA water-quality slice](drna-water-quality-slice.md): test coverage, manual demonstration, and known gaps.
- [DRNA sample freshness](drna-freshness.md): 48-hour sample policy, historical response/UI contract, boundaries, and release limitations.
- [NWS staleness and failure verification](nws-staleness-and-failure.md): source-specific freshness rules, last-known behavior, provenance checks, and repeatable backend regression commands.
- [Automatic NWS ingestion](nws-scheduler.md): scheduler configuration, overlap behavior, and local verification.
- [Automatic DRNA ingestion](drna-scheduler.md): six-hour refreshes, independent configuration, and verification.
- [Local PostgreSQL integration tests](postgres-integration.md): reproduce backend CI with isolated Docker databases, required roles, migrations, and the full test suite.
- [Source-to-API fidelity verifier](../../backend/src/verification/README.md): repeatable DRNA/NWS fixture replay with field-level JSON/CSV results and mismatch threshold checks.
- [Retained final-verification evidence](final-verification-evidence.md): release-revision fidelity artifacts, independent date-regression evidence, preserved original local k6 reports, and explicit hosted-performance gaps.
- [Public project-site verification](project-site-evidence/2026-11-29/README.md): actual Pages deployment provenance, live desktop/mobile/keyboard captures, and explicit GitHub-link/publication limits.
- [O4 usability tooling](../../tests/usability/README.md): six-task fixtures, local manual sessions, anonymous result validation, and fixed-denominator scoring.
- [Accessibility verification](accessibility.md): axe scans, keyboard and small-screen browser tests, fixed defects, the marker target-size exception, and the manual review checklist.
- [NWS weather forecasts](nws-weather.md): exact-point mapping, cache/freshness policy, last-known values, coverage limitations, and verification.
