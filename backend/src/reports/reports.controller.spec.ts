import { type INestApplication, UnauthorizedException } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { AuthService } from '../auth/auth.service';
import { AuthGuard } from '../auth/auth.guard';
import { ReportsController } from './reports.controller';
import { ReportsService, validateReport } from './reports.service';

describe('Reports HTTP boundary', () => {
  let app: INestApplication;
  let url: string;
  const author = '11111111-1111-4111-8111-111111111111';
  const verify = jest.fn();
  const list = jest.fn();
  const create = jest.fn();
  beforeAll(async () => {
    const module = await Test.createTestingModule({ controllers: [ReportsController], providers: [AuthGuard,
      { provide: AuthService, useValue: { verifyToken: verify } },
      { provide: ReportsService, useValue: { findAll: list, create } },
    ] }).compile();
    app = module.createNestApplication();
    await app.listen(0, '127.0.0.1'); url = await app.getUrl();
  });
  afterAll(async () => { await app?.close(); });
  beforeEach(() => {
    jest.clearAllMocks();
    verify.mockImplementation((token: string) => token === 'valid-fixture' ? Promise.resolve({ id: author }) : Promise.reject(new UnauthorizedException()));
    list.mockResolvedValue({ items: [], nextCursor: null });
    create.mockImplementation((beachId: number, authorId: string, body: unknown) => ({ beachId, authorId, ...validateReport(body) }));
  });
  it('allows public reads scoped to a validated beach', async () => {
    const response = await fetch(`${url}/reports/1`);
    expect(response.status).toBe(200);
    expect(list).toHaveBeenCalledWith(1, undefined);
    expect(verify).not.toHaveBeenCalled();
  });
  it('rejects invalid beach identifiers', async () => {
    expect((await fetch(`${url}/reports/0`)).status).toBe(400);
    expect(list).not.toHaveBeenCalled();
  });
  it.each([undefined, 'Bearer expired'])('rejects unauthenticated/expired report writes: %s', async authorization => {
    const response = await fetch(`${url}/reports/1`, { method: 'POST', headers: { 'Content-Type': 'application/json', ...(authorization ? { Authorization: authorization } : {}) }, body: JSON.stringify({ category: 'parking', message: 'Parking was busy today.' }) });
    expect(response.status).toBe(401);
    expect(create).not.toHaveBeenCalled();
  });
  it('takes the author from the verified token', async () => {
    const response = await fetch(`${url}/reports/2`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-fixture' }, body: JSON.stringify({ category: 'parking', message: 'Parking was busy today.' }) });
    expect(response.status).toBe(201);
    expect(create).toHaveBeenCalledWith(2, author, { category: 'parking', message: 'Parking was busy today.' });
  });
  it('rejects author impersonation fields', async () => {
    const response = await fetch(`${url}/reports/2`, { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer valid-fixture' }, body: JSON.stringify({ category: 'parking', message: 'Parking was busy today.', authorId: 'someone-else' }) });
    expect(response.status).toBe(400);
  });
});

describe('report validation', () => {
  it.each([null, [], {}, { category: 'official', message: 'A valid-length message.' }, { category: 'access', message: 'short' }, { category: 'access', message: 'x'.repeat(1001) }, { category: 'access', message: 'Bad\u0000control character' }])('rejects malformed report %j', body => {
    expect(() => validateReport(body)).toThrow();
  });
  it('trims a plain-text observation', () => {
    expect(validateReport({ category: 'cleanliness', message: '  Some litter near the parking area.  ' })).toEqual({ category: 'cleanliness', message: 'Some litter near the parking area.' });
  });
});
