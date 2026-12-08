// CRITICAL USER SCENARIO (brief 5.7):
// register -> create project -> upload code -> scan completes -> filter findings -> triage -> delete project.
// Uses the real backend, database and Docker scanners.
const { test, expect } = require('@playwright/test');
const { SAMPLE_ZIP } = require('./helpers');

test('a new user scans an AI project and triages a finding', async ({ page }) => {
  test.setTimeout(240_000); // first scan may pull/start scanner containers

  const stamp = Date.now();
  const projectName = `E2E Chatbot ${stamp}`;

  // 1. register
  await page.goto('/register');
  await page.getByLabel('Name').fill('E2E Tester');
  await page.getByLabel('Email').fill(`e2e${stamp}@test.local`);
  await page.getByLabel(/^Password \(/).fill('E2ePassw0rd');
  await page.getByLabel('Confirm password').fill('E2ePassw0rd');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByRole('heading', { name: 'My projects' })).toBeVisible();
  await expect(page.getByText('No projects yet')).toBeVisible();

  // 2. create a project
  await page.getByRole('link', { name: 'New project' }).click();
  await page.getByLabel('Project name').fill(projectName);
  await page.getByLabel(/Description/).fill('LLM support bot');
  await page.getByRole('button', { name: 'Create project' }).click();
  await expect(page.getByRole('heading', { name: projectName })).toBeVisible();
  await expect(page.getByText('No scans yet')).toBeVisible();

  // 3. upload code and wait for the scan
  await page.getByLabel('Project archive (.zip)').setInputFiles(SAMPLE_ZIP);
  await page.getByRole('button', { name: 'Upload and scan' }).click();
  await page.waitForURL('**/scans/*');
  await expect(page.locator('.badge', { hasText: 'Completed' })).toBeVisible({ timeout: 200_000 });

  // 4. results: summary + findings
  await expect(page.getByRole('heading', { name: 'Summary' })).toBeVisible();
  const total = Number(await page.locator('.summary-card.total .summary-count').innerText());
  expect(total).toBeGreaterThan(0);
  await expect(page.locator('.finding').first()).toBeVisible();

  // 5. filter by critical severity via the summary card
  await page.getByRole('button', { name: /Critical/ }).click();
  await expect(page).toHaveURL(/severity=critical/);
  const badges = page.locator('.finding .badge-sev-critical');
  await expect(badges.first()).toBeVisible();
  expect(await page.locator('.finding').count()).toBe(await badges.count());

  // 6. triage: mark first finding as false positive; survives reload (saved on server)
  const firstStatus = page.locator('.finding').first().getByLabel('Status');
  await firstStatus.selectOption('false_positive');
  await expect(page.getByText('Saving...')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('.finding').first().getByLabel('Status')).toHaveValue('false_positive');

  // 7. delete the project (cascade removes scan + findings)
  await page.getByRole('link', { name: `← ${projectName}` }).click();
  await page.getByRole('button', { name: 'Delete', exact: true }).first().click();
  await page.locator('dialog').getByRole('button', { name: 'Delete' }).click();
  await page.waitForURL('**/projects');
  await expect(page.getByText(`Project "${projectName}" deleted`)).toBeVisible();
});
