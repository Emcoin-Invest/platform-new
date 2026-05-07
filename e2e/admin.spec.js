import { test, expect } from '@playwright/test';

test('Admin login and dashboard', async ({ page }) => {
  await page.goto('http://localhost:3000');
  // Login
  await page.fill('[aria-label="Email"]', 'admin@demo.com');
  await page.fill('[aria-label="Password"]', 'Admin@123');
  await page.click('text=Sign in');
  // Expect Admin Dashboard heading
  await expect(page.locator('text=Admin Dashboard')).toBeVisible();
  // Basic check for a dashboard metric
  await expect(page.locator('text=Total AUM')).toBeVisible();
});
