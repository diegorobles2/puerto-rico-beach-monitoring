import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('user_profiles')) return;
  await knex.raw(`
    create table public.community_reports (
      id bigint generated always as identity primary key,
      beach_id bigint not null references public.beaches(id) on delete cascade,
      author_id uuid not null references public.user_profiles(user_id) on delete cascade,
      category text not null check (category in ('conditions', 'crowds', 'cleanliness', 'parking', 'access')),
      message text not null check (char_length(btrim(message)) between 10 and 1000),
      created_at timestamptz not null default now()
    );
    create index community_reports_beach_id_idx on public.community_reports (beach_id, id desc);
    create index community_reports_author_time_idx on public.community_reports (author_id, created_at desc);
    alter table public.community_reports enable row level security;
    revoke all on public.community_reports from public, anon, authenticated;
    revoke all on sequence public.community_reports_id_seq from public, anon, authenticated;
    grant select on public.community_reports to anon, authenticated;
    create policy community_reports_read_public on public.community_reports for select to anon, authenticated using (true);
    notify pgrst, 'reload schema';
  `);
}

export async function down(knex: Knex): Promise<void> {
  await knex.schema.withSchema('public').dropTableIfExists('community_reports');
}
