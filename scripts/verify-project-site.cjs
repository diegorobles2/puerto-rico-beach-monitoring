// Read-only checks of the public Pages deployment; no login or application writes.
const { chromium, expect } = require('../frontend/node_modules/@playwright/test');
const { mkdirSync, writeFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');

async function main() {
  const capturedAt = new Date().toISOString();
  const output = resolve(__dirname, '../docs/testing/project-site-evidence', capturedAt.slice(0, 10));
  mkdirSync(output, { recursive: true });
  const url = 'https://diegorobles2.github.io/puerto-rico-beach-monitoring/';
  const report = { capturedAt, url, environment: 'Anonymous live HTTPS; Chromium; no fixture interception', assets: [], errors: [], links: [], navigation: [], keyboard: [] };
  const browser = await chromium.launch();
  try {
    report.browser = browser.version();
    const context = await browser.newContext({ viewport: { width: 1280, height: 900 } });
    const page = await context.newPage();
    page.on('pageerror', error => report.errors.push(error.message));
    page.on('response', response => {
      if (['script', 'stylesheet'].includes(response.request().resourceType()))
        report.assets.push({ url: response.url(), status: response.status() });
    });
    const response = await page.goto(url, { waitUntil: 'networkidle', timeout: 60000 });
    report.status = response.status();
    expect(report.status).toBe(200);
    await expect(page.locator('#objectives > li')).toHaveCount(4);
    expect(report.assets.some(asset => asset.url.startsWith(`${url}assets/`) && asset.status === 200)).toBe(true);
    expect(report.assets.every(asset => asset.status === 200)).toBe(true);
    report.objectives = await page.locator('#objectives > li').evaluateAll(rows => rows.map(row => ({
      title: row.querySelector('h3').textContent,
      status: row.querySelector('.evidence-status').dataset.status,
      summary: row.querySelectorAll('p')[1].textContent,
      artifactCount: row.querySelectorAll('a[href*="/evidence/"]').length,
    })));
    report.layout = [{ viewport: '1280x900', ...await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth })) }];
    await page.screenshot({ path: resolve(output, 'desktop.png'), fullPage: true });
    await page.keyboard.press('Tab');
    await expect(page.getByRole('link', { name: 'Skip to content' })).toBeFocused();
    await page.screenshot({ path: resolve(output, 'keyboard-skip-link.png') });
    await page.keyboard.press('Enter');
    expect(await page.evaluate(() => document.activeElement.id)).toBe('main');
    report.skipLink = 'Tab focused visible skip link; Enter moved focus to main';
    for (let index = 0; index < 8; index++) {
      await page.keyboard.press('Tab');
      report.keyboard.push(await page.evaluate(() => ({ text: document.activeElement.textContent.trim(), href: document.activeElement.getAttribute('href'), outline: getComputedStyle(document.activeElement).outlineStyle })));
    }
    for (const [name, target] of [['Overview', 'overview'], ['Architecture', 'architecture'], ['Demo', 'demo'], ['Evidence', 'verification']]) {
      await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
      expect(new URL(page.url()).hash).toBe(`#${target}`);
      report.navigation.push({ name, target, passed: true });
    }
    const links = await page.locator('#objectives a').evaluateAll(elements => [...new Set(elements.map(el => el.href))]);
    const revisions = [...new Set(links.filter(link => link.includes('/blob/')).map(link => link.split('/blob/')[1].split('/')[0]))];
    expect(revisions).toHaveLength(1);
    expect(revisions[0]).toMatch(/^[a-f0-9]{40}$/);
    report.sourceCommit = revisions[0];
    for (const link of links) {
      const fetched = await context.request.get(link, { timeout: 45000 });
      const result = { url: link, status: fetched.status() };
      report.links.push(result);
      if (fetched.status() !== 200 && link.includes('/blob/')) {
        const rawUrl = link.replace('https://github.com/', 'https://raw.githubusercontent.com/').replace('/blob/', '/');
        const raw = await context.request.get(rawUrl, { timeout: 45000 });
        result.contentCheck = { url: rawUrl, status: raw.status(), limitation: `GitHub HTML link returned HTTP ${fetched.status()}; raw content availability checked separately` };
        expect(raw.status(), rawUrl).toBe(200);
      } else expect(fetched.status(), link).toBe(200);
    }
    console.log(`Checked ${links.length} unique objective links; HTTP statuses and any raw-content fallbacks retained.`);
    const rawBase = `https://raw.githubusercontent.com/diegorobles2/puerto-rico-beach-monitoring/${report.sourceCommit}/`;
    const manifestResponse = await context.request.get(`${rawBase}project-site/src/evidence.json`);
    expect(manifestResponse.status()).toBe(200);
    const manifest = await manifestResponse.json();
    for (const [index, objective] of manifest.entries()) {
      expect(report.objectives[index].status).toBe(objective.status);
      expect(report.objectives[index].summary).toBe(objective.summary);
      expect(report.objectives[index].artifactCount).toBe(objective.artifacts.length);
    }
    const accessibility = await context.request.get(`${rawBase}docs/testing/accessibility.md`);
    expect(accessibility.status()).toBe(200);
    const accessibilityText = await accessibility.text();
    expect(accessibilityText).toMatch(/screen.reader/i);
    expect(accessibilityText).toMatch(/pending|inconclusive/i);
    report.accessibilityDocument = { url: accessibility.url(), status: accessibility.status(), sha256: createHash('sha256').update(accessibilityText).digest('hex'), limitationsPresent: true };
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(url, { waitUntil: 'networkidle' });
    const mobile = await page.evaluate(() => ({ width: innerWidth, scrollWidth: document.documentElement.scrollWidth, objectiveColumns: getComputedStyle(document.querySelector('#objectives')).gridTemplateColumns }));
    report.layout.push({ viewport: '390x844 desktop Chromium emulation', ...mobile });
    expect(mobile.scrollWidth).toBe(mobile.width);
    await page.screenshot({ path: resolve(output, 'mobile.png'), fullPage: true });
    for (const [name, target] of [['Overview', 'overview'], ['Architecture', 'architecture'], ['Demo', 'demo'], ['Evidence', 'verification']]) {
      await page.getByRole('navigation').getByRole('link', { name, exact: true }).click();
      expect(new URL(page.url()).hash).toBe(`#${target}`);
    }
    const demoLink = page.getByRole('link', { name: 'Open the deployed beach monitoring app' });
    const demoUrl = await demoLink.getAttribute('href');
    const demo = await context.newPage();
    const demoResponse = await demo.goto(demoUrl, { waitUntil: 'domcontentloaded', timeout: 60000 });
    report.demo = { url: demo.url(), status: demoResponse.status(), title: await demo.title(), scope: 'Demo link and frontend document only; backend availability and application acceptance not asserted' };
    expect(report.demo.status).toBe(200);
    expect(report.errors).toEqual([]);
    report.functionalChecksPassed = true;
    report.allHtmlLinksVerified = report.links.every(link => link.status === 200);
    report.passed = report.allHtmlLinksVerified;
    if (!report.passed) process.exitCode = 1;
    report.limitations = ['No physical phone, assistive-technology or complete accessibility certification', 'No Render backend availability, source accuracy, load test or O1-O4 acceptance claim', 'Source manifest and historic counts are checked against this deployed revision, not undeployed dev changes'];
    console.log(`Live revision ${report.sourceCommit}: desktop, keyboard, mobile and demo-link checks passed; all HTML links verified: ${report.allHtmlLinksVerified}.`);
  } catch (error) {
    report.passed = false;
    report.failure = error.message;
    process.exitCode = 1;
    console.error(error.message);
  } finally {
    report.finishedAt = new Date().toISOString();
    writeFileSync(resolve(output, 'browser-checks.json'), JSON.stringify(report, null, 2) + '\n');
    await browser.close();
  }
}
void main().catch(error => { console.error(error.message); process.exitCode = 1; });
