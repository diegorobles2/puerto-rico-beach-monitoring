import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const token = vi.hoisted(() => vi.fn());
vi.mock('./authApi', () => ({ getAccessToken: token }));
import { getReports, postReport } from './reportsApi';
const report = { id: '1', beachId: '2', category: 'parking', message: 'The parking area is full.', createdAt: '2026-11-29T20:00:00Z', author: { userId: 'fixture-user', username: 'diego', avatarUrl: null } };
const request = vi.fn();
beforeEach(() => { vi.clearAllMocks(); vi.stubGlobal('fetch', request); token.mockResolvedValue('fixture-token'); });
afterEach(() => vi.unstubAllGlobals());
it('loads only structurally valid reports for the requested beach', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ items: [report], nextCursor: null })));
  expect((await getReports('2')).items).toEqual([report]);
  request.mockResolvedValue(new Response(JSON.stringify({ items: [report], nextCursor: null })));
  await expect(getReports('1')).rejects.toThrow('could not be loaded');
  request.mockResolvedValue(new Response(JSON.stringify({ items: null, nextCursor: null })));
  await expect(getReports('2')).rejects.toThrow('could not be loaded');
});
it('uses the current access token and sends no client author identity', async () => {
  request.mockResolvedValue(new Response(JSON.stringify(report), { status: 201 }));
  await postReport('2', { category: 'parking', message: report.message });
  const options = request.mock.calls[0][1];
  expect(options.headers.Authorization).toBe('Bearer fixture-token');
  expect(JSON.parse(options.body)).toEqual({ category: 'parking', message: report.message });
});
it('does not submit a report without a valid session', async () => {
  token.mockRejectedValue(new Error('Please log in again before posting.'));
  await expect(postReport('2', { category: 'parking', message: report.message })).rejects.toThrow('log in again');
  expect(request).not.toHaveBeenCalled();
});
it('reports cooldowns without exposing arbitrary backend error details', async () => {
  request.mockResolvedValue(new Response(JSON.stringify({ message: 'private internal detail' }), { status: 429 }));
  await expect(postReport('2', { category: 'parking', message: report.message })).rejects.toThrow('wait one minute');
});
