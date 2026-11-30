import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('user_profiles')) return;
  await knex.raw(`
    drop policy user_profiles_read_own on public.user_profiles;
    create policy user_profiles_read_public on public.user_profiles
      for select to anon, authenticated using (true);
    grant select on public.user_profiles to anon;
    update storage.buckets set public = true where id = 'profile-photos';
    notify pgrst, 'reload schema';
  `);
}

export async function down(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('user_profiles')) return;
  await knex.raw(`
    drop policy user_profiles_read_public on public.user_profiles;
    create policy user_profiles_read_own on public.user_profiles
      for select to authenticated using ((select auth.uid()) = user_id);
    revoke select on public.user_profiles from anon;
    update storage.buckets set public = false where id = 'profile-photos';
    notify pgrst, 'reload schema';
  `);
}
