import { expect, type Locator, type Page } from '@playwright/test';

export async function chooseSelect(page: Page, trigger: Locator, value: string) {
  if (await trigger.getAttribute('data-value') === value) return;
  await trigger.click();
  await page.getByRole('option').and(page.locator(`[data-value=${JSON.stringify(value)}]`)).click();
}

export async function getSelectOptions(page: Page, trigger: Locator) {
  await trigger.click();
  await page.getByRole('option').first().waitFor();
  const options = await page.getByRole('option').evaluateAll(items => items.map(item => ({
    text: item.textContent ?? '', value: item.getAttribute('data-value'),
  })));
  await page.keyboard.press('Escape');
  return options;
}

// Refetch through the supported UI, retaining the original beach's client history.
export async function reselectBeach(page: Page, id: number) {
  const trigger = page.getByRole('combobox', { name: 'Select beach', exact: true });
  await chooseSelect(page, trigger, id === 1 ? '2' : '1');
  await expect(page.getByRole('article', { name: 'Ocean risk', exact: true })).toHaveAttribute('aria-busy', 'false');
  await chooseSelect(page, trigger, String(id));
}
