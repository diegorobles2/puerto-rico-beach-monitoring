# Evidence sources and limits

This website indexes evidence; its own build does not execute or establish the application's O1-O4 acceptance criteria. All four objectives remain partially verified.

## Passing browser evidence

The [Frontend CI run 44344283550](https://github.com/diegorobles2/puerto-rico-beach-monitoring/actions/runs/44344283550), created November 18, 2026 at 16:11:22 UTC, completed successfully for source commit `6a7f79113c0b6d7845652e9d914750e3f873a310`. Its logs record:

- 49/49 Playwright Chromium tests passed, including discovery, stale/unavailable conditions, refresh failures, keyboard access, and accessibility scans.
- 103/103 frontend unit/component tests passed across 13 files.

These are dated fixture-based results, not a claim that this is the latest run. The objective summaries count the full browser suite once; they do not imply 49 tests per objective. Earlier failed local runs do not supersede this successful CI evidence. No generated browser report is bundled in this site.

The corrected [accessibility record](../docs/testing/accessibility.md) distinguishes automated and browser-assisted checks from pending or inconclusive manual checks. The successful November 18 run does not verify screen-reader announcements, physical iOS/Android usability, actual browser zoom, Windows High Contrast, or human usability scores. Repository-documentation links on the built website follow the checkout's build commit, not the older test-run commit, so they include subsequent evidence corrections.

## Deployed demo check

On November 28, 2026, an unauthenticated GET of `https://pr-beach-frontend.onrender.com` returned HTTP 200 with the title "Puerto Rico Beach Monitoring". A GET of `https://pr-beach-api.onrender.com/health` timed out after 15 seconds. The demo link identifies an existing deployed frontend; this check does not establish backend availability, loaded map/conditions, live data accuracy, or hosted performance.

No deployment settings, application records, or credentials were changed for these checks.
