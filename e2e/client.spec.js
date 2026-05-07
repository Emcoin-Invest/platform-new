import { test, expect } from '@playwright/test';

test('Client login and dashboard', async ({ page }) => {
  await page.goto('http://localhost:3000');
  // Client login
  await page.fill('[aria-label="Email"]', 'client1@demo.com');
  await page.fill('[aria-label="Password"]', 'Client@123');
  await page.click('text=Sign in');
  // Expect Client Dashboard heading
  await expect(page.locator('text=Client Dashboard')).toBeVisible();
});
