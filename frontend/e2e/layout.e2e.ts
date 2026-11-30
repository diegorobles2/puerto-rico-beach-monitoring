import { expandCardDetails } from './card-details';
import { chooseSelect } from './select';
import { test, expect, selectedBeach } from './fixtures';

test('desktop shows both hazard cards alongside the map, before scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.goto('/');
  await expect(page.getByRole('button', { name: 'Refresh NWS data' })).toHaveCount(0);
  const water = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Water quality', exact: true }) });
  const risk = page.getByRole('article', { name: 'Ocean risk', exact: true });
  await expect(risk).toHaveAttribute('aria-busy', 'false');
  const map = await page.getByRole('region', { name: 'Beach map', exact: true }).boundingBox();
  const waterBox = await water.boundingBox();
  const riskBox = await risk.boundingBox();
  expect(waterBox!.x).toBeGreaterThan(map!.x + map!.width);
  expect(Math.abs(waterBox!.y - riskBox!.y)).toBeLessThan(2);
  expect(waterBox!.y + waterBox!.height).toBeLessThan(900);
  expect(riskBox!.y + riskBox!.height).toBeLessThan(900);
  await page.screenshot({ path: test.info().outputPath('desktop.png'), fullPage: true });
});

for (const width of [360, 390, 768, 1280]) {
  test(`${width}px layout preserves selection, visible hazards and source access`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    await chooseSelect(page, page.getByRole('combobox', { name: 'Select beach' }), String(selectedBeach.id));
    const risk = page.getByRole('article', { name: 'Ocean risk', exact: true });
    await expect(risk).toContainText('Current rip-current risk: high');
    await expect(page.getByRole('heading', { name: 'Fixture Beach 02 coastal warning' })).toBeVisible();
    await expect(page.getByRole('heading', { name: selectedBeach.name, exact: true })).toBeVisible();
    const dimensions = await page.evaluate(() => ({ width: innerWidth, scroll: document.documentElement.scrollWidth }));
    expect(dimensions.scroll).toBeLessThanOrEqual(dimensions.width);
    await expandCardDetails(risk);
    await expect(risk.getByRole('link', { name: 'Read NWS source' })).toHaveAttribute('href', /weather.gov/);
    if (width < 600) {
      const showMap = page.getByRole('button', { name: 'Show map', exact: true });
      await expect(showMap).toHaveAttribute('aria-expanded', 'false');
      await showMap.click();
      await expect(page.locator('.leaflet-container')).toBeVisible();
      await expect(page.locator('.beach-marker')).toHaveCount(35);
      // Opening a map initialized while hidden must refit, rather than show a tiny world map.
      await expect.poll(() => page.locator('.beach-marker').evaluateAll(markers => {
        const centers = markers.map(marker => { const box = marker.getBoundingClientRect(); return box.x + box.width / 2; });
        const mapWidth = document.querySelector('.map-canvas')!.getBoundingClientRect().width;
        return (Math.max(...centers) - Math.min(...centers)) / mapWidth;
      })).toBeGreaterThan(0.3);
      await page.getByRole('button', { name: 'Hide map', exact: true }).click();
      await expect(page.locator('.leaflet-container')).not.toBeVisible();
    }
    if (width === 390) {
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({ path: test.info().outputPath('mobile.png'), fullPage: true });
      await page.getByRole('combobox', { name: 'Select beach' }).click();
      await page.screenshot({ path: test.info().outputPath('mobile-dropdown.png') });
      await page.keyboard.press('Escape');
      await page.getByRole('link', { name: 'Log in / Register', exact: true }).click();
      await expect(page.getByRole('heading', { name: 'Log in', exact: true })).toBeVisible();
      await page.screenshot({ path: test.info().outputPath('account.png'), fullPage: true });
    }
  });
}
