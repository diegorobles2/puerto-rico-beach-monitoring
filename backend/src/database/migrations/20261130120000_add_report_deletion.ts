import type { Knex } from 'knex';

// Author deletion removes a report's text immediately but keeps a content-free row so
// that deleting and reposting cannot bypass the per-author submission cooldown.
export async function up(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('community_reports')) return;
  await knex.raw(`
    alter table public.community_reports add column deleted_at timestamptz;
    alter table public.community_reports alter column message drop not null;
    alter table public.community_reports drop constraint community_reports_message_check;
    alter table public.community_reports add constraint community_reports_message_check check (
      (deleted_at is null and message is not null and char_length(btrim(message)) between 10 and 1000)
      or (deleted_at is not null and message is null)
    );
    drop policy community_reports_read_public on public.community_reports;
    create policy community_reports_read_public on public.community_reports
      for select to anon, authenticated using (deleted_at is null);
    notify pgrst, 'reload schema';
  `);
}

export async function down(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('community_reports')) return;
  await knex.raw(`
    delete from public.community_reports where deleted_at is not null;
    drop policy community_reports_read_public on public.community_reports;
    create policy community_reports_read_public on public.community_reports
      for select to anon, authenticated using (true);
    alter table public.community_reports drop constraint community_reports_message_check;
    alter table public.community_reports alter column message set not null;
    alter table public.community_reports add constraint community_reports_message_check
      check (char_length(btrim(message)) between 10 and 1000);
    alter table public.community_reports drop column deleted_at;
    notify pgrst, 'reload schema';
  `);
}
