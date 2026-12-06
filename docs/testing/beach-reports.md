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
- Signed-in authors see a Delete button only on their own reports. It asks for
  confirmation (focus moves to Cancel), then removes the report from the feed,
  announces "Your report was deleted.", and returns focus to the + button. A
  failed deletion keeps the report and shows a safe error message; an already
  deleted report (404) is treated as deleted.
- Signed-in visitors can use **Report** on another author's post and choose a
  reason: harassment, spam, personal information, misleading safety claims, or
  another concern. Guests are prompted to log in. Failed submissions retain the
  selected reason; success confirms the complaint without hiding the post.
- Editing reports, an in-app moderation dashboard, admin tools, report attachments, and
  notifications are not implemented (#50 excludes edit/admin functionality).

## API and persistence

- `GET /reports/:beachId?before=:reportId` is public and returns
  `{ items, nextCursor }`. Cursors are positive PostgreSQL bigint identifiers.
- `POST /reports/:beachId` accepts only `{ category, message }` and requires a
  Bearer token verified by the existing Supabase Auth service. The backend takes
  `author_id` from that verified identity, never from a client-supplied body.
- `DELETE /reports/:beachId/:reportId` requires a verified Bearer token and
  returns 204. Only the author taken from that token may delete: another user
  gets 403, a missing, already deleted, or other-beach report gets 404, and a
  malformed identifier gets 400.
- Invalid beaches return 404; malformed content/cursors return 400; missing or
  expired credentials return 401; a missing author profile returns 403.
- A per-author one-minute submission cooldown returns 429. A transaction-scoped
  advisory lock serializes requests by the same author, including across beaches.
- Deletion removes the report text immediately (`message` becomes null) and sets
  `deleted_at`. The content-free row still counts toward the cooldown, so
  deleting and reposting cannot bypass it. A check constraint requires live rows
  to have 10–1000 characters and deleted rows to have no text.
- `community_reports` references `beaches` and `user_profiles`, with category and
  message-length constraints and indexes for beach pagination and author cooldowns.
- RLS permits public reads of live reports only (`deleted_at is null`).
  Anonymous/authenticated Data API clients cannot insert, update, or delete
  reports directly, so they cannot bypass backend token verification and cooldowns.
- Reports live only in `community_reports`. The report service reads `beaches`
  and `user_profiles` but never writes them or any official DRNA/NWS table; a
  database test runs posting and deletion under a role that can write nothing else.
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

Author deletion is added by
`backend/src/database/migrations/20261130120000_add_report_deletion.ts`, which
also skips when `community_reports` does not exist. It was applied to the
configured hosted Supabase project on December 6, 2026. Its rollback hard-deletes content-free rows
before restoring the original constraints.

## Moderation and retention policy (partially decided)

#50 requires this policy before public release. On December 6, 2026, Diego
confirmed that the whole team shares responsibility for reviewing complaints
and removing inappropriate reports. The remaining proposed rules and retention
period still need approval. The complaint channel was selected on December 6: the in-app
**Report** button sends private flags to the team's database review queue.

- **Content rules:** observations about the selected beach only. No personal
  information about others, harassment, advertising, or claims that a beach is
  officially safe or unsafe.
- **Author deletion:** available now. Text is removed immediately; the
  content-free row keeps category, author, beach, and timestamps for abuse limits.
- **Moderation responsibility (confirmed):** all team members share responsibility
  for reviewing complaints and removing inappropriate reports. Until a
  moderation dashboard exists, authorized team members review private flags and
  remove rule-breaking reports through the database. No admin UI is planned in #50.
- **Retention:** live reports are kept until their author deletes them or the team
  removes them. Proposed: purge content-free deleted rows after 30 days, and
  delete a user's reports when their account is deleted (already enforced:
  `auth.users` → `user_profiles` → `community_reports` cascade on delete).
- **Before public release:** approve the remaining content and retention rules,
  apply the required migrations, and publish the policy near the posting form.

### Private complaints and team review

`POST /reports/:beachId/:reportId/flags` requires a verified Bearer token and
accepts only `{ reason }`. The server derives the reporter identity. Successful
and duplicate submissions return 204. Missing/deleted/other-beach posts return
404; reporting your own post returns 403. One complaint per reporter/post is
stored; new complaints across posts are limited to one per minute, serialized
per reporter. A complaint does not automatically remove or change the post.

The new Knex migration `20261206120000_add_report_flags.ts` creates
`community_report_flags` with a reason, private reporter UUID, timestamps and
nullable `reviewed_at`. It stores no copied post text. RLS is enabled and all
public/anonymous/authenticated Data API privileges are revoked: visitors cannot
read complaints or bypass backend validation by writing directly. Only
authorized backend/database access can handle the queue. The migration is not
applied automatically by the app. It was explicitly applied to the configured
hosted Supabase project on December 6, 2026, alongside the deletion migration
(Knex batch 12). Verification confirmed `deleted_at`, the complaint table and its
enabled RLS, a successful reports query, and an unchanged report-row count. No
sample reports or complaints were inserted during that verification.

Authorized team members can review pending complaints through the Supabase SQL
Editor or equivalent privileged database access:

```sql
select f.id as complaint_id, f.report_id, f.reason, f.created_at,
       r.beach_id, r.category, r.message, r.deleted_at
from public.community_report_flags f
join public.community_reports r on r.id = f.report_id
where f.reviewed_at is null
order by f.created_at, f.id
limit 100;
```

Review the post and decide whether it violates the approved policy. To remove
it, set the report's `message = null` and `deleted_at = now()` using its exact
ID, as the author-delete workflow does. Mark the reviewed complaint's
`reviewed_at` in the same transaction after resolving it. A dismissed complaint
only needs its review timestamp; leave the post unchanged. Never use a reporter's
credentials or share database/service secrets with public clients. Review is
manual: this change does not send email notifications or grant moderator access
to ordinary app accounts. Complaint retention still needs a team decision.

## Verification

- Complaint coverage includes private database permissions, validated/verified
  reporter identity, retry deduplication, cross-post cooldowns, self/deleted-post
  rejection, rollback, guest login guidance, mobile form accessibility, and
  submission errors without removal of the underlying report.
- `backend/src/reports/reports.controller.spec.ts` checks real Nest HTTP routing,
  public reads, beach validation, missing/expired credentials, verified author
  assignment, impersonation-field rejection, and content validation. For
  deletion it checks missing/expired credentials (401), the verified author
  passed to the service, 204 with no body, invalid report/beach ids (400), and
  403/404 responses.
- `backend/src/database/user-profiles-migration.spec.ts` includes report
  persistence tests for beach/author identity, profile requirements, cooldowns,
  pagination, cursor validation, public reads, and direct-write denial. Deletion
  tests cover author deletion with immediate text removal, rejection of another
  user (403), missing/deleted/other-beach reports (404), the cooldown surviving
  deletion, hidden deleted rows and denied direct delete/update through RLS, the
  live/deleted check constraint, the restricted-role test that official tables
  are untouched, and migration rollback. They use a guarded disposable localhost
  database, never production report fixtures.
- `frontend/src/services/reportsApi.test.ts` checks response shape/beach identity,
  access-token use, missing sessions, and safe cooldown errors, plus delete
  requests, 404-as-deleted, and safe 401/403/5xx delete errors.
- `frontend/e2e/reports.e2e.ts` covers public author photos, selected-beach changes,
  official/community separation, posting, retained drafts, errors, pagination,
  reload persistence, and keyboard return to Conditions using synthetic services.
  The deletion test checks that only the author's report has Delete, confirmation
  focus and Cancel, an axe scan of the open confirmation, a failed delete that
  keeps the report, the request path and token, removal and announcement,
  focus return, and persistence after reload. Anonymous readers see no Delete.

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
