# Seven-day production source-health assessment (#78)

## Window and provenance

- Window: **November 22, 2026 03:00 UTC through November 29, 2026 03:00 UTC**, exactly 168 hours, start inclusive/end exclusive. In America/La_Paz: November 21 at 23:00 through November 28 at 23:00.
- Database snapshot captured November 29, 2026 at 03:42:05 UTC. The reference is the database clock truncated to the latest complete UTC hour.
- Real application database configured locally for the deployed app. Queries ran in one **REPEATABLE READ, READ ONLY** transaction, with a 15-second statement timeout. The captured `transactionReadOnly` value is `on`. No migrations, ingestion, tests that write to the shared database, or manual history inserts were run.
- Metrics use the existing `queryMetrics`, `aggregateMetrics`, and `formatMetrics` implementation. Raw selected scheduled-run rows and all-time source/date summaries are retained in [observed-history.json](observed-history.json); formatted exports are [metrics.json](metrics.json) and [metrics.csv](metrics.csv).
- The owner confirmed the backend uses **Render Free**. According to [Render's documentation](https://render.com/docs/free#spinning-down-on-idle), a Free web service spins down after 15 minutes without inbound traffic. Application `setInterval` callbacks cannot run in a stopped process.
- This is not a full week of the latest release: the measured window ends before that release's deployment. History rows do not store a deployment commit; they cannot establish which revision executed each attempt. Exact process uptime, deployment timing, intentional scheduler disabling, and failed history-write periods were not independently available.

## Measured results

| Source | Attempts | Successful | Failed | Expected slots | Covered | Missing | Coverage | Attempt success |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| DRNA | 2 | 0 | 2 | 28 | 2 | 26 | 7.14% | 0% |
| NWS | 2 | 2 | 0 | 336 | 2 | 334 | 0.60% | 100% |

Average recorded durations: DRNA **66,020 ms**; NWS **48,656.5 ms**. There was no successful DRNA attempt inside this week. The latest all-time successful recorded DRNA attempt was **November 6 at 03:42:34 UTC**; the latest saved observation retrieval was **November 6 at 03:43:25 UTC**. The newest stored sample across all observations was **October 20**; individual beaches can have older samples such as October 19. Sample dates are not retrieval times. PostgreSQL calendar dates appear in the raw Node export as local-midnight Date values converted to UTC; the sample calendar date remains October 20.

Both sources have recorded attempts around November 25 at 19:31 UTC and November 29 at 02:50 UTC. The synchronized starts are consistent with startup-triggered refreshes. Free-tier sleeping explains why continuous in-process scheduling cannot be assumed, but the records alone do **not** establish the cause of every missing slot. A missing history row can also reflect disabled scheduling, outages, or a failed history write. No missing attempts or successes were fabricated or backfilled.

**Assessment: continuous-operation reliability is not demonstrated.** NWS's 100% success describes only two recorded attempts and cannot be reported as 100% uptime or source reachability. The existing exporter does not separately classify upstream reachability, so proposal O2's reachable-source percentage is not established by these metrics. Execution, publication freshness, and per-beach sample freshness remain separate.

## Why DRNA remained on October samples

A live adapter-only reproduction discovered the current notification and successfully downloaded its [November 13 results PDF](https://www.drna.pr.gov/wp-content/uploads/2026/11/Monitoria-de-playas-13-de-noviembre-de-2026.pdf). The PDF includes both `RW-38` and `Rw-38` for the same station. Before the fix, those became separate catalog entries and validation failed with:

```text
DRNA stations RW-38 and Rw-38 share coordinates
```

See [the pre-fix diagnostic](drna-adapter-diagnostic.json) for public request outcomes, parsed-row counts, and the reproduced failure. Its PDF byte/hash measurements were omitted because the extraction worker transferred the input buffers before instrumentation measured them; the artifact explicitly records this limitation. The persisted scheduler history contains only success/failure, so this current reproduction does not prove the cause of every historical failed attempt.

The parser now canonicalizes station IDs to uppercase for both supported row formats. It collapses casing variants without relaxing geographic validation or the rejection of genuinely different stations sharing coordinates. Deterministic regressions cover canonicalization, selecting the newest observation across casing variants, and retaining the genuine duplicate-coordinate failure.

The [post-fix live diagnostic](drna-adapter-after-fix.json) succeeded with **35 stations, 35 observations, 7,461 source rows, and 15 rejected rows** (below the existing 2% ingestion rejection limit). The newest sample was **November 9, 2026**. Input PDF hashes/lengths in this diagnostic were measured before worker transfer. No observation persistence was executed: this proves adapter retrieval/parsing/catalog validation, not a successful production database refresh or deployment of the fix. Even after retrieval, November 9 samples remain historical under the existing 48-hour policy; a newer retrieval must not make them current.

## Reproduction and retained evidence

The equivalent existing formatter commands, using authorized **read-only** database access, are:

```sh
cd backend
npm run --silent metrics:export -- --reference 2026-11-29T03:00:00Z --format json
npm run --silent metrics:export -- --reference 2026-11-29T03:00:00Z --format csv
```

This collection called the same query/formatter functions inside an explicit read-only repeatable snapshot and also retained selected raw rows. Recomputing aggregates from `observed-history.json` should exactly reproduce both exports without a database connection. A later database export can differ if historical records are changed or added; the retained snapshot is the evidence for these results. Database credentials are excluded.

The live diagnostics invoked `DrnaService.getCatalog()` with instrumented fetch/PDF extraction only. They did not invoke `IngestionService.refresh()` or start a scheduler. Public source contents and HTTP availability may change, so a later live call is not guaranteed to reproduce the same PDF or outcome.

## Follow-up and acceptance boundary

1. Review and deploy the station-ID fix, then verify a genuine scheduled DRNA persistence success and retained source/sample timestamps. Do not claim the app is updated from the adapter-only check.
2. [Issue #84](https://github.com/diegorobles2/puerto-rico-beach-monitoring/issues/84) tracks executing ingestion independently of a sleeping web process. Choose an authorized execution environment, avoid duplicate schedulers, and do not add a paid plan or keepalive workaround merely to improve the reported numbers.
3. Collect a new 168-hour window after the operational change. Retain honest failures and missing slots; assess provider reachability separately if needed for O2.

This completes collection of a genuine seven-day baseline with a failing reliability assessment. It does **not** certify O2, seven days of the newest release, continuous scheduler operation, or a deployed DRNA fix.
