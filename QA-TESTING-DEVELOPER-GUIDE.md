# QA Testing Infrastructure - Developer Guide

**For:** Frontend and Backend Developers  
**Topic:** Implementing quality gates and CI/CD testing  
**Scope:** Status page repo and beyond  

---

## Quick Start

### 1. Add Workflow Files

Copy GitHub Actions workflow files to your repository:

```bash
mkdir -p .github/workflows
cp .github_workflows_lint.yml .github/workflows/lint.yml
cp .github_workflows_playwright.yml .github/workflows/playwright.yml
cp .github_workflows_a11y.yml .github/workflows/a11y.yml
cp .github_workflows_lighthouse.yml .github/workflows/lighthouse.yml
```

### 2. Install Dependencies

Update your `package.json` with required dev dependencies:

```bash
npm install --save-dev \
  @playwright/test \
  @axe-core/cli \
  eslint \
  stylelint \
  stylelint-config-standard \
  html-validate \
  lighthouse \
  @lhci/cli \
  @typescript-eslint/eslint-plugin \
  @typescript-eslint/parser
```

### 3. Add Configuration Files

Copy configuration files to repo root:

```bash
cp .eslintrc.json .
cp .stylelintrc.json .
cp .htmlvalidate.json .
cp playwright.config.ts .
```

### 4. Add Test Scripts

Update `package.json` scripts section:

```json
{
  "scripts": {
    "dev": "npm run dev",  // Your existing dev server
    "test:e2e": "playwright test",
    "test:a11y": "axe http://localhost:3000 --exit --standards wcag2aa --reporter json > axe-report.json",
    "test:lighthouse": "lighthouse http://localhost:3000 --output-path=./lighthouse-report.html --output=html",
    "lint:js": "eslint . --ext .js,.jsx,.ts,.tsx --max-warnings 0",
    "lint:css": "stylelint '**/*.{css,scss}' --max-warnings 0",
    "validate:html": "html-validate '**/*.html'",
    "lint": "npm run lint:js && npm run lint:css && npm run validate:html",
    "test": "npm run lint && npm run test:e2e && npm run test:a11y",
    "ci": "npm run lint && npm run test:e2e && npm run test:a11y && npm run test:lighthouse"
  }
}
```

### 5. Create Test Directory

```bash
mkdir -p tests/e2e
cp tests_e2e_example.spec.ts tests/e2e/index.spec.ts
```

### 6. Configure Branch Protection

1. Go to Repository Settings → Branches
2. Add branch protection rule for `main` or `master`
3. Enable:
   - ✓ Require pull request reviews before merging
   - ✓ Require status checks to pass:
     - `lint` (ESLint, stylelint, HTML validation)
     - `test` (Playwright E2E)
     - `a11y` (axe-core accessibility)
     - `lighthouse` (performance audit)
   - ✓ Require branches to be up to date before merging
   - ✓ Dismiss stale pull request approvals when new commits are pushed

---

## Running Tests Locally

### Run All Tests
```bash
npm run test
```

### Run Specific Test Suite
```bash
# E2E tests only
npm run test:e2e

# With UI mode for debugging
npx playwright test --ui

# Specific test file
npx playwright test tests/e2e/index.spec.ts

# Specific test by name
npx playwright test -g "should display"

# Run tests against specific browser
npx playwright test --project=firefox
```

### Run Accessibility Checks
```bash
npm run test:a11y
```

### Run Lighthouse Audit
```bash
npm run test:lighthouse
```

### Run Lint Checks
```bash
npm run lint
npm run lint:js
npm run lint:css
npm run validate:html
```

---

## Writing Tests

### Basic Test Structure

```typescript
import { test, expect } from '@playwright/test';

test('should display status page', async ({ page }) => {
  // Arrange: Navigate to page
  await page.goto('/');

  // Act: Interact with element
  const heading = page.locator('h1');

  // Assert: Verify behavior
  await expect(heading).toContainText('System Online');
});
```

### Common Patterns

**Check element visibility:**
```typescript
const element = page.locator('selector');
await expect(element).toBeVisible();
```

**Check text content:**
```typescript
await expect(page.locator('h1')).toContainText('System Online');
```

**Wait for element:**
```typescript
await page.waitForSelector('button.submit');
```

**Test forms:**
```typescript
await page.fill('input[name="email"]', 'test@example.com');
await page.click('button[type="submit"]');
await expect(page.locator('.success')).toBeVisible();
```

**Test keyboard navigation:**
```typescript
await page.keyboard.press('Tab');
await page.keyboard.press('Enter');
```

**Take screenshots:**
```typescript
await page.screenshot({ path: 'screenshot.png' });
```

**Test in multiple browsers:**
```typescript
// Automatically run against chromium, firefox, webkit
// Configure in playwright.config.ts
```

---

## Debugging Tests

### View Playwright Reports

```bash
npx playwright show-report
```

### Enable Debug Mode

```bash
PWDEBUG=1 npx playwright test
```

Or use the inspector:
```bash
npx playwright test --debug
```

### Check Screenshots/Traces

After test failure:
```bash
# View HTML report with screenshots
npx playwright show-report

# View video of failed test
open test-results/test-name-1.webm
```

### Print Debug Info

```typescript
test('debug example', async ({ page }) => {
  await page.goto('/');

  // Log to console
  console.log('Current URL:', page.url());

  // Take screenshot
  await page.screenshot({ path: 'debug.png' });

  // Inspect element
  const element = page.locator('h1');
  console.log('Text:', await element.textContent());
  console.log('Classes:', await element.getAttribute('class'));
});
```

---

## Handling Common Issues

### Issue: "Target page, context or browser has been closed"

**Cause:** Page closed before test completed  
**Solution:** Check for async operations that aren't awaited

```typescript
// ❌ Wrong
page.goto('/');  // Missing await
await expect(page.locator('h1')).toBeVisible();

// ✅ Correct
await page.goto('/');
await expect(page.locator('h1')).toBeVisible();
```

### Issue: Test Timeout

**Cause:** Element not found or action taking too long  
**Solution:** Increase timeout or check selector

```typescript
// Increase timeout for specific test
test('slow operation', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('button')).toBeVisible({ timeout: 10000 });
});

// Or globally in config
use: { navigationTimeout: 10000 }
```

### Issue: Flaky Tests (Intermittent Failures)

**Cause:** Race conditions, timing issues  
**Solution:** Add proper waits

```typescript
// ❌ Flaky - assumes element exists immediately
const count = await page.locator('.item').count();

// ✅ Better - wait for element
await expect(page.locator('.item')).toBeTruthy();
const count = await page.locator('.item').count();

// ✅ Best - wait for specific state
await page.waitForLoadState('networkidle');
const count = await page.locator('.item').count();
```

### Issue: Lighthouse/axe Tests Fail Locally But Pass in CI

**Cause:** Different environment, timing, or dependencies  
**Solution:** Run with exact CI conditions

```bash
# Run with CI environment
CI=true npm run test:e2e
CI=true npm run test:a11y
```

---

## PR Checklist

Before creating a PR, verify:

- [ ] Code passes linting: `npm run lint`
- [ ] E2E tests pass: `npm run test:e2e`
- [ ] Accessibility passes: `npm run test:a11y`
- [ ] Lighthouse scores acceptable: `npm run test:lighthouse`
- [ ] Tests added for new features
- [ ] No console warnings/errors
- [ ] Responsive design tested (mobile + desktop)
- [ ] Keyboard navigation works (Tab key)
- [ ] WCAG 2.1 AA contrast meets standards

---

## Common Configuration Errors

### ESLint Errors

| Error | Solution |
|-------|----------|
| `no-console` | Use `console.warn()` or `console.error()` instead of `log()` |
| `no-unused-vars` | Remove unused variables or prefix with `_` |
| `semi` | Add semicolons to end of statements |
| `quotes` | Use double quotes for strings |

**Fix automatically:**
```bash
npx eslint . --fix
```

### stylelint Errors

| Error | Solution |
|-------|----------|
| `Unknown property` | Check spelling, ensure Tailwind rules are ignored |
| `Unexpected empty statement` | Remove extra semicolons in CSS |

**Fix automatically:**
```bash
npx stylelint . --fix
```

### HTML Validation Errors

| Error | Solution |
|-------|----------|
| `attribute must be lowercase` | Convert attributes to lowercase |
| `empty attribute` | Remove empty attributes or provide values |

---

## Performance Budgets

Expected Lighthouse scores (adjust per repo):

| Metric | Minimum |
|--------|---------|
| Accessibility | 90 |
| Performance | 75 |
| Best Practices | 80 |
| SEO | 85 |

---

## Examples Repository Structure

After setup, your repo should look like:

```
my-app/
├── .github/
│   └── workflows/
│       ├── lint.yml
│       ├── playwright.yml
│       ├── a11y.yml
│       └── lighthouse.yml
├── tests/
│   └── e2e/
│       ├── index.spec.ts
│       └── accessibility.spec.ts
├── .eslintrc.json
├── .stylelintrc.json
├── .htmlvalidate.json
├── playwright.config.ts
├── package.json
├── index.html
└── README.md
```

---

## Getting Help

### Playwright Documentation
- Official docs: https://playwright.dev
- API reference: https://playwright.dev/docs/api/class-test
- Debugging guide: https://playwright.dev/docs/debug

### ESLint
- Rules: https://eslint.org/docs/rules
- Config: https://eslint.org/docs/user-guide/configuring

### Accessibility (axe)
- Tests explained: https://www.deque.com/axe/devtools/
- Best practices: https://www.w3.org/WAI/WCAG21/quickref/

### Lighthouse
- Score guide: https://web.dev/lighthouse/
- Performance budgets: https://web.dev/performance-budget-101/

---

## CI/CD Integration

### GitHub Actions Flow

1. **On PR creation:**
   - Lint workflow runs
   - Playwright E2E tests run
   - axe accessibility scan runs
   - Lighthouse performance audit runs

2. **On CI failure:**
   - PR is marked with failing status
   - Merge button is disabled
   - Artifacts (reports, traces) uploaded

3. **On CI success:**
   - All checks pass
   - PR can be merged (with review approval)
   - Artifacts available for review

### Reviewing CI Results

**View test artifacts:**
1. Go to PR
2. Click "Checks" tab
3. Click workflow name (e.g., "Playwright E2E Tests")
4. Scroll to "Artifacts" section
5. Download report (e.g., `playwright-report.zip`)
6. Extract and open `index.html` in browser

**Fix failing tests:**
```bash
# Pull latest main
git fetch origin
git rebase origin/main

# Run tests locally
npm test

# Fix issues
npm run lint --fix
npm run test:e2e

# Push fixes
git push origin branch-name
```

---

## Best Practices

✅ **Do:**
- Write tests for critical user flows
- Keep tests independent (no shared state)
- Use meaningful test names that describe behavior
- Commit E2E tests alongside feature code
- Test accessibility in every test
- Keep test data minimal and isolated

❌ **Don't:**
- Test implementation details (test behavior instead)
- Use `waitForTimeout()` — wait for specific conditions
- Commit large screenshot/trace files (only in artifacts)
- Ignore test failures — they indicate real issues
- Disable tests instead of fixing them
- Use hardcoded delays

---

## Next Steps

1. ✅ Copy workflow files to `.github/workflows/`
2. ✅ Install dev dependencies with npm
3. ✅ Copy configuration files to repo root
4. ✅ Add test scripts to `package.json`
5. ✅ Create example test in `tests/e2e/`
6. ✅ Run `npm test` locally to verify setup
7. ✅ Push to GitHub and verify CI runs
8. ✅ Merge when all checks pass
9. ✅ Configure branch protection rules
10. ✅ Create test PR to verify blocking on failure

---

**Document Version:** 1.0  
**Last Updated:** 2026-07-13  
**Status:** Active
