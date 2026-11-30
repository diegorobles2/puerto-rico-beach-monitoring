import { test, expect } from './fixtures';
import { chooseSelect } from './select';

for (const width of [390, 1280]) {
  test(`${width}px beach picker searches within municipality results and cancels without changing selection`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await chooseSelect(page, page.getByRole('combobox', { name: 'Municipality', exact: true }), 'San Juan');
    const trigger = page.getByRole('combobox', { name: 'Select beach', exact: true });
    await expect(trigger).toHaveAttribute('data-value', '2');
    await trigger.click();
    const search = page.getByRole('combobox', { name: 'Search beaches in list', exact: true });
    await expect(search).toBeFocused();
    await search.fill('Fixture Beach 04');
    await expect(page.getByRole('option')).toHaveCount(1);
    await expect(page.getByRole('option')).toContainText('Fixture Beach 04 (San Juan)');
    await page.keyboard.press('Enter');
    await expect(trigger).toHaveAttribute('data-value', '4');
    await expect(page.getByRole('heading', { name: 'Fixture Beach 04', exact: true })).toBeVisible();
    await trigger.click();
    await search.fill('no such beach');
    await expect(page.getByText('No matching beaches.', { exact: true })).toBeVisible();
    await expect(page.getByRole('option')).toHaveCount(0);
    await page.keyboard.press('Escape');
    await expect(trigger).toBeFocused();
    await expect(trigger).toHaveAttribute('data-value', '4');
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  });
}

test('location action explains itself on keyboard focus', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Sort by nearest to me', exact: true }).focus();
  await expect(page.getByRole('tooltip')).toHaveText('Sort by nearest to me');
  await page.keyboard.press('Escape');
  await expect(page.getByRole('tooltip')).toHaveCount(0);
});

test('loading placeholders remain decorative and preserve spoken status', async ({ page }) => {
  await page.route('**/api/conditions/**', () => {});
  await page.goto('/');
  await expect(page.locator('.condition-loading')).toHaveCount(4);
  await expect(page.getByText('Loading ocean risk...', { exact: true })).toBeVisible();
  for (const skeleton of await page.locator('.condition-loading').all()) await expect(skeleton).toHaveAttribute('aria-hidden', 'true');
});

test('account validation links errors to fields and clears them after correction', async ({ page }) => {
  await page.goto('/#account');
  await page.getByRole('button', { name: 'Create an account', exact: true }).click();
  const email = page.getByLabel('Email', { exact: true });
  const password = page.getByLabel('Password', { exact: true });
  await email.fill('invalid');
  await password.fill('short');
  await page.getByRole('button', { name: 'Register', exact: true }).click();
  await expect(email).toHaveAttribute('aria-invalid', 'true');
  await expect(password).toHaveAttribute('aria-invalid', 'true');
  await expect(page.locator('#account-email-error')).toBeVisible();
  await expect(password).toHaveAttribute('aria-describedby', 'account-password-hint account-password-error');
  await email.fill('fixture@example.test');
  await password.fill('corrected password');
  await expect(email).toHaveAttribute('aria-invalid', 'false');
  await expect(password).toHaveAttribute('aria-invalid', 'false');
  await expect(page.locator('#account-email-error')).toHaveCount(0);
  await expect(page.locator('#account-password-error')).toHaveCount(0);
});
