import { test, expect, staleWaterQuality } from './fixtures';

test.use({ conditionOverrides: { 1: { 'water-quality': staleWaterQuality } } });

for (const width of [390, 1280]) {
  test(`${width}px condition cards start equal-sized and expand independently`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    const cards = page.locator('.condition-card');
    await expect(page.locator('.condition-disclosure')).toHaveCount(4);
    await expect(page.locator('.condition-disclosure[open]')).toHaveCount(0);
    await expect(cards.first()).toContainText('Current water quality is unknown');
    await expect(cards.first().getByText(/Stale data:/)).toBeVisible();
    await expect(cards.first().getByText('Sample type', { exact: true })).not.toBeVisible();
    const sizes = await cards.evaluateAll(items => items.map(item => {
      const { width, height } = item.getBoundingClientRect();
      return { width, height };
    }));
    expect(Math.max(...sizes.map(size => size.height)) - Math.min(...sizes.map(size => size.height))).toBeLessThan(2);
    expect(Math.max(...sizes.map(size => size.width)) - Math.min(...sizes.map(size => size.width))).toBeLessThan(2);
    for (let i = 0; i < 4; i++) {
      const disclosure = cards.nth(i).locator('details');
      const toggle = disclosure.locator('summary');
      await toggle.focus();
      const initialOffset = await toggle.evaluate(summary => summary.getBoundingClientRect().top - summary.closest('article')!.getBoundingClientRect().top);
      await page.keyboard.press('Enter');
      await expect(disclosure).toHaveAttribute('open', '');
      await expect(page.locator('.condition-disclosure[open]')).toHaveCount(1);
      await expect(disclosure.locator('.source-block')).toBeVisible();
      const frames = await toggle.evaluate(async summary => {
        const samples: { offset: number; height: number }[] = [];
        const start = performance.now();
        while (performance.now() - start < 260) {
          await new Promise(requestAnimationFrame);
          const card = summary.closest('article')!.getBoundingClientRect();
          samples.push({ offset: summary.getBoundingClientRect().top - card.top, height: card.height });
        }
        return samples;
      });
      for (let frame = 0; frame < frames.length; frame++) {
        expect(Math.abs(frames[frame].offset - initialOffset)).toBeLessThan(2);
        if (frame) expect(frames[frame].height).toBeGreaterThanOrEqual(frames[frame - 1].height - 1);
      }
      await page.keyboard.press('Enter');
      await expect(disclosure).not.toHaveAttribute('open', '');
      await expect(disclosure.locator('.source-block')).not.toBeVisible();
    }
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: test.info().outputPath(`cards-${width}.png`), fullPage: true });
  });
}

test('reduced-motion preference disables card transitions', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const disclosure = page.locator('.condition-disclosure').first();
  await expect(disclosure).toBeAttached();
  expect(await disclosure.evaluate(element => getComputedStyle(element, '::details-content').transitionDuration)).toBe('0s');
  await disclosure.locator('summary').click();
  await expect(disclosure.locator('.source-block')).toBeVisible();
});
