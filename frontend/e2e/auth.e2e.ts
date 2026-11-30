import { test, expect, NOW } from './fixtures';
import AxeBuilder from '@axe-core/playwright';
import { waitForOverlayAnimations } from './accessibility';

const user = {
  id: 'e9dbf6b6-b134-40ce-a0c1-f0b10837fcde', email: 'fixture@example.test',
  aud: 'authenticated', role: 'authenticated', email_confirmed_at: NOW.toISOString(),
  app_metadata: { provider: 'email' }, user_metadata: {}, created_at: NOW.toISOString(),
};
const encode = (value: unknown) => Buffer.from(JSON.stringify(value)).toString('base64url');
const accessToken = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp: NOW.getTime() / 1000 + 3600 })}.fixture`;

test('account forms have usable desktop/mobile layouts and accessible login/register controls', async ({ page }) => {
  for (const width of [360, 390, 768, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/#account');
    await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
    await expect(page.getByLabel('Email', { exact: true })).toBeEnabled();
    const size = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth }));
    expect(size.scrollWidth).toBeLessThanOrEqual(size.width);
    await expect(page.getByRole('link', { name: 'Back to beaches', exact: true })).toHaveAttribute('href', '#beaches');
    if (width === 390 || width === 1280) {
      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(scan.violations.map(item => item.id)).toEqual([]);
      await page.screenshot({ path: test.info().outputPath(`account-${width}.png`), fullPage: true });
    }
    await page.getByRole('button', { name: 'Create an account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Create an account', exact: true })).toBeVisible();
    await expect(page.getByLabel('Password', { exact: true })).toHaveAttribute('autocomplete', 'new-password');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    if (width === 390) {
      const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).analyze();
      expect(scan.violations.map(item => item.id)).toEqual([]);
      await page.screenshot({ path: test.info().outputPath('register-390.png'), fullPage: true });
    }
    await page.getByRole('button', { name: 'Use an existing account', exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
  }
});

test('real Auth client logs in, restores after reload, and logs out without blocking public browsing', async ({ page, context }) => {
  await context.route('https://fixture.supabase.co/auth/v1/**', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.endsWith('/token')) {
      const credentials = route.request().postDataJSON();
      expect(credentials.email).toBe(user.email);
      return route.fulfill({ json: { access_token: accessToken, token_type: 'bearer', refresh_token: 'fixture-refresh', expires_in: 3600, user } });
    }
    if (url.pathname.endsWith('/logout')) return route.fulfill({ status: 204 });
    throw new Error(`Unexpected Auth request: ${url.pathname}`);
  });
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Puerto Rico Beach Monitoring' })).toBeVisible();
  await page.getByRole('link', { name: 'Log in / Register' }).click();
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByText(`Signed in as ${user.email}.`)).toBeVisible();
  for (const width of [390, 1280]) {
    await page.setViewportSize({ width, height: 900 });
    await page.getByRole('link', { name: 'Back to beaches', exact: true }).click();
    const profile = page.getByRole('button', { name: 'Open account menu', exact: true });
    await expect(page.getByRole('link', { name: 'Account', exact: true })).toHaveCount(0);
    await profile.focus();
    await page.keyboard.press('Enter');
    const settings = page.getByRole('menuitem', { name: 'Account settings', exact: true });
    await expect(settings).toHaveAttribute('href', '#account');
    await expect(page.getByRole('menu')).toHaveCSS('background-color', 'rgb(255, 255, 255)');
    await waitForOverlayAnimations(page);
    const scan = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa', 'wcag22aa']).disableRules(['target-size']).analyze();
    const targets = await new AxeBuilder({ page }).withRules(['target-size']).exclude('.beach-marker').analyze();
    expect([...scan.violations, ...targets.violations].map(item => item.id)).toEqual([]);
    await page.screenshot({ path: test.info().outputPath(`profile-${width}.png`) });
    await page.keyboard.press('Escape');
    await expect(profile).toBeFocused();
    await profile.click();
    await settings.click();
    await expect(page.getByRole('heading', { name: 'Your account', exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  }
  await page.reload();
  await expect(page.getByText(`Signed in as ${user.email}.`)).toBeVisible();
  await page.getByRole('button', { name: 'Log out' }).click();
  await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
  await page.getByRole('link', { name: 'Back to beaches' }).click();
  await expect(page.getByRole('heading', { name: 'Puerto Rico Beach Monitoring' })).toBeVisible();
});

test('failed login and confirmation-required registration have readable states', async ({ page, context }) => {
  await context.route('https://fixture.supabase.co/auth/v1/**', async route => {
    if (new URL(route.request().url()).pathname.endsWith('/signup')) return route.fulfill({ json: user });
    return route.fulfill({ status: 400, json: { error_code: 'invalid_credentials', msg: 'Invalid login credentials' } });
  });
  await page.goto('/#account');
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('wrong password');
  await page.getByRole('button', { name: 'Log in', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Unable to log in');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Password', { exact: true }).fill('fixture password');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByText(/Check your email to confirm/)).toBeVisible();
  await expect(page.getByRole('heading', { name: 'Create an account' })).toBeVisible();
});

test('an expired session with a rejected refresh token returns to login', async ({ page, context }) => {
  const expired = NOW.getTime() / 1000 - 60;
  const token = `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode({ sub: user.id, exp: expired })}.fixture`;
  await context.addInitScript(({ user, token, expired }) => {
    localStorage.setItem('sb-fixture-auth-token', JSON.stringify({
      access_token: token, refresh_token: 'expired-fixture-refresh', token_type: 'bearer', expires_at: expired, user,
    }));
  }, { user, token, expired });
  await context.route('https://fixture.supabase.co/auth/v1/**', route => route.fulfill({
    status: 400, json: { code: 'refresh_token_not_found', msg: 'Refresh token not found' },
  }));
  await page.goto('/#account');
  await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
  await expect(page.getByLabel('Email', { exact: true })).toBeEnabled();
  await expect(page.getByText(/Signed in as/)).toHaveCount(0);
});

test('registration delivery and rate-limit errors give actionable guidance without leaking provider text', async ({ page, context }) => {
  let limited = false;
  let requests = 0;
  await context.route('https://fixture.supabase.co/auth/v1/**', route => {
    requests++;
    return route.fulfill({ status: limited ? 429 : 400, headers: {
      'x-supabase-api-version': '2024-01-01',
      'access-control-expose-headers': 'x-supabase-api-version',
    }, json: {
      code: limited ? 'over_email_send_rate_limit' : 'email_address_not_authorized',
      msg: 'PRIVATE provider detail',
    } });
  });
  await page.goto('/#account');
  await page.getByRole('button', { name: 'Create an account' }).click();
  await page.getByLabel('Email', { exact: true }).fill(user.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture password');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Confirmation emails cannot currently be sent');
  limited = true;
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('Please wait before trying again');
  await expect(page.getByRole('alert')).not.toContainText('PRIVATE');
  expect(requests).toBe(2); // Only explicit submissions; no automatic signup retries.
});
