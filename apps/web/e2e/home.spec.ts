import { expect, test } from './fixtures';

test.describe('Home', () => {
  test('lists this semester’s courses and switches between list and grid', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByText('5 courses · Fall 2026 · 17 credit hours')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Data Structures/ })).toBeVisible();
    await expect(page.getByRole('link', { name: /Announcements/ }).first()).toBeVisible();

    await page.getByRole('button', { name: 'Grid view' }).click();
    await expect(page).toHaveURL(/view=grid/);
    await expect(page.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByRole('link', { name: /Announcements/ })).toHaveCount(0);

    // the choice is remembered even without the URL parameter
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Grid view' })).toHaveAttribute('aria-pressed', 'true');
  });

  test('filters by class or professor name', async ({ page }) => {
    await page.goto('/');
    const filter = page.getByLabel('Filter courses by class or professor name');
    await filter.fill('okafor');
    await expect(page.getByRole('heading', { level: 2, name: /Data Structures/ })).toBeVisible();
    await expect(page.getByText(/1 course · Fall 2026/)).toBeVisible();

    await filter.fill('zzz');
    await expect(page.getByText('No courses match “zzz”.')).toBeVisible();
    await page.getByRole('button', { name: 'Clear filter' }).click();
    await expect(page.getByText('5 courses · Fall 2026')).toBeVisible();
  });

  test('switches semester', async ({ page }) => {
    await page.goto('/');
    await page.getByLabel('Semester').selectOption({ label: 'Spring 2027' });
    await expect(page.getByText('3 courses · Spring 2027 · 10 credit hours')).toBeVisible();
    await expect(page).toHaveURL(/term=3/);
  });

  test('To-Do: check off, add and remove tasks; changes survive a reload', async ({ page }) => {
    await page.goto('/');
    const todo = page.getByRole('region', { name: 'To-Do' });
    await expect(todo.getByText('5 open')).toBeVisible();

    await todo.getByRole('checkbox', { name: /Linked List Lab/ }).check();
    await expect(todo.getByText('4 open')).toBeVisible();

    await todo.getByLabel('New to-do').fill('Email advisor');
    await todo.getByRole('button', { name: 'Add task' }).click();
    await expect(todo.getByText('Email advisor')).toBeVisible();

    await todo.getByRole('button', { name: 'Remove “Problem Set 9”' }).click();
    await expect(todo.getByText('Problem Set 9')).toHaveCount(0);

    await page.reload();
    await expect(todo.getByText('Email advisor')).toBeVisible();
    await expect(todo.getByText('Problem Set 9')).toHaveCount(0);
    await expect(todo.getByRole('checkbox', { name: /Linked List Lab/ })).toBeChecked();
  });

  test('Schedule shows today’s classes and can move between days', async ({ page }) => {
    await page.goto('/');
    const schedule = page.getByRole('region', { name: 'Schedule' });
    await expect(schedule.getByText('Today · Friday, Dec 4')).toBeVisible();
    const classes = schedule.getByRole('list', { name: /Classes on/ }).getByRole('link');
    await expect(classes).toHaveText([/CSCI 241/, /ENGL 101/, /BIOL 110/]);

    await schedule.getByRole('button', { name: 'Next day' }).click();
    await expect(schedule.getByText('No classes')).toBeVisible(); // Saturday
    await schedule.getByRole('button', { name: 'Today' }).click();
    await expect(classes).toHaveCount(3);
  });

  test('sidebar collapses and remembers it', async ({ page }) => {
    await page.goto('/');
    const toggle = page.getByRole('button', { name: 'Collapse navigation' });
    await toggle.click();
    await expect(page.getByRole('button', { name: 'Expand navigation' })).toHaveAttribute('aria-expanded', 'false');
    await page.reload();
    await expect(page.getByRole('button', { name: 'Expand navigation' })).toBeVisible();
    // links keep their accessible names when only icons show
    await expect(page.getByRole('navigation').getByRole('link', { name: 'Grades' })).toBeVisible();
  });

  test('course links open the course placeholder', async ({ page }) => {
    await page.goto('/');
    await page
      .getByRole('link', { name: /Assignments/ })
      .first()
      .click();
    await expect(page).toHaveURL('/courses/20114/assignments');
    await expect(page.getByRole('heading', { level: 1, name: 'Assignments · CRN 20114' })).toBeVisible();
  });

  test('unknown addresses show a not-found page inside the app', async ({ page }) => {
    await page.goto('/no-such-page');
    await expect(page.getByRole('heading', { level: 1, name: 'Page not found' })).toBeVisible();
    await expect(page.getByRole('navigation')).toBeVisible();
  });
});
