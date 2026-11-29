import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request = require('supertest');
import { AuthModule } from './auth.module';
import { BeachesController } from '../beaches/beaches.controller';
import { BeachesService } from '../beaches/beaches.service';

describe('Supabase authentication boundary', () => {
  let app: INestApplication;
  let provider: jest.SpyInstance;
  const user = { id: 'e9dbf6b6-b134-40ce-a0c1-f0b10837fcde', email: 'fixture@example.test', role: 'authenticated', is_anonymous: false };
  const originalUrl = process.env.SUPABASE_URL;
  const originalKey = process.env.SUPABASE_PUBLISHABLE_KEY;
  const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });

  beforeEach(async () => {
    process.env.SUPABASE_URL = 'https://fixture.supabase.co';
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_publishable_fixture';
    provider = jest.spyOn(global, 'fetch').mockResolvedValue(respond(user));
    const module = await Test.createTestingModule({
      imports: [AuthModule], controllers: [BeachesController],
      providers: [{ provide: BeachesService, useValue: { findAll: async () => [{ id: 1, name: 'Public fixture' }] } }],
    }).compile();
    app = module.createNestApplication();
    await app.init();
  });
  afterEach(async () => {
    await app.close();
    provider.mockRestore();
    if (originalUrl === undefined) delete process.env.SUPABASE_URL; else process.env.SUPABASE_URL = originalUrl;
    if (originalKey === undefined) delete process.env.SUPABASE_PUBLISHABLE_KEY; else process.env.SUPABASE_PUBLISHABLE_KEY = originalKey;
  });

  it('returns only the provider-verified identity, ignoring client-supplied IDs', async () => {
    const response = await request(app.getHttpServer()).get('/auth/me?userId=attacker').set('x-user-id', 'attacker').set('Authorization', 'Bearer fixture-token').expect(200);
    expect(response.body).toEqual({ id: user.id, email: user.email });
    expect(provider).toHaveBeenCalledWith('https://fixture.supabase.co/auth/v1/user', expect.objectContaining({
      headers: expect.objectContaining({ Authorization: 'Bearer fixture-token', apikey: 'sb_publishable_fixture' }),
    }));
  });

  it.each([undefined, 'Basic abc', 'Bearer ', 'Bearer one two'])('rejects missing/malformed credentials: %s', async authorization => {
    const call = request(app.getHttpServer()).get('/auth/me');
    if (authorization) call.set('Authorization', authorization);
    await call.expect(401);
    expect(provider).not.toHaveBeenCalled();
  });

  it.each(['invalid', 'expired', 'wrong-project'])('rejects %s tokens rejected by the issuing server', async reason => {
    provider.mockResolvedValue(respond({ message: `${reason} token`, code: 'bad_jwt' }, 401));
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', `Bearer ${reason}`).expect(401);
  });

  it('rejects anonymous Supabase users', async () => {
    provider.mockResolvedValue(respond({ ...user, is_anonymous: true }));
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer anonymous').expect(401);
  });

  it('fails closed when provider verification cannot complete', async () => {
    provider.mockResolvedValue(respond({ message: 'unavailable' }, 503));
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer fixture-token').expect(503);
  });

  it('keeps beach reads public even without auth configuration', async () => {
    delete process.env.SUPABASE_URL;
    await request(app.getHttpServer()).get('/beaches').expect(200, [{ id: 1, name: 'Public fixture' }]);
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer fixture-token').expect(503);
    expect(provider).not.toHaveBeenCalled();
  });

  it('does not accept privileged service keys as publishable configuration', async () => {
    process.env.SUPABASE_PUBLISHABLE_KEY = 'sb_secret_fixture';
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer fixture-token').expect(503);
    expect(provider).not.toHaveBeenCalled();
  });

  it('fails closed for malformed provider configuration without attempting verification', async () => {
    process.env.SUPABASE_URL = 'not-a-url';
    await request(app.getHttpServer()).get('/auth/me').set('Authorization', 'Bearer fixture-token').expect(503);
    expect(provider).not.toHaveBeenCalled();
  });
});
