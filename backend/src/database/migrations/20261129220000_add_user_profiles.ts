import type { Knex } from 'knex';

export async function up(knex: Knex): Promise<void> {
  // Plain PostgreSQL rehearsals have no Supabase Auth/Storage services.
  if (!await knex.schema.withSchema('auth').hasTable('users')) return;
  if (!await knex.schema.withSchema('storage').hasTable('objects')) {
    throw new Error('Supabase Storage must be available before enabling profiles');
  }
  await knex.raw(`
    create table public.user_profiles (
      user_id uuid primary key references auth.users(id) on delete cascade,
      username varchar(24) not null unique,
      avatar_path text,
      constraint user_profiles_username_format check (username ~ '^[a-z0-9_]{3,24}$'),
      constraint user_profiles_avatar_owner check (
        avatar_path is null or (
          split_part(avatar_path, '/', 1) = user_id::text
          and avatar_path ~ '^[0-9a-f-]{36}/[0-9a-f-]{36}\\.(jpg|png|webp)$'
        )
      )
    );
    alter table public.user_profiles enable row level security;
    revoke all on public.user_profiles from public, anon, authenticated;
    grant select, insert, update on public.user_profiles to authenticated;
    create policy user_profiles_read_own on public.user_profiles
      for select to authenticated using ((select auth.uid()) = user_id);
    create policy user_profiles_insert_own on public.user_profiles
      for insert to authenticated with check ((select auth.uid()) = user_id);
    create policy user_profiles_update_own on public.user_profiles
      for update to authenticated using ((select auth.uid()) = user_id)
      with check ((select auth.uid()) = user_id);

    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values ('profile-photos', 'profile-photos', false, 2097152, array['image/jpeg', 'image/png', 'image/webp']);

    create policy profile_photos_read_own on storage.objects for select to authenticated
      using (bucket_id = 'profile-photos' and split_part(name, '/', 1) = (select auth.uid())::text);
    create policy profile_photos_insert_own on storage.objects for insert to authenticated
      with check (bucket_id = 'profile-photos' and split_part(name, '/', 1) = (select auth.uid())::text);
    create policy profile_photos_delete_own on storage.objects for delete to authenticated
      using (bucket_id = 'profile-photos' and split_part(name, '/', 1) = (select auth.uid())::text);
    notify pgrst, 'reload schema';
  `);
}

export async function down(knex: Knex): Promise<void> {
  if (!await knex.schema.withSchema('public').hasTable('user_profiles')) return;
  const photo = await knex.withSchema('storage').table('objects').where({ bucket_id: 'profile-photos' }).first('id');
  if (photo) throw new Error('Remove profile photos through Supabase Storage before rolling back profiles');
  await knex.raw(`
    drop policy profile_photos_read_own on storage.objects;
    drop policy profile_photos_insert_own on storage.objects;
    drop policy profile_photos_delete_own on storage.objects;
    delete from storage.buckets where id = 'profile-photos';
    drop table public.user_profiles;
  `);
}
