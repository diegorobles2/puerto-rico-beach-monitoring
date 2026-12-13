import type { Knex } from 'knex';

export async function up(db: Knex): Promise<void> {
  if (!await db.schema.withSchema('public').hasTable('community_reports')) return;
  await db.raw(`
    create table public.community_report_flags (
      id bigint generated always as identity primary key,
      report_id bigint not null references public.community_reports(id) on delete cascade,
      reporter_id uuid not null references auth.users(id) on delete cascade,
      reason text not null check (reason in ('harassment', 'spam', 'personal-information', 'misleading-safety', 'other')),
      created_at timestamptz not null default now(),
      reviewed_at timestamptz,
      unique (report_id, reporter_id)
    );
    create index community_report_flags_reporter_time_idx on public.community_report_flags (reporter_id, created_at desc);
    create index community_report_flags_pending_idx on public.community_report_flags (created_at, id) where reviewed_at is null;
    alter table public.community_report_flags enable row level security;
    revoke all on public.community_report_flags from public, anon, authenticated;
    revoke all on sequence public.community_report_flags_id_seq from public, anon, authenticated;
    notify pgrst, 'reload schema';
  `);
}

export async function down(db: Knex): Promise<void> {
  await db.schema.withSchema('public').dropTableIfExists('community_report_flags');
}
