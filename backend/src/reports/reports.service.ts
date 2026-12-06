import { BadRequestException, ForbiddenException, HttpException, HttpStatus, Inject, Injectable, NotFoundException } from '@nestjs/common';
import type { Knex } from 'knex';
import { DATABASE } from '../database/database.module';
import type { CommunityReport } from '../types/domain';
export const REPORT_CATEGORIES = ['conditions', 'crowds', 'cleanliness', 'parking', 'access'] as const;
export type ReportCategory = typeof REPORT_CATEGORIES[number];
export const REPORT_FLAG_REASONS = ['harassment', 'spam', 'personal-information', 'misleading-safety', 'other'] as const;
export function validateFlag(input: unknown): typeof REPORT_FLAG_REASONS[number] {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BadRequestException('Choose a reporting reason.');
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(key => key !== 'reason') || !REPORT_FLAG_REASONS.includes(body.reason as typeof REPORT_FLAG_REASONS[number])) {
    throw new BadRequestException('Choose a reporting reason.');
  }
  return body.reason as typeof REPORT_FLAG_REASONS[number];
}
export function validateReport(input: unknown): { category: ReportCategory; message: string } {
  if (!input || typeof input !== 'object' || Array.isArray(input)) throw new BadRequestException('A report is required.');
  const body = input as Record<string, unknown>;
  if (Object.keys(body).some(key => !['category', 'message'].includes(key))
    || !REPORT_CATEGORIES.includes(body.category as ReportCategory) || typeof body.message !== 'string') throw new BadRequestException('Choose a report category and enter a message.');
  const message = body.message.trim();
  const hasControlCharacter = [...message].some(character => {
    const code = character.charCodeAt(0);
    return (code < 32 && ![9, 10, 13].includes(code)) || code === 127;
  });
  if (message.length < 10 || message.length > 1000 || hasControlCharacter) throw new BadRequestException('Use 10–1000 characters without control characters.');
  return { category: body.category as ReportCategory, message };
}
// Report ids and pagination cursors are positive PostgreSQL bigint values.
export function isReportId(value: unknown): value is string {
  return typeof value === 'string' && /^[1-9]\d{0,18}$/.test(value) && BigInt(value) <= 9223372036854775807n;
}
@Injectable()
export class ReportsService {
  constructor(@Inject(DATABASE) private readonly db: Knex) {}
  private async requireBeach(beachId: number, db: Knex = this.db) {
    if (!await db('beaches').where({ id: beachId }).first('id')) throw new NotFoundException('Beach not found.');
  }
  private query(db: Knex = this.db) {
    return db('community_reports as r').join('user_profiles as p', 'p.user_id', 'r.author_id')
      .whereNull('r.deleted_at')
      .select('r.id', 'r.beach_id', 'r.author_id', 'r.category', 'r.message', 'r.created_at', 'p.username', 'p.avatar_path');
  }
  private map(row: Record<string, unknown>): CommunityReport {
    let avatarUrl: string | null = null;
    if (typeof row.avatar_path === 'string' && process.env.SUPABASE_URL) {
      try {
        const base = new URL(process.env.SUPABASE_URL);
        if (base.protocol === 'https:' || (base.protocol === 'http:' && ['localhost', '127.0.0.1'].includes(base.hostname))) {
          avatarUrl = `${base.origin}/storage/v1/object/public/profile-photos/${row.avatar_path.split('/').map(encodeURIComponent).join('/')}`;
        }
      } catch { avatarUrl = null; }
    }
    return { id: String(row.id), beachId: String(row.beach_id), category: row.category as ReportCategory,
      message: String(row.message), createdAt: new Date(row.created_at as string | Date).toISOString(),
      author: { userId: String(row.author_id), username: String(row.username), avatarUrl } };
  }
  async findAll(beachId: number, before?: string): Promise<{ items: CommunityReport[]; nextCursor: string | null }> {
    if (before !== undefined && !isReportId(before)) throw new BadRequestException('Invalid report cursor.');
    await this.requireBeach(beachId);
    const query = this.query().where('r.beach_id', beachId).orderBy('r.id', 'desc').limit(21);
    if (before) query.where('r.id', '<', before);
    const rows = await query;
    return { items: rows.slice(0, 20).map(row => this.map(row)), nextCursor: rows.length > 20 ? String(rows[19].id) : null };
  }
  async create(beachId: number, authorId: string, input: unknown): Promise<CommunityReport> {
    const report = validateReport(input);
    return this.db.transaction(async trx => {
      await this.requireBeach(beachId, trx);
      if (!await trx('user_profiles').where({ user_id: authorId }).first('user_id')) throw new ForbiddenException('Create a username in Account settings before posting.');
      // Serialize submissions per verified author so concurrent requests cannot bypass the cooldown.
      await trx.raw('select pg_advisory_xact_lock(hashtextextended(?, 0))', [authorId]);
      const recent = await trx('community_reports').where({ author_id: authorId }).where('created_at', '>', trx.raw("now() - interval '1 minute'")).first('id');
      if (recent) throw new HttpException('Please wait one minute before posting another report.', HttpStatus.TOO_MANY_REQUESTS);
      const [created] = await trx('community_reports').insert({ beach_id: beachId, author_id: authorId, ...report }).returning('id');
      const row = await this.query(trx).where('r.id', created.id).first();
      return this.map(row);
    });
  }
  // Only the verified author may delete. The text is removed immediately; the content-free
  // row keeps counting toward the cooldown so delete-and-repost cannot bypass it.
  async remove(beachId: number, reportId: string, authorId: string): Promise<void> {
    if (!isReportId(reportId)) throw new BadRequestException('Invalid report identifier.');
    const live = () => this.db('community_reports').where({ id: reportId, beach_id: beachId }).whereNull('deleted_at');
    const deleted = await live().where({ author_id: authorId }).update({ deleted_at: this.db.fn.now(), message: null });
    if (deleted) return;
    if (!await live().first('id')) throw new NotFoundException('Report not found.');
    throw new ForbiddenException('You can only delete your own reports.');
  }
  async flag(beachId: number, reportId: string, reporterId: string, input: unknown): Promise<void> {
    if (!isReportId(reportId)) throw new BadRequestException('Invalid report identifier.');
    const reason = validateFlag(input);
    await this.db.transaction(async trx => {
      await trx.raw('select pg_advisory_xact_lock(hashtextextended(?, 0))', [reporterId]);
      const report = await trx('community_reports').where({ id: reportId, beach_id: beachId }).whereNull('deleted_at').forShare().first('author_id');
      if (!report) throw new NotFoundException('Report not found.');
      if (report.author_id === reporterId) throw new ForbiddenException('You can delete your own report instead.');
      // Retrying a submitted complaint must not create another queue entry.
      if (await trx('community_report_flags').where({ report_id: reportId, reporter_id: reporterId }).first('id')) return;
      if (await trx('community_report_flags').where({ reporter_id: reporterId }).where('created_at', '>', trx.raw("now() - interval '1 minute'")).first('id')) {
        throw new HttpException('Please wait one minute before reporting another post.', HttpStatus.TOO_MANY_REQUESTS);
      }
      await trx('community_report_flags').insert({ report_id: reportId, reporter_id: reporterId, reason });
    });
  }
}
