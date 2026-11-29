import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { test, expect } from '../fixtures';
import { openUsabilitySession, usabilityOverrides } from '../usability-fixtures';

test.use({ conditionOverrides: usabilityOverrides });

test('capture the six-task usability walkthrough; not a human study score', async ({ page, context, browser }) => {
  const capturedAt = new Date().toISOString();
  const directory = resolve('../tests/usability/walkthroughs', capturedAt.slice(0, 10));
  mkdirSync(directory, { recursive: true });
  const plan = JSON.parse(readFileSync(resolve('../tests/usability/tasks.json'), 'utf8'));
  const observations: object[] = [];
  const water = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Water quality', exact: true }) });
  const risk = page.getByRole('article', { name: 'Ocean risk', exact: true });
  const alerts = page.getByRole('article', { name: 'Alerts', exact: true });
  const selection = page.getByRole('combobox', { name: 'Select beach' });
  await page.setViewportSize({ width: 1280, height: 900 });
  await openUsabilitySession(page, context);

  async function settled() {
    await expect(risk).toHaveAttribute('aria-busy', 'false');
    await expect(water).not.toContainText('Loading water-quality');
  }
  async function capture(taskId: string, filename: string, actions: string[]) {
    await settled();
    await page.getByRole('heading', { level: 1 }).scrollIntoViewIfNeeded();
    await page.screenshot({ path: resolve(directory, filename), fullPage: true });
    observations.push({
      taskId, prompt: plan.tasks.find((task: { id: string }) => task.id === taskId)?.prompt,
      actions, screenshot: filename, selectedBeach: await selection.inputValue(),
      selectedLabel: await selection.locator('option:checked').innerText(),
      waterQuality: await water.innerText(), oceanRisk: await risk.innerText(), alerts: await alerts.innerText(),
      sources: await page.locator('article a[href]').evaluateAll(elements => elements.map(el => ({ label: el.textContent, href: el.getAttribute('href') }))),
      layout: await page.evaluate(() => {
        const select = [...document.querySelectorAll('select')].find(el => el.closest('label')?.textContent?.includes('Select beach'))!;
        const card = [...document.querySelectorAll('article')].find(el => el.textContent?.includes('Water quality'))!;
        return { viewportWidth: innerWidth, viewportHeight: innerHeight, scrollWidth: document.documentElement.scrollWidth,
          selectorTop: select.getBoundingClientRect().top + scrollY, waterCardTop: card.getBoundingClientRect().top + scrollY };
      }),
    });
  }

  await page.getByRole('searchbox', { name: 'Search beaches' }).fill('Fixture Beach 02');
  await page.getByRole('combobox', { name: /municipality/i }).selectOption('San Juan');
  await selection.selectOption('2');
  await capture('T1', 'T1-find-beach.png', ['Search Fixture Beach 02', 'Filter San Juan', 'Select the matching beach']);

  await page.getByRole('button', { name: 'Clear filters' }).click();
  await selection.selectOption('1');
  await capture('T2', 'T2-water-quality.png', ['Clear filters', 'Select Fixture Beach 01', 'Read the water-quality card']);

  await selection.selectOption('2');
  await capture('T3', 'T3-ocean-risk.png', ['Select Fixture Beach 02', 'Read ocean risk and alerts']);
  await capture('T4', 'T4-hazard-comparison.png', ['Compare the displayed water-quality and ocean-risk messages at Beach 02']);

  await selection.selectOption('1');
  await capture('T5', 'T5-source-timestamps.png', ['Select Fixture Beach 01', 'Read each category source, sample/issuance time, retrieval time, and links']);
  for (const link of [water.getByRole('link', { name: 'Read report' }), risk.getByRole('link', { name: 'Read NWS source' })]) {
    const popupPromise = page.waitForEvent('popup');
    await link.click();
    const popup = await popupPromise;
    await expect(popup.getByRole('heading', { name: 'Synthetic usability fixture' })).toBeVisible();
    observations.push({ taskId: 'T5', sourceLinkLabel: await link.innerText(), navigation: 'Opened the intercepted synthetic source page in a new tab; not a live agency document' });
    await popup.close();
  }
  for (const [id, label] of [['3', 'historical'], ['4', 'missing'], ['5', 'unmapped']]) {
    await selection.selectOption(id);
    await capture('T6', `T6-${label}.png`, [`Select Fixture Beach ${id.padStart(2, '0')}`, 'Read water quality, ocean risk, and alerts separately']);
  }
  await selection.selectOption('2');
  await page.setViewportSize({ width: 390, height: 844 });
  await capture('T4', 'mobile-hazard-comparison.png', ['Repeat the hazard comparison at a 390x844 desktop-browser viewport']);

  writeFileSync(resolve(directory, 'observations.json'), JSON.stringify({
    capturedAt, execution: 'Playwright-driven usability walkthrough reviewed by a software assistant; no human participant',
    humanParticipants: 0, humanScoresGenerated: false, planVersion: plan.version,
    browser: browser.version(), platform: process.platform, scenarioClock: '2026-11-13T12:00:00Z',
    environment: 'Local production frontend build with intercepted synthetic API data, blank map tiles, and synthetic source pages',
    limitations: ['Evaluator knew the source code and completion criteria', 'Scripted task interactions do not measure novice discoverability, human comprehension, or human task times', 'No live backend, provider, real geography, or phone was tested'],
    observations,
  }, null, 2) + '\n');
});
