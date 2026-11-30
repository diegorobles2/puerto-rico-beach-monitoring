import type { Page } from '@playwright/test';

export async function waitForOverlayAnimations(page: Page) {
  // Measure contrast after popup/menu fades finish; closing overlays may disappear meanwhile.
  await page.waitForFunction(() =>
    [...document.querySelectorAll('.leaflet-popup, .select-content, .beach-picker-popover, .profile-menu')]
      .every(popup => getComputedStyle(popup).opacity === '1'
        && popup.getAnimations().every(animation => animation.playState !== 'running')));
}
