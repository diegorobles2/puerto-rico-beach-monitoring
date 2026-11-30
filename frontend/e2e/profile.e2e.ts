import { test, expect, NOW } from './fixtures';
import AxeBuilder from '@axe-core/playwright';

const userId = 'e9dbf6b6-b134-40ce-a0c1-f0b10837fcde';
const user = { id: userId, email: 'fixture@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: NOW.toISOString() };
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: userId, exp: NOW.getTime() / 1000 + 3600 })}.fixture`;
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');

test('unique handle and public author photo persist, reject duplicates, and update the profile menu', async ({ page, context }) => {
  let profile: { user_id: string; username: string; avatar_path: string | null } | null = null;
  const photos = new Set<string>();
  await context.route('https://fixture.supabase.co/**', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.pathname.endsWith('/auth/v1/token')) return route.fulfill({ json: { access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 3600, user } });
    if (url.pathname.endsWith('/auth/v1/logout')) return route.fulfill({ status: 204 });
    if (url.pathname === '/rest/v1/user_profiles') {
      if (request.method() === 'GET') return route.fulfill({ json: profile ? [profile] : [] });
      const input = request.postDataJSON();
      expect(input.user_id).toBe(userId);
      if (input.username === 'taken') return route.fulfill({ status: 409, json: { code: '23505', message: 'Synthetic reserved handle' } });
      profile = input;
      return route.fulfill({ status: 201, json: profile });
    }
    const upload = '/storage/v1/object/profile-photos/';
    const publicPhoto = '/storage/v1/object/public/profile-photos/';
    if (url.pathname.startsWith(upload) && request.method() === 'POST') {
      const path = decodeURIComponent(url.pathname.slice(upload.length));
      expect(path.startsWith(`${userId}/`)).toBe(true);
      photos.add(path);
      return route.fulfill({ json: { Key: `profile-photos/${path}` } });
    }
    if (url.pathname.startsWith(publicPhoto) && request.method() === 'GET') {
      return route.fulfill({ contentType: 'image/png', body: png });
    }
    if (url.pathname === '/storage/v1/object/profile-photos' && request.method() === 'DELETE') {
      for (const path of request.postDataJSON().prefixes) photos.delete(path);
      return route.fulfill({ json: [] });
    }
    throw new Error(`Unexpected synthetic profile request: ${request.method()} ${url.pathname}`);
  });
  await page.goto('/#account');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Profile', exact: true })).toBeVisible();
  await page.getByLabel('Username', { exact: true }).fill('@DiEgO');
  await page.getByLabel('Profile photo', { exact: true }).setInputFiles({ name: 'photo.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
  await expect(page.getByLabel('Username', { exact: true })).toHaveValue('diego');
  await expect(page.locator('nav img')).toBeVisible();
  expect(photos.size).toBe(1);
  const previous = [...photos][0];
  await context.setGeolocation({ latitude: 18.2, longitude: -66.5 });
  await context.grantPermissions(['geolocation']);
  await page.getByRole('link', { name: 'Back to beaches', exact: true }).click();
  await page.getByRole('button', { name: 'Sort by nearest to me', exact: true }).click();
  for (const width of [1280, 390]) {
    await page.setViewportSize({ width, height: 900 });
    if (width === 390) await page.getByRole('button', { name: 'Show map', exact: true }).click();
    const locationPhoto = page.locator('.user-location-photo img');
    const locationDot = page.locator('path[stroke="#7c3aed"]');
    await expect(locationPhoto).toBeVisible();
    await expect(locationPhoto).toHaveAttribute('src', (await page.locator('nav img').getAttribute('src'))!);
    const avatarBox = (await page.locator('.user-location-photo').boundingBox())!;
    const dotBox = (await locationDot.boundingBox())!;
    expect(avatarBox.y + avatarBox.height).toBeLessThan(dotBox.y);
    expect(Math.abs(avatarBox.x + avatarBox.width / 2 - dotBox.x - dotBox.width / 2)).toBeLessThan(2);
    await page.screenshot({ path: test.info().outputPath(`location-avatar-${width}.png`) });
  }
  await page.getByRole('button', { name: 'Stop using my location', exact: true }).click();
  await expect(page.locator('.user-location-photo')).toHaveCount(0);
  await expect(page.locator('path[stroke="#7c3aed"]')).toHaveCount(0);
  await page.getByRole('button', { name: 'Open account menu', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Account settings', exact: true }).click();
  await page.reload();
  await expect(page.getByLabel('Username', { exact: true })).toHaveValue('diego');
  await expect(page.locator('nav img')).toBeVisible();
  await page.getByLabel('Username', { exact: true }).fill('taken');
  await page.getByLabel('Profile photo', { exact: true }).setInputFiles({ name: 'replacement.png', mimeType: 'image/png', buffer: png });
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('That username is already taken');
  expect([...photos]).toEqual([previous]);
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
    expect(scan.violations.map(item => item.id)).toEqual([]);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.getByLabel('Username', { exact: true }).fill('new_handle');
  await page.getByRole('button', { name: 'Remove photo', exact: true }).click();
  await page.getByRole('button', { name: 'Save profile', exact: true }).click();
  await expect(page.getByText('Profile saved.', { exact: true })).toBeVisible();
  await expect(page.locator('nav img')).toHaveCount(0);
  expect(photos.size).toBe(0);
  await page.getByRole('button', { name: 'Open account menu', exact: true }).click();
  await expect(page.getByRole('menu')).toContainText('@new_handle');
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Log out', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Open account menu', exact: true })).toHaveCount(0);
});
