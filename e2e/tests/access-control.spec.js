// Authentication and role-based restrictions in the UI.
const { test, expect } = require('@playwright/test');
const { ACCOUNTS, login } = require('./helpers');

test('a guest is redirected to the login page', async ({ page }) => {
  await page.goto('/projects');
  await expect(page).toHaveURL(/\/login$/);
});

test('wrong password shows an error message', async ({ page }) => {
  await page.goto('/login');
  await page.getByLabel('Email').fill(ACCOUNTS.user.email);
  await page.getByLabel('Password').fill('WrongPass1');
  await page.getByRole('button', { name: 'Log in' }).click();
  await expect(page.getByRole('alert')).toContainText('Invalid email or password');
});

test('registration form validates input on the client', async ({ page }) => {
  await page.goto('/register');
  await page.getByRole('button', { name: 'Register' }).click();
  await expect(page.getByText('Name is required')).toBeVisible();
  await expect(page.getByText('Email is required')).toBeVisible();
  await expect(page.getByText('Password is required')).toBeVisible();
});

test('a normal user cannot open the admin panel', async ({ page }) => {
  await login(page, ACCOUNTS.user);
  await expect(page.getByRole('link', { name: 'Admin' })).toHaveCount(0);
  await page.goto('/admin/users');
  await expect(page.getByRole('heading', { name: 'Access denied' })).toBeVisible();
});

test('an admin can open the admin panel', async ({ page }) => {
  await login(page, ACCOUNTS.admin);
  await page.getByRole('link', { name: 'Admin' }).click();
  await expect(page.getByRole('heading', { name: 'Administration' })).toBeVisible();
  await expect(page.getByRole('row', { name: /admin@aisec\.local/ })).toBeVisible();
});
