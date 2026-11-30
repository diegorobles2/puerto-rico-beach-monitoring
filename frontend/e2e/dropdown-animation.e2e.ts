import { test, expect } from './fixtures';

for (const width of [390, 1280]) {
  test(`${width}px dropdowns share motion and preserve Escape/focus behavior`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    for (const name of ['Municipality', 'Select beach']) {
      const trigger = page.getByRole('combobox', { name, exact: true });
      await expect(trigger).toBeVisible();
      const value = await trigger.getAttribute('data-value');
      await trigger.click();
      const menu = page.getByRole('listbox');
      await expect(menu).toBeVisible();
      const surface = name === 'Select beach' ? page.locator('.beach-picker-popover') : menu;
      expect(await surface.evaluate(element => {
        const style = getComputedStyle(element);
        return { animation: style.animationName, duration: style.animationDuration, easing: style.animationTimingFunction };
      })).toEqual({ animation: 'dropdown-reveal', duration: '0.22s', easing: 'ease' });
      await expect.poll(() => surface.evaluate(element => element.getAnimations().filter(animation => animation.playState === 'running').length)).toBe(0);
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
      await expect(trigger).toBeFocused();
      await expect(trigger).toHaveAttribute('data-value', value!);
    }
    await page.emulateMedia({ reducedMotion: 'reduce' });
    for (const name of ['Municipality', 'Select beach']) {
      await page.getByRole('combobox', { name, exact: true }).click();
      const menu = page.getByRole('listbox');
      await expect(menu).toBeVisible();
      const surface = name === 'Select beach' ? page.locator('.beach-picker-popover') : menu;
      expect(await surface.evaluate(element => getComputedStyle(element).animationName)).toBe('none');
      await page.keyboard.press('Escape');
      await expect(menu).toHaveCount(0);
    }
  });
}
