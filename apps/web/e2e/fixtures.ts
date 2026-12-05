import { test as base, expect, type Page } from '@playwright/test';

/** A school-day morning, so the schedule and due dates are the same on every run. */
export const FRIDAY_MORNING = new Date('2026-12-04T10:30:00');

export const freezeClock = (page: Page) => page.clock.setFixedTime(FRIDAY_MORNING);

/** Every test starts on Friday Dec 4 2026 with empty browser storage. */
export const test = base.extend({
  page: async ({ page }, use) => {
    await freezeClock(page);
    await use(page);
  },
});

export { expect };
