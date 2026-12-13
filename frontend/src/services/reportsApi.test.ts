import { afterEach, beforeEach, expect, it, vi } from 'vitest';
const token = vi.hoisted(() => vi.fn());
vi.mock('./authApi', () => ({ getAccessToken: token }));
import { deleteReport, flagReport, getReports, postReport } from './reportsApi';
const report = { id: '1', beachId: '2', category: 'parking', message: 'The parking area is full.', createdAt: '2026-11-29T20:00:00Z', author: { userId: 'fixture-user', username: 'diego', avatarUrl: null } };
const request = vi.fn();
it('submits a complaint with a verified token and no client identity', async () => {
  request.mockResolvedValue(new Response(null, { status: 204 }));
  await flagReport('2', '101', 'spam');
  expect(request.mock.calls[0][0]).toMatch(/\/reports\/2\/101\/flags$/);
  expect(request.mock.calls[0][1]).toEqual({ method: 'POST', headers: { Authorization: 'Bearer fixture-token', 'Content-Type': 'application/json' }, body: JSON.stringify({ reason: 'spam' }) });
});
it.each([[400, 'Choose a reporting reason'], [401, 'log in again'], [403, 'delete your own'], [404, 'no longer available'], [429, 'wait one minute'], [500, 'could not be sent']])('handles complaint failure %s without exposing internal details', async (status, message) => {
  request.mockResolvedValue(new Response(JSON.stringify({ message: 'private internal detail' }), { status }));
  await expect(flagReport('2', '101', 'spam')).rejects.toThrow(message);
});
it('does not send a complaint without a session', async () => {
  token.mockRejectedValue(new Error('Please log in again.'));
  await expect(flagReport('2', '101', 'spam')).rejects.toThrow('log in again');
  expect(request).not.toHaveBeenCalled();
});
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
it('deletes with the current access token and no client author identity', async () => {
  request.mockResolvedValue(new Response(null, { status: 204 }));
  await deleteReport('2', '101');
  const [url, options] = request.mock.calls[0];
  expect(url).toMatch(/\/reports\/2\/101$/);
  expect(options).toEqual({ method: 'DELETE', headers: { Authorization: 'Bearer fixture-token' } });
});
it('treats an already deleted report as deleted', async () => {
  request.mockResolvedValue(new Response(null, { status: 404 }));
  await expect(deleteReport('2', '101')).resolves.toBeUndefined();
});
it.each([[401, 'log in again'], [403, 'only delete your own'], [503, 'could not be deleted']])('explains a %s delete failure without backend details', async (status, message) => {
  request.mockResolvedValue(new Response(JSON.stringify({ message: 'private internal detail' }), { status }));
  await expect(deleteReport('2', '101')).rejects.toThrow(message);
});
it('does not delete without a valid session', async () => {
  token.mockRejectedValue(new Error('Please log in again before posting.'));
  await expect(deleteReport('2', '101')).rejects.toThrow('log in again');
  expect(request).not.toHaveBeenCalled();
});
