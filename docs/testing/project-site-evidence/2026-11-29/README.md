# Public project-site verification — issue #82

**Assessment: the genuine Pages deployment and core browser checks are verified; full HTML-link acceptance remains incomplete because five GitHub documentation links returned 429/503.** Their versioned raw content was reachable with HTTP 200. No application or hosting configuration was changed to hide those responses. This record does not certify the Render application or O1–O4 acceptance.

## Deployment provenance

- Public URL: <https://diegorobles2.github.io/puerto-rico-beach-monitoring/>.
- Source: `main`, commit `3c9a9bd252da4c496c1c188b9d0727b1a360713a`.
- [Successful workflow 46222620782](https://github.com/diegorobles2/puerto-rico-beach-monitoring/actions/runs/46222620782), created November 29, 2026 at 03:57:05 UTC.
- GitHub deployment ID **8139879192**; successful deployment status recorded **November 29 at 03:57:43 UTC** (November 28 at 23:57:43 America/La_Paz).
- Pages API reports workflow-based builds, public HTTPS hosting, and `main` source. The `github-pages` environment allows `main`. The versioned workflow grants the deploy job `pages: write` and `id-token: write`; the completed deploy job provides actual execution evidence.
- Sanitized API/workflow responses: [deployment.json](deployment.json). No authenticated browser session, tokens or deployment secrets are included.

This was an actual production Pages deployment, not the successful PR #87 build. #81 subsequently merged into `dev` as `fcdb6b0`; its downloads are not in this captured `main` release. No release PR was merged or deployment triggered as part of this check.

## Anonymous browser checks

Captured **November 29, 2026 at 04:39 UTC** (00:39 America/La_Paz), using locally installed Playwright/Chromium on Windows, with no authentication or response interception. [browser-checks.json](browser-checks.json) records exact timestamps, browser version, URLs, statuses and measurements. The screenshots are genuine captures of the live deployed informational website.

| Check | Observed result |
| --- | --- |
| Nested repository URL | HTTP 200; four objective cards rendered. |
| CSS and JavaScript | HTTP 200 at the nested `/puerto-rico-beach-monitoring/assets/` paths; no page JavaScript errors recorded. |
| Navigation | Overview, Architecture, Demo and Evidence anchors worked at desktop and narrow viewport widths. |
| Keyboard | First Tab focused the visible Skip to content link; Enter moved focus to `main`. Eight subsequent link stops had solid focus outlines. This is a limited keyboard path, not complete accessibility certification. |
| Desktop reflow | 1280×900 viewport; document width 1280, no horizontal overflow. |
| Narrow-screen reflow | 390×844 desktop Chromium viewport; document width 390, no horizontal overflow; objective cards use one 350px column. Screenshot review found readable stacked content/navigation. No physical phone, touch or on-screen keyboard was tested. |
| Render demo link | Opened the actual link: `https://pr-beach-frontend.onrender.com/`, HTTP 200, title Puerto Rico Beach Monitoring. This verifies the frontend document only; backend operation was not assessed. |
| Documentation revision | All eight unique objective documentation URLs pin the same 40-character build revision, matching the deployment commit. |
| Documentation availability | Three GitHub HTML links returned 200. Five returned 429/503; each corresponding public raw-content URL returned 200. One subsequent normal anonymous browser navigation to each of those five returned 503; these results are retained separately. Full HTML-link success remains unverified. |
| Corrected accessibility limitations | The linked `docs/testing/accessibility.md` returned 200 and contains screen-reader requirements and pending/inconclusive manual checks. Its public raw-content hash and URL are retained. |
| Artifact links | Zero artifact links are present in this deployed revision. Every objective explicitly says no generated artifacts are published. There are no deployed artifact downloads to test yet; the #81 downloads require a later release. |

## Objective claims

The four displayed statuses are **partial**, matching the versioned manifest. O1/O2 cite the dated November 18 result of 49 browser tests; those are historical suite results, not 49 tests per objective, current CI counts or new tests executed here. O3 labels its 50-user/ten-minute performance result as local and leaves hosted performance unverified. O4 keeps human usability and manual accessibility checks pending/inconclusive. The deployed O3 text that the raw acceptance report is absent accurately reflects that release's files, but is superseded in `dev` by #81; it must not be quoted as the current repository state.

The DOM-to-manifest check verifies what was deployed, not the original underlying experimental results. The [retained #81 assessment](../../final-verification-evidence.md) supplies the newly preserved raw evidence and its separate limits.

## Screenshots

- [desktop.png](desktop.png): 1280px-wide full live page, including all four statuses and the nested-site layout.
- [keyboard-skip-link.png](keyboard-skip-link.png): visible keyboard-focused skip link.
- [mobile.png](mobile.png): full live page at 390×844 desktop Chromium viewport; not a physical-device test.

## Reproduce and finish

With existing frontend dependencies and Playwright Chromium installed, run from the repository root:

```sh
node scripts/verify-project-site.cjs
```

The command makes ordinary public read-only requests and captures dated evidence. It does not build/deploy the site, modify application data or run a load test. An incomplete HTML-link check exits nonzero; raw-content fallbacks remain explicitly distinguished from the actual HTML link. Preserve this dated set before rerunning because same-day captures overwrite files. The extra normal-browser retry in this record was a separate one-off check, whose outcomes remain in `browser-checks.json`.

Remaining work for full #82 acceptance: recheck the five affected GitHub HTML links from an unrestricted browser/network; when #81 reaches `main`, verify that deployment's 12 declared downloads and revision separately. Existing hosting permissions need no change, and no application defect was established by GitHub's transient responses. Keep #82 open until these link/publication limits are resolved.
