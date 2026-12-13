# Accessibility verification (#43)

Automated checks live in `frontend/e2e/accessibility.e2e.ts` and run with the rest of the Playwright suite (`npm run test:e2e` in `frontend/`, and the `playwright` job in Frontend CI). They use the synthetic fixtures from #42, so no backend or upstream source is contacted.

An automated axe pass is not a WCAG conformance claim. axe detects a subset of WCAG failures; the manual checks below are recorded separately and must be completed by a person.

## Automated scope

| Area | What is checked |
| ---- |       ---       |
| axe (WCAG 2.0/2.1/2.2 A and AA tags) | Default page; loading, error, and stale condition states; active alerts with an open map popup; empty search results; denied geolocation; 375px viewport. The suite fails on any violation in these scopes, not only critical ones. |
| Keyboard selection | The beach list changes with arrow keys and loads that beach's conditions. Map markers are focusable buttons named "Beach, Municipality" (with "(selected)" on the current one); Enter or Space selects them exactly like a click and opens the same popup. |
| Keyboard tasks | Skip link jumps past the map markers to the conditions; DRNA and NWS source links open from the keyboard; custom dropdowns support arrow-key selection and Escape restores focus without changing the selected beach. |
| Focus visibility | Every tab stop on the page, including Leaflet controls and markers, shows an outline of at least 2px. |
| Small screens | At 320px and 375px: no horizontal page overflow (with long alert text shown), every control is at least 24×24px, and no control is covered by another element. |

Run only this suite: `npx playwright test e2e/accessibility.e2e.ts` from `frontend/`.

## Defects found and fixed

| Defect | Fix |
|   ---  | --- |
| Map markers were SVG circles that could not be reached with the keyboard. | Markers are Leaflet `Marker`s with a `divIcon`: focusable `role="button"` elements with a text name, selected with Enter or Space. |
| Selected marker was shown by size only. | Selected marker is larger, a different color, and has a dark ring; its name includes "(selected)". |
| No way to skip the map's 35+ tab stops. | "Skip map to beach conditions" link (visible on focus) moves focus to the conditions region. |
| Browser default 1px focus outline. | 3px high-contrast `:focus-visible` outline for all controls. |
| "Enterococcus" label on a light blue tile was 4.46:1 contrast (needs 4.5:1). | Card labels use `slate-600`. |
| "Read report" and "Read NWS source" links were 16–19px tall. | Links are at least 24px tall; inputs, selects, and buttons are 44px. |
| Leaflet zoom buttons were 30px. | Zoom buttons are 44px. |
| Leaflet attribution link was distinguished by color only. | Attribution links are underlined. |
| Water-quality loading and unavailable messages were not announced. | Those messages use `role="status"`. |
| Search and select borders were low contrast against white. | Borders use `slate-500`. |

## Documented exception

**Beach marker target size (WCAG 2.5.8).** At island zoom, nearby beaches overlap, so markers can be closer than 24px apart. 2.5.8 exempts targets whose function is available through an equivalent control that meets the requirement. The 44px "Select beach" list offers every visible beach, and the map's help text points to it. Only the `target-size` rule is relaxed, and only for `.beach-marker`; every other rule still runs on the markers.

## Manual checks (reviewer-reported results)

Record the date, browser and version, device/OS, assistive technology (when applicable), and result for each item. Checked items below record Diego's confirmation of completion, not an independent automated or device-level reproduction. See the December 9 record for the available evidence and missing environment details.

The November 17 entry below reports a manual pass, but does not identify the screen reader, phone devices, or results for individual checks. It remains a limited historical record. The subsequent December 9 confirmation is recorded separately rather than backdating or expanding that earlier evidence. Automated Chromium checks do not verify screen-reader behavior or real-device usability.

- [x] Screen-reader navigation: search, filter, select from list/markers, and hear statuses, stale warnings and source links. Reviewer reports pass; screen-reader/browser combination and versions not supplied.
- [x] Screen-reader announcements: loading, error and no-results messages without unexpected focus movement. Reviewer reports pass.
- [x] Actual 200%/400% browser zoom at the checklist's 1280px baseline. Reviewer confirms the listed check passed; browser/version and measurements not supplied.
- [x] Windows High Contrast / forced-colors: visible focus, markers and badges. Reviewer reports pass; OS/browser versions and captures not supplied.
- [x] Physical-device interaction: controls, map/page scrolling and on-screen keyboard. Reviewer reports pass on an iPhone 13 Pro using Safari and a Lenovo Legion Tab 3 using Chrome; this does not establish a separate Android-phone test.
- [x] Status meaning without color alone for water quality, ocean risk, alerts and weather. Reviewer reports pass.
- [x] Reduced-motion behavior during interaction. Reviewer reports pass.

|   Date   |     Reviewer    |  Browser / device  |     Result / notes     |
|   ---    |       ---       |         ---        |           ---          |
| 11/17/26 | Christian Perez | Fire Fox Developer; version, device/OS, screen reader, and phone details not recorded | Original result: "All manual checks pass." Per-check evidence pending; not a verified pass for the checklist above. |

## Manual verification reported by Diego: December 9, 2026 (#80)

**Recorded:** December 9, 2026, America/La_Paz (UTC−04). The exact test date/time was not supplied; this is the documentation date, not an invented execution timestamp.

Diego reported running the website on his **iPhone 13 Pro using Safari** and **Lenovo Legion Tab 3 using Chrome**, with no problems observed. After the remaining screen-reader, zoom, High Contrast, non-color and reduced-motion checks were explicitly listed, he confirmed that he had verified those as well and that they looked good. The checklist above records these as **reviewer-reported passes**. No new automated tests, device sessions or screenshots were produced by the documenting agent.

| Check group | Reported outcome | Evidence and scope |
| --- | --- | --- |
| Screen-reader navigation and announcements | PASS — Diego's confirmation | Confirmation covers the listed remaining checks; assistive technology, browser and versions were not identified. |
| 200%/400% zoom | PASS — Diego's confirmation | No viewport measurements or screenshots supplied. |
| High Contrast / forced colors | PASS — Diego's confirmation | No desktop OS/browser details or captures supplied. |
| Physical-device controls, map scrolling and keyboard | PASS — Diego's confirmation | iPhone 13 Pro with Safari; Lenovo Legion Tab 3 with Chrome. OS and browser versions were not supplied. |
| Text/non-color status meaning | PASS — Diego's confirmation | No issue reported; no per-state captures supplied. |
| Reduced motion during interaction | PASS — Diego's confirmation | No issue reported; exact preference/browser setup not supplied. |

**Result:** The owner reports completing the manual checks without finding a problem. This is human verification evidence, distinct from the existing synthetic Chromium/axe results. It is not a ten-person usability study and does not complete #79 or certify full WCAG 2.2 AA conformance.

**Evidence limits:** The exact tested URL, deployed application revision, OS/browser/screen-reader versions, execution timestamps and screenshots are **NOT VERIFIED** from the supplied account. Device models and mobile browsers are recorded above; the desktop and assistive-technology environments were not identified. Do not substitute the current Git branch commit for the unrecorded tested deployment. Add those details if available to make #80's device-specific record reproducible; the absence of those details does not turn the reported passes into failures. Issue closure remains a team review decision; this documentation change does not close it automatically.

## Browser-assisted review: November 21, 2026

This section preserves what was and was not checked in the November 21 session. Its pending/manual wording describes that historical session, not a withdrawal of Diego's later reported results above.

Inspected genuine local screenshots from branch `issue-43-accessibility`, using the existing synthetic fixtures (Beach 02). Capture: **2026-11-21 21:27:19 UTC / 17:27:19 America/La_Paz**. Environment: Windows, headless Chromium **159.0.8154.6**, Playwright, local production build and preview. No production data was changed. Map tiles are blank fixture images, not evidence of live map imagery.

One temporary Playwright evidence-capture test passed (**1/1**, 35.2 seconds including server startup). It used `e2e/fixtures.ts`, selected Beach 02, measured page overflow, captured the screenshots below, and recorded browser/media observations. The temporary test was removed after capture; it is not part of the committed regression suite. This was browser automation followed by image inspection, not human screen-reader or device testing.

| Check | Observed result | Evidence / limit |
| --- | --- | --- |
| Narrow-screen reflow | Pass for the captured state. At 640px and 320px, page scroll width equaled viewport width. Image review found readable cards and controls with no apparent text clipping. | [640px](accessibility-evidence/reflow-640.png), [320px](accessibility-evidence/reflow-320.png). Resizing is not an actual 200%/400% browser-zoom test; the manual zoom item remains pending. |
| Status meaning without color | Pass for the captured available-data state: water quality says "Suitable" with explanatory text, ocean risk says "high", alerts say "Active alerts", and weather describes the forecast in text. | [Status cards](accessibility-evidence/text-statuses.png). Other states were reviewed in source (`WaterQualityCard`, `OceanRiskCard`, `AlertsCard`, `WeatherCard`), but were not visually captured in this session; the full manual checklist item remains pending. |
| Forced colors | Inconclusive. The media query reported active, but the captured palette and marker computed colors remained the normal colors. The search focus ring was visible. | [Capture](accessibility-evidence/forced-colors.png). This does not verify Windows High Contrast rendering. |
| Reduced motion | The preference query reported `reduce`; zero running animations were observed at the static capture. | [Raw observations](accessibility-evidence/browser-observations.json). Map transitions during interaction were not assessed; the full manual item remains pending. |
| Screen-reader announcements | Not performed. No interactive screen-reader tool was available. | Requires NVDA + Firefox or VoiceOver + Safari; DOM roles do not prove audible announcements. |
| Real phones and on-screen keyboard | Not performed. No physical iOS/Android device was available. | Headless desktop viewport changes do not establish real-phone usability. |

To finish the pending human checks, record the tester and exact browser/OS/device or screen-reader version next to each result. Use a 1280px desktop window at actual 200% and 400% browser zoom; enable Windows High Contrast for the focus/marker checks; use the screen reader to search, select, and hear loading/error/stale messages; and test search, map pan/page scrolling, and the on-screen keyboard on both physical phone platforms.
