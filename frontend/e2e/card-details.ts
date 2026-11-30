import { expect, type Locator } from '@playwright/test';

export async function expandCardDetails(card: Locator) {
  const disclosure = card.locator('details');
  await expect(disclosure).toBeAttached();
  if (await disclosure.getAttribute('open') === null) await disclosure.locator('summary').click();
}
