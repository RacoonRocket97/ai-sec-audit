const path = require('path');

const SAMPLE_ZIP = path.resolve(__dirname, '../../samples/out/vulnerable-ai-app.zip');

const ACCOUNTS = {
  user: { email: 'user@aisec.local', password: 'User1234!' },
  admin: { email: 'admin@aisec.local', password: 'Admin123!' },
};

async function login(page, { email, password }) {
  await page.goto('/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Password').fill(password);
  await page.getByRole('button', { name: 'Log in' }).click();
  await page.waitForURL('**/projects');
}

module.exports = { SAMPLE_ZIP, ACCOUNTS, login };
