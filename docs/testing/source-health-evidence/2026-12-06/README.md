# Post-upgrade scheduled-ingestion assessment — issue #84

Collected December 6, 2026 using explicitly read-only, repeatable-read database
snapshots. No ingestion, scheduler restarts, migrations, backfilled history,
hosting purchases, or configuration changes were performed for collection.
Credentials, connection strings and user records are excluded.

## Selected execution approach

The owner chose and upgraded the existing Render backend to paid continuous
compute, rather than adding an external runner. The owner confirmed the upgrade
occurred during issue #84's creation hour; the issue was created
**November 29 at 03:46:30 UTC** (November 28 at 23:46:30 UTC−04:00).
This is owner-reported upgrade timing, not independently retrieved billing or
deployment evidence. The scheduler code does not depend on incoming requests:
startup invokes each source, then timers run NWS every 30 minutes and DRNA every
six hours while the process is alive.

The [runbook](../../../deployment.md#continuously-running-scheduler-owner-84)
requires one scheduler-enabled process. Only that Render owner should set both
scheduler flags to `true`; local/other shared-database processes must use `false`.
The local backend's `.env` flags were inspected without exposing secrets and were
both `false` during this assessment. The checked-in example now defaults to
non-owner operation. Render's active flags, replica count and deploy event log
were not independently inspected. Existing per-process overlap guards are not
distributed locks.

## Two retained windows

We first assessed the week starting at the next full hour after the owner-reported
upgrade hour. It exposed a shared gap in recorded execution on November 29.
Because that gap ended more than seven days before collection, we also assessed
the standard latest complete week, ending at the current database hour. Both
windows are retained; the initial result is not replaced by the later one.

| Window (UTC, start inclusive/end exclusive) | Source | Attempts | Successes / failures | Covered / expected slots | Coverage | Attempt success |
| --- | --- | ---: | ---: | ---: | ---: | ---: |
| Nov 29 04:00 → Dec 6 04:00 | DRNA | 48 | 43 / 5 | 27 / 28 | 96.43% | 89.58% |
| Nov 29 04:00 → Dec 6 04:00 | NWS | 333 | 331 / 2 | 308 / 336 | 91.67% | 99.40% |
| Nov 29 20:00 → Dec 6 20:00 | DRNA | 49 | 44 / 5 | 28 / 28 | **100%** | 89.80% |
| Nov 29 20:00 → Dec 6 20:00 | NWS | 362 | 360 / 2 | 336 / 336 | **100%** | 99.45% |

The initial window is November 29 00:00 → December 6 00:00 at UTC−04:00.
The latest window is November 29 16:00 → December 6 16:00 at UTC−04:00.
Both cover exactly 168 hours. Snapshot capture timestamps and read-only state
are retained in each `observed-history.json`.

### Initial post-upgrade window

[Metrics JSON](metrics.json), [CSV](metrics.csv),
[scheduled-run rows](observed-history.json), [diagnostics](diagnostics.json).

Both sources have a **875.790-minute (14-hour, 36-minute rounded) gap** between
starts at November 29 04:40:07 UTC and 19:15:54 UTC. This yields one uncovered
DRNA six-hour slot and 28 uncovered NWS half-hour slots. Missing history does not
identify the exact cause: uptime, deployment and history-write logs were not
available. Do not attribute every gap to provider failure or service sleep.

### Latest complete week

[Metrics JSON](latest-complete-week/metrics.json),
[CSV](latest-complete-week/metrics.csv),
[scheduled-run rows](latest-complete-week/observed-history.json),
[diagnostics](latest-complete-week/diagnostics.json).

Every expected slot contains at least one genuine recorded attempt. Average run
duration is **28,766.16 ms for DRNA** and **12,121.25 ms for NWS**. The largest
start-to-start gaps round to six hours and 30 minutes respectively; neither source
has overlapping recorded execution intervals. There are 21 additional DRNA
attempts and 26 additional NWS attempts within already-covered slots. Startup
refreshes are part of the implementation and restarts can add attempts, but the
history does not identify each extra attempt's origin. Extra attempts do not
compensate for missing slots and do not independently prove duplicate ownership.

Five DRNA attempts failed (November 30–December 2 UTC) and two NWS attempts failed
(December 5 UTC). Their timestamps/durations remain in the diagnostics. The table
stores success flags, not detailed exception causes; this export cannot establish
which were upstream reachability, parsing, mapping, persistence, or other failures.
The most recent attempts in this window succeeded for both sources.

## Verification and reproduction

The actual collection loaded the existing Knex configuration and called
`queryMetrics` and the scheduled-run SELECT inside transactions with:

```sql
set transaction isolation level repeatable read, read only;
set local statement_timeout = '15000ms';
```

For the initial window the fixed reference was `2026-12-06T04:00:00Z`; for the
latest window the reference came from `date_trunc('hour', clock_timestamp())`
and resolved to `2026-12-06T20:00:00Z`. Equivalent exporter commands from
`backend/` are:

```sh
npm run --silent metrics:export -- --reference 2026-12-06T04:00:00Z --format json
npm run --silent metrics:export -- --reference 2026-12-06T04:00:00Z --format csv
npm run --silent metrics:export -- --reference 2026-12-06T20:00:00Z --format json
npm run --silent metrics:export -- --reference 2026-12-06T20:00:00Z --format csv
```

Later exports depend on retained database history; the local raw snapshots are
the reproducible evidence for these particular results. Metric recomputation,
artifact hashes, source revision/hashes, and exact verification commands are
recorded in `verification.json`.

The actual [scheduler/metrics test result](scheduler-metrics-tests.json) records
**52 passing tests in three suites**, with zero failed or pending tests. These
cover startup/interval timing, independent source enablement, repeated starts,
per-process overlap, failure recovery, timer cleanup, and exporter slot/error
semantics. A new case verifies that a non-owner with both flags disabled starts
no timers or ingestion. These deterministic tests are not seven-day measurements.

One public [source-health capture](live-source-health.json) returned HTTP 200
with both sources in `succeeded` state. It is a point-in-time observation, not
evidence of a full week or a trigger for ingestion.

## Acceptance and limits

- The previously selected paid-host approach can reuse the current scheduler;
  no new runner, keepalive, endpoint, or schedule change is needed.
- The latest week supports **complete recorded schedule coverage**, preserved
  failures, and no observed overlapping intervals. The initial week still has
  an execution-history gap; the hosting upgrade did not retroactively remove it.
- Execution-history rows do not contain host/process identity, deployment commit,
  or request logs. They cannot independently prove all rows came from Render,
  exactly one enabled process, no visitor traffic, uninterrupted platform uptime,
  or seven days of one release. Confirm the runbook's owner/replica settings
  before claiming those stronger properties.
- DRNA's 89.80% and NWS's 99.45% are **attempt-success rates**, not provider
  reachability percentages. Neither schedule coverage nor attempt success alone
  certifies O2's reachable-source target. Provider-failure classification and
  publication/sample freshness remain distinct acceptance work.
- This assessment provides post-upgrade operational evidence for #84; it does
  not certify all final-report objectives or mean every refresh succeeded.
