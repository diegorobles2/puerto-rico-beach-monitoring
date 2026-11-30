# User profiles and public report-author photos

Users can set a unique handle and upload, replace, or remove a profile photo from
Account settings. The signed-in navigation button displays their photo, or their
initials when no photo is available. Accounts without a saved profile retain the
generic user icon. A profile is optional for browsing beaches.

Usernames and photos are public author identity for the future beach reports tab.
The reports feature now uses this public identity in its selected-beach tab;
see [beach-reports.md](beach-reports.md). A separate public profile page is not
implemented. Reports reference the authenticated author's stable `user_id`, then
read that author's current username/photo. Never accept a
client-supplied username as proof of who submitted a report.

## Persistence and access

- `public.user_profiles` stores `user_id`, `username`, and `avatar_path`.
- Handles are normalized to lowercase, optionally stripping a leading `@`.
  The database accepts only 3–24 ASCII letters, digits, or underscores and has
  a unique constraint, so concurrent claims cannot reserve the same handle.
- The primary key references `auth.users`. Public reads expose only `user_id`,
  `username`, and `avatar_path`; email addresses and Auth records remain private.
  RLS limits inserts and updates to the signed-in user's own row.
- The public Supabase Storage bucket `profile-photos` accepts JPEG, PNG, and
  WebP, with a server-configured 2 MB file limit. Upload names use random UUIDs
  under the authenticated user's UUID folder, not user-supplied filenames.
- Storage INSERT/DELETE policies restrict changes to the owner's folder. Public
  image URLs allow other users to display report-author photos without signing in
  as the author. Object listing remains owner-restricted. Replacements upload a
  new object rather than overwriting an existing object.
- A failed profile save removes the staged upload and retains the prior profile
  and photo. Successful saves remove the previous object afterward. Cleanup is
  best effort: if Storage cleanup itself fails, an unreferenced public object
  may remain and require owner/admin cleanup.
- Photos use public image URLs, not expiring links tied to the current viewer.
  Photo replacement uses a new random object name so other viewers receive the
  new image rather than a previously cached object.
- Handles and photos never grant permissions. Authorization uses the authenticated
  user UUID and database/Storage policies. The browser uses the existing
  publishable key; no secret/service-role key or new environment variable is needed.

## Migration

`backend/src/database/migrations/20261129220000_add_user_profiles.ts` creates the
table, grants, policies, and initially private bucket. The follow-up migration
`20261129230000_publish_report_author_profiles.ts` enables public identity reads
and public image downloads while retaining owner-only writes. Both were applied
to the configured Supabase project on November 29, 2026. Checks verified profile
RLS, public identity read access, the three public fields, owner-only write
policies, and the public 2 MB image bucket. PostgREST schema caches are reloaded.

Normal deployment uses `npm run db:migrate` from `backend/`. The migration does
not create Auth/Storage substitutes on plain PostgreSQL rehearsals: those services
must be provided by Supabase. Rollback refuses to delete a nonempty photo bucket;
remove photos through Storage before rolling back. Rolling back removes profile rows.

## Verification

- `frontend/src/services/profileApi.test.ts`: handle normalization, upload limits,
  unchanged existing photos, duplicate handles, staged-upload cleanup, upload
  failures, removal ordering, avatar-path ownership, and public image URLs.
- `frontend/e2e/profile.e2e.ts`: synthetic Auth/REST/Storage flow for save, reload,
  duplicate rejection, image cleanup/removal, navigation avatar/menu updates,
  logout, and accessibility at 390px and 1280px. No live account or photo is created.
- `backend/src/database/user-profiles-migration.spec.ts`: 18 database checks for
  uniqueness, canonical format, row ownership, ownership transfer denial,
  initial private access, photo-folder isolation, public author reads without
  edit access, public field scope, rollback, and bucket configuration. These ran
  on an isolated local PostgreSQL 18 database with minimal Auth/Storage tables;
  this does not replace testing against the real Storage HTTP service.

Run the frontend checks from `frontend/`:

```powershell
npm.cmd test -- src/services/profileApi.test.ts
npx.cmd playwright test profile.e2e.ts auth.e2e.ts
```

The database suite uses the existing guarded `NWS_MIGRATION_TEST_DATABASE_URL`
and requires a disposable localhost database named `beach_monitoring_migration_test`,
without existing Auth/Storage tables. Backend CI already supplies this database
and runs suites serially. Never point migration tests at a shared Supabase database.

Live bucket configuration and RLS metadata were verified. An actual user must
still verify their own upload after the frontend is deployed; automated browser
results above use synthetic service responses, not production user credentials.
