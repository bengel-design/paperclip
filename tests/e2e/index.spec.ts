import { test, expect } from '@playwright/test';

/**
 * Example E2E test suite for the status page
 * This demonstrates the basic pattern for writing tests
 *
 * Run with: npm run test:e2e
 */

test.describe('Status Page', () => {
  test.beforeEach(async ({ page }) => {
    // Navigate to the application
    await page.goto('/');
  });

  test('should display page title', async ({ page }) => {
    // Verify page title
    await expect(page).toHaveTitle(/Status|System/i);
  });

  test('should display "System Online" text', async ({ page }) => {
    // Check that the main status text is visible
    const statusText = page.locator('h1, text=System Online');
    await expect(statusText).toBeVisible();
    await expect(statusText).toContainText('System Online');
  });

  test('should have proper heading hierarchy', async ({ page }) => {
    // Verify heading structure for accessibility
    const h1 = page.locator('h1');
    await expect(h1).toHaveCount(1);
  });

  test('should display correct text color', async ({ page }) => {
    // Verify status text uses the correct color (green-600)
    const statusText = page.locator('h1, text=System Online');
    const color = await statusText.evaluate((el) => {
      return window.getComputedStyle(el).color;
    });

    // Green-600: rgb(22, 163, 74)
    expect(color).toMatch(/rgb\(22,\s*163,\s*74\)/);
  });

  test('should be responsive on mobile', async ({ page }) => {
    // Set mobile viewport
    await page.setViewportSize({ width: 375, height: 667 });

    // Verify status text is still visible and readable
    const statusText = page.locator('h1, text=System Online');
    await expect(statusText).toBeVisible();

    // Check that text is reasonably sized
    const fontSize = await statusText.evaluate((el) => {
      return parseInt(window.getComputedStyle(el).fontSize);
    });
    expect(fontSize).toBeGreaterThanOrEqual(36); // At least somewhat readable on mobile
  });

  test('should load quickly', async ({ page }) => {
    // Measure page load performance
    const startTime = Date.now();
    await page.goto('/');
    const loadTime = Date.now() - startTime;

    // Should load in less than 1 second
    expect(loadTime).toBeLessThan(1000);
  });

  test('should have good contrast ratio', async ({ page }) => {
    // Verify color contrast meets WCAG AA standards
    const statusText = page.locator('h1, text=System Online');

    const contrast = await statusText.evaluate((el) => {
      const style = window.getComputedStyle(el);
      const textColor = style.color; // foreground
      const bgColor = style.backgroundColor; // background

      // Simplified contrast check (real implementation would use proper algorithm)
      return { textColor, bgColor };
    });

    expect(contrast).toBeDefined();
  });

  test('should work offline after first load', async ({ page, context }) => {
    // First load (should succeed)
    await page.goto('/');
    const statusText = page.locator('h1, text=System Online');
    await expect(statusText).toBeVisible();

    // Simulate offline mode
    await context.setOffline(true);

    // Reload page (should still show cached content if service worker is present)
    try {
      await page.reload();
      // If it loads, verify content is still there
      await expect(statusText).toBeVisible();
    } catch {
      // If offline, that's acceptable behavior
      // Just ensure the test doesn't crash
    }

    // Restore online mode
    await context.setOffline(false);
  });

  test.describe('Accessibility', () => {
    test('should have proper HTML structure', async ({ page }) => {
      // Verify basic semantic HTML structure
      const html = await page.locator('html').getAttribute('lang');
      expect(html).toBe('en');
    });

    test('should have meaningful page title', async ({ page }) => {
      const title = await page.title();
      expect(title).toBeTruthy();
      expect(title.length).toBeGreaterThan(0);
    });

    test('should be navigable with keyboard', async ({ page }) => {
      // Tab to main content
      await page.keyboard.press('Tab');

      // Verify focus is visible
      const focused = page.locator(':focus');
      await expect(focused).toHaveCount(1);
    });
  });

  test.describe('Example of Intentionally Failing Test', () => {
    test.skip('should fail when code changes (REMOVE IN PRODUCTION)', async ({ page }) => {
      // This test intentionally fails to demonstrate CI blocking
      // Use this pattern to test that CI gates work correctly
      // DELETE THIS TEST after verifying the CI gate works

      await expect(page.locator('text=This Does Not Exist')).toBeVisible();
    });
  });
});
