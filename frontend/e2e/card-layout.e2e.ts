import { test, expect } from './fixtures';

for (const width of [1280, 390]) {
  test(`${width}px condition carousel navigates every card and restores the grid`, async ({ page }, testInfo) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const grid = page.getByRole('region', { name: 'Beach conditions', exact: true });
    await page.getByRole('button', { name: 'Row view', exact: true }).click();
    await expect(grid).toHaveClass(/conditions-carousel/);
    const previous = page.getByRole('button', { name: 'Previous condition card' });
    const next = page.getByRole('button', { name: 'Next condition card' });
    await expect(previous).toBeDisabled();
    const cards = grid.locator(':scope > article');
    await expect(cards).toHaveCount(4);
    for (let index = 0; index < 4; index++) {
      await expect.poll(() => cards.nth(index).evaluate(element => {
        const parent = element.parentElement!.getBoundingClientRect();
        return Math.abs(element.getBoundingClientRect().left - parent.left);
      })).toBeLessThan(2);
      if (index < 3) await next.click();
    }
    await expect(next).toBeDisabled();
    await previous.click();
    await expect(page.getByText('3 / 4', { exact: true })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: testInfo.outputPath(`card-row-${width}.png`), fullPage: true });
    await page.getByRole('button', { name: 'Grid view', exact: true }).click();
    await expect(grid).not.toHaveClass(/conditions-carousel/);
    await expect(next).toHaveCount(0);
    await expect(cards.first()).toBeVisible();
  });
}

test('row navigation respects reduced motion and keeps card details usable', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByRole('button', { name: 'Row view', exact: true }).click();
  const grid = page.getByRole('region', { name: 'Beach conditions', exact: true });
  await grid.locator('article').first().locator('summary').click();
  await expect(grid.locator('article').first().locator('details')).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Next condition card' }).click();
  await expect(page.getByText('2 / 4', { exact: true })).toBeVisible();
});
