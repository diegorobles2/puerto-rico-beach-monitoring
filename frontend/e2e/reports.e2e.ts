import { test, expect, NOW } from './fixtures';
import { chooseSelect } from './select';
import AxeBuilder from '@axe-core/playwright';

const userId = 'e9dbf6b6-b134-40ce-a0c1-f0b10837fcde';
const user = { id: userId, email: 'fixture@example.test', aud: 'authenticated', role: 'authenticated', app_metadata: { provider: 'email' }, user_metadata: {}, created_at: NOW.toISOString() };
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: userId, exp: NOW.getTime() / 1000 + 3600 })}.fixture`;
const photo = 'https://fixture.supabase.co/storage/v1/object/public/profile-photos/author/avatar.png';
const observation = { id: '101', beachId: '1', category: 'crowds', message: 'A few visitors this morning near the main entrance.', createdAt: NOW.toISOString(), author: { userId: 'other-user', username: 'beachfriend', avatarUrl: photo } };
const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=', 'base64');
test.beforeEach(async ({ page }) => { await page.route(photo, route => route.fulfill({ contentType: 'image/png', body: png })); });

test('public reports show author photos and change with the selected beach', async ({ page, context }) => {
  await page.route('**/api/reports/**', route => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({ json: { items: id === '1' ? [observation] : [], nextCursor: null } });
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await expect(page.getByText(/unverified community posts/)).toBeVisible();
  await expect(page.getByRole('link', { name: 'Log in to post a report' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Write a report', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Log in to post a report' })).toBeVisible();
  await page.getByRole('button', { name: 'Close report composer', exact: true }).click();
  const report = page.getByRole('article', { name: 'Report by beachfriend' });
  await expect(report).toContainText(observation.message);
  await expect(report.getByRole('img', { name: "beachfriend's profile photo" })).toBeVisible();
  await expect(report.locator('time')).toHaveAttribute('datetime', observation.createdAt);
  await expect(page.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);
  await page.screenshot({ path: test.info().outputPath('reports-desktop-fixtures.png'), fullPage: true });
  await page.setViewportSize({ width: 390, height: 900 });
  const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(['target-size']).analyze();
  expect(scan.violations.map(item => item.id)).toEqual([]);
  await page.screenshot({ path: test.info().outputPath('reports-mobile-fixtures.png'), fullPage: true });
  await chooseSelect(page, page.getByRole('combobox', { name: 'Select beach', exact: true }), '2');
  await expect(page.getByText(/No reports for this beach yet/)).toBeVisible();
  await expect(report).toHaveCount(0);
  await page.getByRole('link', { name: 'Skip map to beach conditions' }).focus();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('region', { name: 'Beach conditions', exact: true })).toBeFocused();
  await expect(page.getByRole('article', { name: 'Ocean risk', exact: true })).toContainText('Current rip-current risk: high');
  await context.route('https://fixture.supabase.co/auth/v1/token*', route => route.fulfill({ json: { access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_in: 3600, user } }));
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await page.getByRole('button', { name: 'Write a report', exact: true }).click();
  await page.getByRole('link', { name: 'Log in to post a report' }).click();
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByText(`Signed in as ${user.email}.`)).toBeVisible();
  await page.getByRole('link', { name: 'Back to beaches' }).click();
  await expect(page.getByRole('combobox', { name: 'Select beach', exact: true })).toHaveAttribute('data-value', '2');
});

test('signed-in users post with verified credentials, retain drafts across tabs, and recover from a failed submission', async ({ page, context }) => {
  await context.addInitScript(({ user, token, expires }) => localStorage.setItem('sb-fixture-auth-token', JSON.stringify({ access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_at: expires, user })), { user, token, expires: NOW.getTime() / 1000 + 3600 });
  await page.route('https://fixture.supabase.co/rest/v1/user_profiles*', route => route.fulfill({ json: [{ user_id: userId, username: 'diego', avatar_path: null }] }));
  let posted = false;
  let reject = true;
  await page.route('**/api/reports/**', async route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { items: posted ? [{ ...observation, id: '102', author: { userId, username: 'diego', avatarUrl: null } }] : [], nextCursor: null } });
    expect(route.request().headers().authorization).toBe(`Bearer ${token}`);
    expect(route.request().postDataJSON()).toEqual({ category: 'cleanliness', message: 'Some litter around the entrance this afternoon.' });
    if (reject) return route.fulfill({ status: 429, json: { message: 'cooldown' } });
    posted = true;
    return route.fulfill({ status: 201, json: { ...observation, id: '102', category: 'cleanliness', message: 'Some litter around the entrance this afternoon.', author: { userId, username: 'diego', avatarUrl: null } } });
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await expect(page.getByRole('form', { name: 'Post a beach report' })).toHaveCount(0);
  await page.getByRole('button', { name: 'Write a report', exact: true }).click();
  await chooseSelect(page, page.getByRole('combobox', { name: 'Category', exact: true }), 'cleanliness');
  const message = page.getByRole('textbox', { name: 'Your observation', exact: true });
  await message.fill('Some litter around the entrance this afternoon.');
  await page.getByRole('button', { name: 'Close report composer', exact: true }).click();
  await expect(message).toHaveCount(0);
  await page.getByRole('button', { name: 'Write a report', exact: true }).click();
  await expect(message).toHaveValue('Some litter around the entrance this afternoon.');
  await page.getByRole('tab', { name: 'Conditions', exact: true }).click();
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await expect(message).toHaveValue('Some litter around the entrance this afternoon.');
  await page.getByRole('button', { name: 'Post report', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('wait one minute');
  await expect(message).not.toHaveValue('');
  reject = false;
  await page.getByRole('button', { name: 'Post report', exact: true }).click();
  await expect(page.getByText('Your report was posted.', { exact: true })).toBeVisible();
  await expect(message).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Write a report', exact: true })).toBeFocused();
  await expect(page.getByRole('article', { name: 'Report by diego' })).toContainText('Some litter around the entrance');
  await page.reload();
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await expect(page.getByRole('article', { name: 'Report by diego' })).toBeVisible();
});

test('authors delete only their own reports after confirming, and failures keep the report', async ({ page, context }) => {
  await context.addInitScript(({ user, token, expires }) => localStorage.setItem('sb-fixture-auth-token', JSON.stringify({ access_token: token, refresh_token: 'fixture-refresh', token_type: 'bearer', expires_at: expires, user })), { user, token, expires: NOW.getTime() / 1000 + 3600 });
  await page.route('https://fixture.supabase.co/rest/v1/user_profiles*', route => route.fulfill({ json: [{ user_id: userId, username: 'diego', avatar_path: null }] }));
  const own = { ...observation, id: '102', message: 'Lifeguard stand is open near the north end.', author: { userId, username: 'diego', avatarUrl: null } };
  let deleted = false;
  let fail = true;
  const deletes: { url: string; authorization?: string }[] = [];
  await page.route('**/api/reports/**', route => {
    if (route.request().method() === 'GET') return route.fulfill({ json: { items: deleted ? [observation] : [own, observation], nextCursor: null } });
    expect(route.request().method()).toBe('DELETE');
    deletes.push({ url: new URL(route.request().url()).pathname, authorization: route.request().headers().authorization });
    if (fail) return route.fulfill({ status: 503, json: { message: 'private internal detail' } });
    deleted = true;
    return route.fulfill({ status: 204, body: '' });
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  const mine = page.getByRole('article', { name: 'Report by diego' });
  const theirs = page.getByRole('article', { name: 'Report by beachfriend' });
  await expect(mine).toContainText(own.message);
  await expect(theirs.getByRole('button', { name: 'Delete', exact: true })).toHaveCount(0);

  const remove = mine.getByRole('button', { name: 'Delete', exact: true });
  await remove.click();
  const confirm = mine.getByRole('group', { name: 'Confirm report deletion' });
  await expect(confirm).toContainText('cannot be undone');
  await expect(confirm.getByRole('button', { name: 'Cancel' })).toBeFocused();
  const scan = await new AxeBuilder({ page }).include('.community-reports').withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(['target-size']).analyze();
  expect(scan.violations.map(item => item.id)).toEqual([]);
  await page.keyboard.press('Enter');
  await expect(confirm).toHaveCount(0);
  await expect(remove).toBeFocused();
  expect(deletes).toEqual([]);

  await remove.click();
  await confirm.getByRole('button', { name: 'Delete report' }).click();
  await expect(mine.getByRole('alert')).toContainText('could not be deleted');
  await expect(mine.getByRole('alert')).not.toContainText('private internal detail');
  await expect(mine).toContainText(own.message);
  expect(deletes).toEqual([{ url: '/api/reports/1/102', authorization: `Bearer ${token}` }]);

  fail = false;
  await confirm.getByRole('button', { name: 'Delete report' }).click();
  await expect(mine).toHaveCount(0);
  await expect(page.getByText('Your report was deleted.', { exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Write a report', exact: true })).toBeFocused();
  await expect(theirs).toBeVisible();
  await page.reload();
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await expect(theirs).toBeVisible();
  await expect(mine).toHaveCount(0);
});

test('pagination retries preserve existing reports and deduplicate overlapping pages', async ({ page }) => {
  let failure = true;
  await page.route('**/api/reports/**', route => {
    const before = new URL(route.request().url()).searchParams.get('before');
    if (!before) return route.fulfill({ json: { items: [observation], nextCursor: '101' } });
    if (failure) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { items: [observation, { ...observation, id: '100', message: 'An earlier observation from this beach.' }], nextCursor: null } });
  });
  await page.goto('/');
  await page.getByRole('tab', { name: 'Community reports', exact: true }).click();
  await page.getByRole('button', { name: 'Load more reports' }).click();
  await expect(page.getByRole('alert')).toContainText('More reports could not be loaded');
  await expect(page.getByRole('article', { name: 'Report by beachfriend' })).toHaveCount(1);
  failure = false;
  await page.getByRole('button', { name: 'Load more reports' }).click();
  await expect(page.getByRole('article', { name: 'Report by beachfriend' })).toHaveCount(2);
  await expect(page.getByRole('button', { name: 'Load more reports' })).toHaveCount(0);
});
