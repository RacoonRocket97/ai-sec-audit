// Automated accessibility check (axe-core, WCAG 2 A/AA rules) on the main pages.
// Fails on "serious" or "critical" violations.
const { test, expect } = require('@playwright/test');
const AxeBuilder = require('@axe-core/playwright').default;
const { ACCOUNTS, login } = require('./helpers');

async function expectNoSeriousViolations(page, name) {
  const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa']).analyze();
  const serious = results.violations.filter((v) => ['serious', 'critical'].includes(v.impact));
  const summary = serious.map((v) => `${v.id}: ${v.help} (${v.nodes.length})`);
  expect(summary, `${name} has accessibility problems`).toEqual([]);
}

test('guest pages are accessible', async ({ page }) => {
  for (const path of ['/login', '/register']) {
    await page.goto(path);
    await page.locator('form').waitFor();
    await expectNoSeriousViolations(page, path);
  }
});

test('user pages are accessible', async ({ page }) => {
  await login(page, ACCOUNTS.user);
  await page.locator('.project-card').first().waitFor();
  await expectNoSeriousViolations(page, '/projects');

  await page.goto('/projects/new');
  await page.locator('form').waitFor();
  await expectNoSeriousViolations(page, '/projects/new');

  await page.goto('/projects/1');
  await page.locator('.upload-form').waitFor();
  await expectNoSeriousViolations(page, '/projects/1');

  await page.goto('/scans/1'); // seeded completed scan
  await page.locator('.finding').first().waitFor();
  await expectNoSeriousViolations(page, '/scans/1');
});

test('admin pages are accessible', async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await page.goto('/admin/users');
  await page.locator('tbody tr').first().waitFor();
  await expectNoSeriousViolations(page, '/admin/users');

  await page.goto('/admin/scans');
  await page.locator('tbody tr').first().waitFor();
  await expectNoSeriousViolations(page, '/admin/scans');
});
