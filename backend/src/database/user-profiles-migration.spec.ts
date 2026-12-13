import knex, { type Knex } from 'knex';
import { up, down } from './migrations/20261129220000_add_user_profiles';
import { up as publishProfiles, down as unpublishProfiles } from './migrations/20261129230000_publish_report_author_profiles';
import { up as createReports } from './migrations/20261129233000_add_community_reports';
import { up as addReportDeletion, down as removeReportDeletion } from './migrations/20261130120000_add_report_deletion';
import { up as addReportFlags, down as removeReportFlags } from './migrations/20261206120000_add_report_flags';
import { ReportsService } from '../reports/reports.service';

const connection = process.env.NWS_MIGRATION_TEST_DATABASE_URL;
const local = (() => {
  try { const url = new URL(connection ?? ''); return ['localhost', '127.0.0.1'].includes(url.hostname) && url.pathname === '/beach_monitoring_migration_test'; }
  catch { return false; }
})();
const alice = '11111111-1111-4111-8111-111111111111';
const bob = '22222222-2222-4222-8222-222222222222';
const file = 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa.png';

(local ? describe : describe.skip)('Supabase profile migration and ownership policies', () => {
  let db: Knex;
  let trx: Knex.Transaction;
  let prepared = false;
  beforeAll(async () => {
    db = knex({ client: 'pg', connection });
    if (await db.schema.withSchema('auth').hasTable('users') || await db.schema.withSchema('storage').hasTable('objects')) throw new Error('Profile tests require an isolated database without Auth/Storage tables');
    await db.raw(`
      do $$ begin
        if not exists (select from pg_roles where rolname = 'anon') then create role anon nologin; end if;
        if not exists (select from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
      end $$;
      create schema auth;
      create table auth.users (id uuid primary key);
      create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
      grant usage on schema auth to authenticated;
      create schema storage;
      create table storage.buckets (id text primary key, name text, public boolean, file_size_limit bigint, allowed_mime_types text[]);
      create table storage.objects (id uuid primary key default gen_random_uuid(), bucket_id text references storage.buckets(id), name text);
      alter table storage.objects enable row level security;
      grant usage on schema storage to authenticated;
      grant select, insert, update, delete on storage.objects to authenticated;
    `);
    prepared = true;
    await up(db);
    await db.withSchema('auth').table('users').insert([{ id: alice }, { id: bob }]);
  });
  afterAll(async () => {
    if (prepared) {
      await down(db);
      await db.raw('drop schema storage cascade; drop schema auth cascade;');
    }
    await db?.destroy();
  });
  beforeEach(async () => { trx = await db.transaction(); });
  afterEach(async () => { await trx?.rollback(); });
  async function asUser(id: string) {
    await trx.raw('set local role authenticated');
    await trx.raw("select set_config('request.jwt.claim.sub', ?, true)", [id]);
  }
  it('allows saving and reading only the signed-in profile', async () => {
    await trx('user_profiles').insert({ user_id: bob, username: 'other_user' });
    await asUser(alice);
    await trx('user_profiles').insert({ user_id: alice, username: 'diego' });
    expect(await trx('user_profiles').select('username')).toEqual([{ username: 'diego' }]);
    expect(await trx('user_profiles').where({ user_id: bob }).update({ username: 'stolen' })).toBe(0);
  });
  it('reserves a handle across accounts', async () => {
    await trx('user_profiles').insert({ user_id: alice, username: 'diego' });
    await asUser(bob);
    await expect(trx('user_profiles').insert({ user_id: bob, username: 'diego' })).rejects.toMatchObject({ code: '23505' });
  });
  it.each(['DIEGO', 'xy', 'bad name', 'x'.repeat(25)])('rejects noncanonical handle %s at the database boundary', async username => {
    await asUser(alice);
    await expect(trx('user_profiles').insert({ user_id: alice, username })).rejects.toMatchObject({ code: username.length > 24 ? '22001' : '23514' });
  });
  it('rejects creating another account profile', async () => {
    await asUser(alice);
    await expect(trx('user_profiles').insert({ user_id: bob, username: 'stolen' })).rejects.toMatchObject({ code: '42501' });
  });
  it('rejects transferring ownership on update', async () => {
    await trx('user_profiles').insert({ user_id: alice, username: 'diego' });
    await asUser(alice);
    await expect(trx('user_profiles').where({ user_id: alice }).update({ user_id: bob })).rejects.toMatchObject({ code: '42501' });
  });
  it('rejects referencing another user photo', async () => {
    await asUser(alice);
    await expect(trx('user_profiles').insert({ user_id: alice, username: 'diego', avatar_path: `${bob}/${file}` })).rejects.toMatchObject({ code: '23514' });
  });
  it('denies anonymous profile reads', async () => {
    await trx.raw('set local role anon');
    await expect(trx('user_profiles').select('*')).rejects.toMatchObject({ code: '42501' });
  });
  it('isolates photo reads and deletes by account folder', async () => {
    await trx.withSchema('storage').table('objects').insert({ bucket_id: 'profile-photos', name: `${bob}/${file}` });
    await asUser(alice);
    await trx.withSchema('storage').table('objects').insert({ bucket_id: 'profile-photos', name: `${alice}/${file}` });
    expect(await trx.withSchema('storage').table('objects').select('name')).toEqual([{ name: `${alice}/${file}` }]);
    expect(await trx.withSchema('storage').table('objects').where({ name: `${bob}/${file}` }).delete()).toBe(0);
  });
  it('rejects uploading into another user folder', async () => {
    await asUser(alice);
    await expect(trx.withSchema('storage').table('objects').insert({ bucket_id: 'profile-photos', name: `${bob}/${file}` })).rejects.toMatchObject({ code: '42501' });
  });
  it('configures a private, image-only 2 MB bucket', async () => {
    const bucket = await trx.withSchema('storage').table('buckets').where({ id: 'profile-photos' }).first();
    expect(bucket.public).toBe(false);
    expect(Number(bucket.file_size_limit)).toBe(2097152);
    expect(bucket.allowed_mime_types).toEqual(['image/jpeg', 'image/png', 'image/webp']);
  });

  describe('public report-author identity', () => {
    beforeEach(async () => {
      await publishProfiles(trx);
      await trx('user_profiles').insert({ user_id: bob, username: 'report_author', avatar_path: `${bob}/${file}` });
    });
    it('lets another user read the author handle/photo without editing them', async () => {
      await asUser(alice);
      expect(await trx('user_profiles').where({ user_id: bob }).first()).toEqual({ user_id: bob, username: 'report_author', avatar_path: `${bob}/${file}` });
      expect(await trx('user_profiles').where({ user_id: bob }).update({ username: 'stolen' })).toBe(0);
    });
    it('allows anonymous reads of only public identity fields, without access to Auth records', async () => {
      await trx.raw('set local role anon');
      const rows = await trx('user_profiles').select('*');
      expect(Object.keys(rows[0]).sort()).toEqual(['avatar_path', 'user_id', 'username']);
      expect(rows[0].username).toBe('report_author');
      await expect(trx.withSchema('auth').table('users').select('*')).rejects.toMatchObject({ code: '42501' });
    });
    it('publishes photo downloads while preserving type and size restrictions', async () => {
      const bucket = await trx.withSchema('storage').table('buckets').where({ id: 'profile-photos' }).first();
      expect(bucket.public).toBe(true);
      expect(Number(bucket.file_size_limit)).toBe(2097152);
      expect(bucket.allowed_mime_types).toEqual(['image/jpeg', 'image/png', 'image/webp']);
    });
    it('still rejects uploads into another author folder', async () => {
      await asUser(alice);
      await expect(trx.withSchema('storage').table('objects').insert({ bucket_id: 'profile-photos', name: `${bob}/${file}` })).rejects.toMatchObject({ code: '42501' });
    });
    it('can restore private profile access without deleting author data', async () => {
      await unpublishProfiles(trx);
      await asUser(alice);
      expect(await trx('user_profiles').select('*')).toEqual([]);
    });
  });

  describe('beach report persistence', () => {
    let reports: ReportsService;
    beforeEach(async () => {
      await publishProfiles(trx);
      await trx.schema.createTable('beaches', table => { table.bigInteger('id').primary(); });
      await trx('beaches').insert([{ id: 1 }, { id: 2 }]);
      await trx('user_profiles').insert([{ user_id: alice, username: 'alice', avatar_path: `${alice}/${file}` }, { user_id: bob, username: 'bob' }]);
      await createReports(trx);
      await addReportDeletion(trx);
      await addReportFlags(trx);
      reports = new ReportsService(trx);
    });
    it('stores a private complaint, deduplicates retries and keeps the report visible', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await reports.flag(1, report.id, bob, { reason: 'spam' });
      await reports.flag(1, report.id, bob, { reason: 'spam' });
      const flags = await trx('community_report_flags').select('*');
      expect(flags).toHaveLength(1);
      expect(flags[0]).toMatchObject({ reporter_id: bob, reason: 'spam', reviewed_at: null });
      expect((await reports.findAll(1)).items).toHaveLength(1);
      await asUser(alice);
      await expect(trx.transaction(sp => sp('community_report_flags').select('*'))).rejects.toMatchObject({ code: '42501' });
      await expect(trx.transaction(sp => sp('community_report_flags').insert({ report_id: report.id, reporter_id: alice, reason: 'spam' }))).rejects.toMatchObject({ code: '42501' });
    });
    it('rejects self-reporting, invalid identity fields, missing, other-beach and deleted posts', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await expect(reports.flag(1, report.id, alice, { reason: 'spam' })).rejects.toMatchObject({ status: 403 });
      await expect(reports.flag(1, report.id, bob, { reason: 'spam', reporterId: alice })).rejects.toMatchObject({ status: 400 });
      await expect(reports.flag(2, report.id, bob, { reason: 'spam' })).rejects.toMatchObject({ status: 404 });
      await expect(reports.flag(1, '99999', bob, { reason: 'spam' })).rejects.toMatchObject({ status: 404 });
      await reports.remove(1, report.id, alice);
      await expect(reports.flag(1, report.id, bob, { reason: 'spam' })).rejects.toMatchObject({ status: 404 });
    });
    it('limits complaints across posts and supports migration rollback', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      const [other] = await trx('community_reports').insert({ beach_id: 1, author_id: alice, category: 'crowds', message: 'Another observation at the beach.' }).returning('id');
      await reports.flag(1, report.id, bob, { reason: 'spam' });
      await expect(reports.flag(1, String(other.id), bob, { reason: 'harassment' })).rejects.toMatchObject({ status: 429 });
      await removeReportFlags(trx);
      expect(await trx.schema.hasTable('community_report_flags')).toBe(false);
    });
    it('persists a report with its verified author identity and selected beach', async () => {
      const result = await reports.create(1, alice, { category: 'parking', message: '  Parking is nearly full today.  ' });
      expect(result).toMatchObject({ beachId: '1', category: 'parking', message: 'Parking is nearly full today.', author: { userId: alice, username: 'alice' } });
      expect((await reports.findAll(1)).items).toEqual([result]);
      expect((await reports.findAll(2)).items).toEqual([]);
    });
    it('requires an existing beach and a completed author profile', async () => {
      await expect(reports.create(99, alice, { category: 'parking', message: 'Parking is nearly full today.' })).rejects.toMatchObject({ status: 404 });
      await expect(reports.create(1, '33333333-3333-4333-8333-333333333333', { category: 'parking', message: 'Parking is nearly full today.' })).rejects.toMatchObject({ status: 403 });
    });
    it('limits repeat submissions by the same author across beaches', async () => {
      await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await expect(reports.create(2, alice, { category: 'parking', message: 'Another observation from today.' })).rejects.toMatchObject({ status: 429 });
      await expect(reports.create(1, bob, { category: 'access', message: 'The main entrance is open today.' })).resolves.toMatchObject({ author: { userId: bob } });
    });
    it('paginates newest-first without mixing beaches or repeating reports', async () => {
      await trx('community_reports').insert(Array.from({ length: 25 }, (_, i) => ({ beach_id: 1, author_id: alice, category: 'crowds', message: `Synthetic observation number ${i}.` })));
      await trx('community_reports').insert({ beach_id: 2, author_id: bob, category: 'crowds', message: 'Only for the second beach.' });
      const first = await reports.findAll(1);
      expect(first.items).toHaveLength(20);
      const second = await reports.findAll(1, first.nextCursor!);
      expect(second.items).toHaveLength(5);
      expect(second.nextCursor).toBeNull();
      expect(new Set([...first.items, ...second.items].map(item => item.id)).size).toBe(25);
      expect(first.items.every(item => item.beachId === '1')).toBe(true);
    });
    it('rejects invalid cursors before issuing a database query', async () => {
      await expect(reports.findAll(1, '9223372036854775808')).rejects.toMatchObject({ status: 400 });
      await expect(reports.findAll(1, '1;drop table beaches')).rejects.toMatchObject({ status: 400 });
    });
    it('permits public reads but denies direct API writes that bypass backend verification', async () => {
      await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await asUser(bob);
      expect(await trx('community_reports').select('message')).toHaveLength(1);
      await expect(trx('community_reports').insert({ beach_id: 1, author_id: alice, category: 'parking', message: 'Pretending to be another author.' })).rejects.toMatchObject({ code: '42501' });
    });
    it('lets the author delete their own report and removes its text immediately', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await expect(reports.remove(1, report.id, alice)).resolves.toBeUndefined();
      expect((await reports.findAll(1)).items).toEqual([]);
      const row = await trx('community_reports').where({ id: report.id }).first();
      expect(row.message).toBeNull();
      expect(row.deleted_at).toBeInstanceOf(Date);
    });
    it('rejects deletion by another user and keeps the report', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await expect(reports.remove(1, report.id, bob)).rejects.toMatchObject({ status: 403 });
      expect((await reports.findAll(1)).items.map(item => item.id)).toEqual([report.id]);
    });
    it('returns 404 for missing, already deleted, or other-beach reports', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await expect(reports.remove(2, report.id, alice)).rejects.toMatchObject({ status: 404 });
      await expect(reports.remove(1, '999999', alice)).rejects.toMatchObject({ status: 404 });
      await reports.remove(1, report.id, alice);
      await expect(reports.remove(1, report.id, alice)).rejects.toMatchObject({ status: 404 });
      await expect(reports.remove(1, '1;drop table beaches', alice)).rejects.toMatchObject({ status: 400 });
    });
    it('does not reset the posting cooldown when a report is deleted', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await reports.remove(1, report.id, alice);
      await expect(reports.create(1, alice, { category: 'parking', message: 'Posting again right after deleting.' })).rejects.toMatchObject({ status: 429 });
    });
    it('hides deleted reports from direct reads and denies direct deletes or edits', async () => {
      const kept = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await trx('community_reports').insert({ beach_id: 1, author_id: bob, category: 'access', message: 'This one will be deleted.' });
      const removed = await trx('community_reports').where({ author_id: bob }).first('id');
      await reports.remove(1, String(removed.id), bob);
      await asUser(alice);
      expect((await trx('community_reports').select('id')).map(row => String(row.id))).toEqual([kept.id]);
      // Savepoints keep the test transaction usable after each expected failure.
      await expect(trx.transaction(sp => sp('community_reports').where({ id: kept.id }).delete())).rejects.toMatchObject({ code: '42501' });
      await expect(trx.transaction(sp => sp('community_reports').where({ id: kept.id }).update({ message: 'Edited through the Data API.' }))).rejects.toMatchObject({ code: '42501' });
    });
    it('rejects deleted rows that still carry text, and live rows without it', async () => {
      await expect(trx.transaction(sp => sp('community_reports').insert({ beach_id: 1, author_id: alice, category: 'parking', message: 'Deleted but still has text.', deleted_at: sp.fn.now() }))).rejects.toMatchObject({ code: '23514' });
      await expect(trx.transaction(sp => sp('community_reports').insert({ beach_id: 1, author_id: alice, category: 'parking', message: null }))).rejects.toMatchObject({ code: '23514' });
    });
    it('posts and deletes reports without privileges on any other table, so official records cannot change', async () => {
      // A role that can only read beaches/profiles and write community_reports. Role changes roll back with the test.
      await trx.raw(`
        create role report_writer_fixture nologin bypassrls;
        grant select on public.beaches, public.user_profiles to report_writer_fixture;
        grant select, insert, update on public.community_reports to report_writer_fixture;
        set local role report_writer_fixture;
      `);
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await reports.remove(1, report.id, alice);
      await expect(trx('beaches').where({ id: 1 }).delete()).rejects.toMatchObject({ code: '42501' });
    });
    it('rolls back to hard deletion without leaving tombstones', async () => {
      const report = await reports.create(1, alice, { category: 'parking', message: 'Parking is nearly full today.' });
      await reports.remove(1, report.id, alice);
      await removeReportDeletion(trx);
      expect(await trx('community_reports').count('* as count').first()).toEqual({ count: '0' });
      expect(await trx.schema.withSchema('public').hasColumn('community_reports', 'deleted_at')).toBe(false);
    });
  });
});
