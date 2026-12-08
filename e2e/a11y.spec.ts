import AxeBuilder from '@axe-core/playwright';
import { expect, test, type Page } from '@playwright/test';

async function expectNoViolations(page: Page) {
    const results = await new AxeBuilder({ page })
        .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
        .analyze();
    const summary = results.violations.map(
        (v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`,
    );
    expect(summary).toEqual([]);
}

for (const colorScheme of ['light', 'dark'] as const) {
    test.describe(`accessibility (${colorScheme})`, () => {
        test.use({ colorScheme });

        test('import screen', async ({ page }) => {
            await page.goto('/');
            await expectNoViolations(page);
        });

        test('graph view with details', async ({ page }) => {
            await page.goto('/');
            await page.getByTestId('example-messy').click();
            await page.getByTestId('issue-circular-reference:blogArticle:*').click();
            await expect(page.getByTestId('details-panel')).toBeVisible();
            await expectNoViolations(page);
        });

        test('list view', async ({ page }) => {
            await page.goto('/');
            await page.getByTestId('example-messy').click();
            await page.getByRole('tab', { name: 'List' }).click();
            await expectNoViolations(page);
        });

        test('settings dialog', async ({ page }) => {
            await page.goto('/');
            await page.getByTestId('example-messy').click();
            await page.getByTestId('open-settings').click();
            await expect(page.getByRole('dialog')).toBeVisible();
            await expectNoViolations(page);
        });
    });
}
