import type { CommunityReport, CommunityReportPage } from '../types';
import { getAccessToken } from './authApi';

const apiUrl = (import.meta.env.VITE_API_URL || 'http://localhost:3000').replace(/\/+$/, '');
function isReport(value: unknown, beachId: string): value is CommunityReport {
  if (!value || typeof value !== 'object') return false;
  const report = value as Partial<CommunityReport>;
  return typeof report.id === 'string' && report.beachId === beachId && typeof report.message === 'string'
    && typeof report.createdAt === 'string' && Number.isFinite(Date.parse(report.createdAt))
    && ['conditions', 'crowds', 'cleanliness', 'parking', 'access'].includes(report.category ?? '')
    && !!report.author && typeof report.author.userId === 'string' && typeof report.author.username === 'string'
    && (report.author.avatarUrl === null || typeof report.author.avatarUrl === 'string');
}
export async function getReports(beachId: string, before?: string | null, signal?: AbortSignal): Promise<CommunityReportPage> {
  const response = await fetch(`${apiUrl}/reports/${encodeURIComponent(beachId)}${before ? `?before=${encodeURIComponent(before)}` : ''}`, { signal });
  if (!response.ok) throw new Error('Community reports could not be loaded. Please try again.');
  const page = await response.json() as Partial<CommunityReportPage> | null;
  if (!page || !Array.isArray(page.items) || !page.items.every(item => isReport(item, beachId))
    || (page.nextCursor !== null && typeof page.nextCursor !== 'string')) throw new Error('Community reports could not be loaded. Please try again.');
  return page as CommunityReportPage;
}
export async function postReport(beachId: string, input: { category: CommunityReport['category']; message: string }): Promise<CommunityReport> {
  const token = await getAccessToken();
  const response = await fetch(`${apiUrl}/reports/${encodeURIComponent(beachId)}`, {
    method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(input),
  });
  if (!response.ok) {
    if (response.status === 401) throw new Error('Please log in again before posting.');
    if (response.status === 403) throw new Error('Create a username in Account settings before posting.');
    if (response.status === 429) throw new Error('Please wait one minute before posting another report.');
    if (response.status === 400) throw new Error('Choose a category and use 10–1000 characters.');
    throw new Error('Your report could not be posted. Please try again.');
  }
  const report: unknown = await response.json();
  if (!isReport(report, beachId)) throw new Error('Your report could not be confirmed. Reload the reports before trying again.');
  return report;
}
// The server identifies the author from the access token. A 404 means the report is
// already gone, which is the outcome the user asked for.
export async function deleteReport(beachId: string, reportId: string): Promise<void> {
  const token = await getAccessToken();
  const response = await fetch(`${apiUrl}/reports/${encodeURIComponent(beachId)}/${encodeURIComponent(reportId)}`, {
    method: 'DELETE', headers: { Authorization: `Bearer ${token}` },
  });
  if (response.ok || response.status === 404) return;
  if (response.status === 401) throw new Error('Please log in again before deleting.');
  if (response.status === 403) throw new Error('You can only delete your own reports.');
  throw new Error('Your report could not be deleted. Please try again.');
}
export async function flagReport(beachId: string, reportId: string, reason: string): Promise<void> {
  const token = await getAccessToken();
  const response = await fetch(`${apiUrl}/reports/${encodeURIComponent(beachId)}/${encodeURIComponent(reportId)}/flags`, {
    method: 'POST', headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }, body: JSON.stringify({ reason }),
  });
  if (response.ok) return;
  if (response.status === 401) throw new Error('Please log in again before reporting.');
  if (response.status === 403) throw new Error('You can delete your own report instead.');
  if (response.status === 404) throw new Error('This post is no longer available.');
  if (response.status === 400) throw new Error('Choose a reporting reason.');
  if (response.status === 429) throw new Error('Please wait one minute before reporting another post.');
  throw new Error('Your complaint could not be sent. Please try again.');
}
