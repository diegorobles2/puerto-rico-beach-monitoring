# Beach community reports

The selected beach has separate Conditions and Community reports tabs. Reports
are visitor observations, not official DRNA/NWS readings or swimming-safety
guarantees. The notice remains visible above the feed and posting form.

## Behavior

- Everyone can read a beach's reports, newest first, with public author username,
  profile photo/initials, category, and a server-generated posting timestamp.
- The reports feed is shown first. A circular + button opens the composer (or
  sign-in/profile setup prompt). Closing it retains the draft; successful posting
  closes it, returns focus to the + button, and places the new report in the feed.
- Signed-in users with a saved username can post a 10–1000 character plain-text
  observation about conditions, crowds, cleanliness, parking, or access.
- Login/account navigation retains the selected beach. Changing beaches resets
  that beach's report feed/form. Switching between Conditions and Reports keeps
  an in-progress draft for the same beach.
- Reports load only after the tab is first opened. Pagination loads 20 records
  per page and retains existing reports if a later page fails. Failed submissions
  retain the draft. A successful submission appears immediately and persists in
  the database.
- Editing/deleting one's reports, moderation/flagging, report attachments, and
  notifications are not implemented in this first create/read feature.

## API and persistence

- `GET /reports/:beachId?before=:reportId` is public and returns
  `{ items, nextCursor }`. Cursors are positive PostgreSQL bigint identifiers.
- `POST /reports/:beachId` accepts only `{ category, message }` and requires a
  Bearer token verified by the existing Supabase Auth service. The backend takes
  `author_id` from that verified identity, never from a client-supplied body.
- Invalid beaches return 404; malformed content/cursors return 400; missing or
  expired credentials return 401; a missing author profile returns 403.
- A per-author one-minute submission cooldown returns 429. A transaction-scoped
  advisory lock serializes requests by the same author, including across beaches.
- `community_reports` references `beaches` and `user_profiles`, with category and
  message-length constraints and indexes for beach pagination and author cooldowns.
- RLS permits public reads. Anonymous/authenticated Data API clients cannot write
  reports directly, so they cannot bypass backend token verification and cooldowns.
- Responses expose public author identity only, without account email addresses.
  Text is rendered as plain React text, not HTML. Public profile images reuse the
  profile-photo bucket and the shared avatar component.

The migration is
`backend/src/database/migrations/20261129233000_add_community_reports.ts`.
It depends on the preceding Supabase profile migrations. Plain PostgreSQL
rehearsals without profiles skip this Supabase-backed feature's schema.
It was applied to the configured Supabase project on November 29, 2026. Metadata
checks confirmed report RLS, public SELECT access, denial of authenticated direct
INSERT/UPDATE/DELETE, and the primary key plus both query indexes. No production
reports were inserted by migration verification.

## Verification

- `backend/src/reports/reports.controller.spec.ts` checks real Nest HTTP routing,
  public reads, beach validation, missing/expired credentials, verified author
  assignment, impersonation-field rejection, and content validation.
- `backend/src/database/user-profiles-migration.spec.ts` includes six report
  persistence tests for beach/author identity, profile requirements, cooldowns,
  pagination, cursor validation, public reads, and direct-write denial. They use
  a guarded disposable localhost database, never production report fixtures.
- `frontend/src/services/reportsApi.test.ts` checks response shape/beach identity,
  access-token use, missing sessions, and safe cooldown errors.
- `frontend/e2e/reports.e2e.ts` covers public author photos, selected-beach changes,
  official/community separation, posting, retained drafts, errors, pagination,
  reload persistence, and keyboard return to Conditions using synthetic services.

Run from the respective app directories:

```powershell
# backend: database cases need the existing guarded NWS_MIGRATION_TEST_DATABASE_URL
npm.cmd test -- --runInBand reports.controller.spec.ts user-profiles-migration.spec.ts

# frontend
npm.cmd test -- src/services/reportsApi.test.ts
npx.cmd playwright test reports.e2e.ts accessibility.e2e.ts layout.e2e.ts
```

Browser report screenshots under Playwright's ignored `test-results/` directory
show synthetic fixtures. A hosted end-to-end posting check requires release of
the backend/frontend and an actual user's account; no production reports are
fabricated by automated tests.
