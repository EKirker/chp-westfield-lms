import { expect, freezeClock, test } from './fixtures';

const sidebar = (page: import('@playwright/test').Page) => page.getByRole('complementary', { name: 'Primary' });

test.describe('Profile', () => {
  test('photo, name and ID in the sidebar all open the profile', async ({ page }) => {
    for (const part of ['avatar', 'Jordan Ellis', 'ID 00123456'] as const) {
      await page.goto('/');
      const link = sidebar(page).getByRole('link', { name: /Your profile/ });
      await (part === 'avatar' ? link.locator('div').first() : link.getByText(part)).click();
      await expect(page).toHaveURL('/profile');
    }
  });

  test('shows student status, progress and programs', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.getByRole('heading', { level: 2, name: 'Jordan Ellis' })).toBeVisible();
    const progress = page.getByRole('region', { name: 'Academic progress' });
    await expect(progress.getByText('3.74')).toBeVisible();
    await expect(progress.getByText('Credits earned')).toBeVisible();
    const programs = page.getByRole('region', { name: 'Programs' });
    await expect(programs.getByText('Computer Science', { exact: true })).toBeVisible();
    await expect(programs.getByText('Software Engineering')).toBeVisible();
    await expect(programs.getByText('Mathematics')).toBeVisible();
  });
});

test.describe('Settings', () => {
  test('the top-right footer button opens Settings', async ({ page }) => {
    await page.goto('/');
    const bell = await sidebar(page).getByRole('button', { name: 'Notifications' }).boundingBox();
    const gear = sidebar(page).getByRole('link', { name: 'Settings' });
    const box = await gear.boundingBox();
    expect(box!.x).toBeGreaterThan(bell!.x);
    expect(Math.abs(box!.y - bell!.y)).toBeLessThan(2);
    await gear.click();
    await expect(page.getByRole('heading', { level: 1, name: 'Settings' })).toBeVisible();
    await expect(page.getByRole('main').getByRole('link', { name: /Jordan Ellis/ })).toHaveAttribute(
      'href',
      '/profile',
    );
  });

  test('navigation toggles hide sidebar items and are remembered', async ({ page }) => {
    await page.goto('/settings');
    const nav = page.getByRole('region', { name: 'Navigation' });
    await expect(nav.getByRole('switch')).toHaveCount(5);
    for (const name of ['Schedule', 'Grades', 'To Do', 'My Westfield', 'Degree Evaluation']) {
      await nav.getByRole('switch', { name }).click();
      await expect(nav.getByRole('switch', { name })).toHaveAttribute('aria-checked', 'false');
    }
    const links = page.getByRole('navigation').getByRole('link');
    await expect(links).toHaveText(['Home']);
    await page.reload();
    await expect(links).toHaveText(['Home']);

    await nav.getByRole('switch', { name: 'Grades' }).click();
    await expect(links).toHaveText(['Home', 'Grades']);
  });

  test('home page toggles remove the right-hand panels', async ({ page }) => {
    await page.goto('/settings');
    const home = page.getByRole('region', { name: 'Home page' });
    await home.getByRole('switch', { name: 'To Do' }).click();
    await page.getByRole('navigation').getByRole('link', { name: 'Home' }).click();
    await expect(page.getByRole('region', { name: 'To-Do' })).toHaveCount(0);
    await expect(page.getByRole('region', { name: 'Schedule' })).toBeVisible();

    await page.goto('/settings');
    await home.getByRole('switch', { name: 'Schedule' }).click();
    await page.goto('/');
    await expect(page.getByRole('heading', { name: /Data Structures/ })).toBeVisible();
    await expect(page.getByRole('complementary', { name: /To-do|Schedule/ })).toHaveCount(0);
  });

  test('base theme is what each visit starts with; the sidebar button only lasts for the visit', async ({
    page,
    context,
  }) => {
    const theme = () => page.locator('html').getAttribute('data-theme');
    await page.goto('/settings');
    await page.getByRole('radio', { name: 'Dark' }).check();
    expect(await theme()).toBe('dark');
    await page.reload();
    expect(await theme()).toBe('dark');

    await page.getByRole('button', { name: 'Switch to light theme for this visit' }).click();
    expect(await theme()).toBe('light');
    await expect(page.getByRole('radio', { name: 'Dark' })).toBeChecked();
    await expect(page.getByText(/using the light theme for this visit/)).toBeVisible();
    await page.reload();
    expect(await theme()).toBe('light'); // same visit (tab)

    const nextVisit = await context.newPage(); // new tab = new visit
    await freezeClock(nextVisit);
    await nextVisit.goto('/');
    expect(await nextVisit.locator('html').getAttribute('data-theme')).toBe('dark');
    await nextVisit.close();

    await page.getByRole('button', { name: 'Go back to your base theme' }).click();
    expect(await theme()).toBe('dark');
  });

  test('highlight contrast makes hover outlines stronger', async ({ page }) => {
    await page.goto('/');
    const row = page.getByRole('article').nth(1);
    await row.hover();
    const normal = await row.evaluate((el) => getComputedStyle(el).boxShadow);

    await page.goto('/settings');
    await page.getByRole('switch', { name: 'Highlight contrast' }).click();
    await expect(page.locator('html')).toHaveAttribute('data-hover', 'strong');
    await page.goto('/');
    await row.hover();
    expect(await row.evaluate((el) => getComputedStyle(el).boxShadow)).not.toBe(normal);
  });

  test('reset restores everything; switches work from the keyboard', async ({ page }) => {
    await page.goto('/settings');
    const nav = page.getByRole('region', { name: 'Navigation' });
    await nav.getByRole('switch', { name: 'Grades' }).click();
    await page.getByRole('switch', { name: 'Highlight contrast' }).click();
    await page.getByRole('button', { name: 'Reset all settings' }).click();
    await expect(page.getByRole('navigation').getByRole('link')).toHaveCount(6);
    await expect(page.locator('html')).toHaveAttribute('data-hover', 'normal');

    const sw = nav.getByRole('switch', { name: 'Schedule' });
    await sw.focus();
    await page.keyboard.press('Space');
    await expect(sw).toHaveAttribute('aria-checked', 'false');
  });
});

test.describe('Phone width', () => {
  test.use({ viewport: { width: 390, height: 844 } });

  for (const path of ['/', '/profile', '/settings']) {
    test(`no sideways scrolling on ${path}`, async ({ page }) => {
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeAttached();
      const main = page.getByRole('main');
      expect(await main.evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true);
    });
  }
});
