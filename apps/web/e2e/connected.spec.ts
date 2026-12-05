import { expect, test } from './fixtures';

// Runs only with E2E_API=http: the web app built with VITE_API_MODE=http, talking to the real
// API, which reads the MySQL database loaded with db/seeds/0001_demo_data.sql.
test.describe('Connected to the real API and database @connected', () => {
  test('Home shows courses, grades, To-Do and schedule from MySQL', async ({ page }) => {
    await page.goto('/?term=2');
    await expect(page.getByText('5 courses · Fall 2026 · 17 credit hours')).toBeVisible();
    await expect(page.getByRole('heading', { name: /Data Structures/ })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Grades 92.4% · A-' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Announcements 3 new' })).toBeVisible();

    const todo = page.getByRole('region', { name: 'To-Do' });
    await expect(todo.getByText('7 open')).toBeVisible();
    await expect(todo.getByText('Linked List Lab')).toBeVisible();

    const classes = page
      .getByRole('region', { name: 'Schedule' })
      .getByRole('list', { name: /Classes on/ })
      .getByRole('link');
    await expect(classes).toHaveText([/CSCI 241/, /ENGL 101/, /BIOL 110/]);
  });

  test('Profile shows GPA and programs computed by the database', async ({ page }) => {
    await page.goto('/profile');
    await expect(page.getByRole('heading', { level: 2, name: 'Jordan Ellis' })).toBeVisible();
    await expect(page.getByRole('region', { name: 'Academic progress' }).getByText('3.74')).toBeVisible();
    await expect(page.getByRole('region', { name: 'Programs' }).getByText('Software Engineering')).toBeVisible();
  });

  test('switching semester asks the API again', async ({ page }) => {
    await page.goto('/?term=2');
    await page.getByLabel('Semester').selectOption({ label: 'Spring 2027' });
    await expect(page.getByText('3 courses · Spring 2027 · 10 credit hours')).toBeVisible();
    await expect(page.getByText('Online · live')).toBeVisible();
  });
});
