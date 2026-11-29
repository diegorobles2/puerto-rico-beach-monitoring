# Six-task usability walkthrough

The six planned tasks were exercised through the real frontend using Playwright and the existing synthetic usability scenarios. Screenshots and rendered text were inspected afterward.

## Evaluator E01 feedback: Mar Chiquita

Recorded November 29, 2026. The following summaries are edited for clarity from the evaluator's six answers and the application text they supplied. The selected beach was **Mar Chiquita**. This feedback describes the evaluator's own app use, separately from the synthetic browser captures below. No additional actions, ratings, or participant results have been invented.

### 1. Find a beach

The evaluator found Mar Chiquita using the search controls, filtered by municipality, and selected the beach successfully.

### 2. Identify water quality

The displayed **current water-quality status was Unknown**. The card explained that the retained measurements were historical and that the last-known sample status was **Suitable (historical)**.

| Displayed field | Reported value |
| --- | --- |
| Enterococcus | Less than 10 colonies/100 mL |
| Sample type | Routine |
| Water temperature | 28.9 degrees Celsius |
| pH | 7.81 |
| Source | DRNA; Read report link present |
| Sample/observation date | November 3, 2026 |
| Retrieval text | Nov 28, 2026, 11:58 PM followed by 2026-11-29 |

The card explicitly warned that the reading was older than 48 hours or its date could not establish freshness. Its historical Suitable label did not establish current water quality.

### 3. Identify ocean risk

The evaluator identified **high current rip-current risk**, with the summary "High rip-current risk" and forecast period **SUNDAY**. The source was **NWS**, issued **November 28, 2026 at 20:10 UTC** and retrieved **November 29, 2026 at 03:57:34.020 UTC**. A Read NWS source link was present. The card also stated that low risk does not mean swimming is safe.

These are the ocean-risk details the evaluator supplied; an active-alert state is not inferred from a high rip-current forecast.

### 4. Distinguish water quality from swimming safety

A suitable water-quality sample does not mean swimming is safe. Water quality and ocean risk describe different hazards. For this beach, the current water quality was unknown because the retained sample was historical, while the displayed rip-current risk was high. The old Suitable result therefore could not be treated as current swimming clearance.

This clarifies the evaluator's answer: "no it just mean the quality of the water is good but its not safe."

### 5. Locate sources and distinguish dates

The evaluator reported being able to find the source links. The supplied card text identifies DRNA and NWS and includes separate observation/issuance and retrieval timestamps.

The DRNA observation date, **November 3**, is when the sample was taken. The retrieval date, **November 29 UTC**, is when the app obtained the information. These dates are approximately **26 calendar days apart**, so recent retrieval does not make the sample current. This technical explanation uses the supplied dates; the evaluator's original "yes like 2 weeks" was an approximate description, not a measured task duration.

The supplied retrieval line mixes a formatted November 28 time with an appended November 29 date. The component formats the first value in the browser timezone and the appended calendar date in UTC, which can show different calendar days near midnight. Consistent timezone labeling would make this easier to interpret.

### 6. Recognize old or missing information

The selected beach displayed **stale historical water-quality information**, with current status Unknown and a clear stale-data warning. Unknown current conditions cannot establish safety. No separate missing-data or unmapped-forecast example was reported in this feedback.

The evaluator's direct answer was "no." The stale state above is established by the card text they supplied in answer 2; it is not an additional claim that they visited other beaches or completed the synthetic multi-beach comparison.

### Evaluation record

All **six evaluator answers** are retained and summarized above. This is one evaluator's self-reported feedback on Mar Chiquita. It is not ten participant sessions, 60 scored task attempts, or a measured 90% success result. No human-study CSV scores have been inferred from the prose. The planned multi-participant acceptance criterion in #79 remains outstanding.

## Session

- Captured: **November 29, 2026 04:03:10 UTC / 00:03:10 America/La_Paz**.
- Source revision: `b3b4bba26ee538ee0fc038a75ec0d181405275b9`, branch `issue-79-usability-study`.
- Local production frontend build; Windows; Node 22.23.5; Chromium 159.0.8154.6.
- Desktop viewport: 1280x900. Additional comparison at 390x844 in desktop Chromium, not a physical phone.
- Plan: `tests/usability/tasks.json`, version 1. The implementation and completion criteria were known before execution, so this is not an independent novice evaluation.
- Fixture clock: November 13, 2026 12:00 UTC. API responses, map tiles, and source-page navigation were intercepted. The screenshots' synthetic-session banner is part of the session setup, not the deployed application. No live backend or provider was evaluated.
- Runner result: **1 capture test passed**, 28.6 seconds including build/server startup. This means capture completed; it is not one human participant or a measured human success rate. ESLint passed.

Raw observations, performed interactions, selected beaches, card text, link targets, and layout measurements are in [observations.json](observations.json). No E01-E10 records were created or scored.

## Task observations

| Task | What the walkthrough established | Evidence |
| --- | --- | --- |
| T1: Find a beach | Searching Fixture Beach 02 and filtering San Juan displayed one of 35 beaches; the selected result identified San Juan. Clear filters restored the broader selection for subsequent tasks. | [Search/filter](T1-find-beach.png) |
| T2: Identify water quality | Beach 01 displayed Advisory and 231 colonies/100 mL. The supporting value and explanatory text were present in the water-quality card. | [Water quality](T2-water-quality.png) |
| T3: Identify ocean risk | Beach 02 displayed high current rip-current risk, an active synthetic coastal warning, Severe severity, and an instruction to stay out of the surf. | [Risk and alerts](T3-ocean-risk.png) |
| T4: Distinguish hazards | Beach 02 displayed Suitable water quality and high ocean risk in separate cards. Its water-quality explanation explicitly said this was not a safety guarantee. The displayed result does not establish that a human would interpret it correctly. | [Desktop comparison](T4-hazard-comparison.png), [390px comparison](mobile-hazard-comparison.png) |
| T5: Find provenance | Beach 01 identified DRNA with sample date November 13 and retrieval at 11:00 UTC; NWS issuance was 10:00 UTC and retrieval 11:00 UTC. Both source links opened intercepted synthetic reference tabs, which were closed to return to the app. This verifies source-link navigation only, not official-document usability. | [Sources/timestamps](T5-source-timestamps.png) |
| T6: Recognize old/missing information | Beach 03 showed current status Unknown and the last-known Suitable result as historical. Beach 04 showed unavailable water quality alongside moderate ocean risk. Beach 05 explicitly stated no forecast-zone mapping and unknown ocean risk/alerts. None of those unknown states establishes current safety. Beach 01's current-advisory scenario is captured under T2. | [Historical](T6-historical.png), [Missing](T6-missing.png), [Unmapped](T6-unmapped.png) |

All six scenario paths were reachable through normal controls. The capture did not reveal a task-blocking functionality failure. This is an observation about the exercised paths, not a six-out-of-six human study score.

## Usability findings to assess with participants

1. **Comparing hazards on a narrow screen requires scrolling.** At 390px, water quality appears above ocean risk in a single column, so the full two-category explanation is not visible together in an 844px viewport. The selected-beach control is much higher on the page. A compact comparison summary or a visible conditions jump could reduce navigation; assess this with actual participants before redesigning the layout.
2. **Timestamp presentation is inconsistent and repeats information.** The DRNA retrieval line shows both `Nov 13, 2026, 11:00 AM` and `2026-11-13`; NWS uses raw ISO strings including `T` and `Z`. The duplicated DRNA date and mixed formats are visible in T5 and the mobile capture. Use consistent human-readable formatting and an explicit timezone, while preserving separate sample/issuance and retrieval semantics.
3. **Conditions start below the initial viewport in the captured fixture layout.** The water-quality card begins at document y=956 for the 1280x900 capture and y=1040 for 390x844. These positions include the synthetic banner and are not production measurements. The map/discovery area occupies most of the initial view; assess whether users find the existing keyboard skip link or need a visible conditions link.
4. **Raw coordinate precision adds display noise.** Beach 02 shows longitude `-66.89999999999999` in the fixture. Rounding displayed coordinates would improve readability without modifying stored location precision. This observation does not establish a geographic-data error.
5. **Unavailable water quality does not explain its underlying cause.** The card says no recent data is available. It does not distinguish a missing observation from a beach that is not monitored. That is an existing documented limitation of T6; do not score a participant against a distinction the interface does not provide or invent an unavailable reason unsupported by the API.

These are observed interface properties and review recommendations. No application UI was modified during the walkthrough.

## Reproduce or continue

From `frontend/`:

```sh
npx playwright test --config playwright.walkthrough.config.ts
```

The opt-in configuration builds the app, uses the existing synthetic fixtures, writes dated screenshots/observations under `tests/usability/walkthroughs/`, and leaves human result files untouched. It is outside normal `.e2e.ts` discovery. A later run can overwrite artifacts in the same date's directory; preserve an existing evidence set before rerunning it.
