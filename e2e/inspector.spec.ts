import { expect, test } from '@playwright/test';

test.describe('inspect a model', () => {
    test('load example, see graph, click an issue, node is focused', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('example-messy').click();

        const canvas = page.getByTestId('graph-canvas');
        await expect(canvas).toBeVisible();
        await expect(canvas).toHaveAttribute('aria-label', 'Reference graph of 13 content types');
        await expect(page.locator('#issues-heading')).toContainText('Issues (61)');

        await page.getByTestId('issue-circular-reference:blogArticle:*').click();

        const details = page.getByTestId('details-panel');
        await expect(details.getByRole('heading', { level: 2 })).toHaveText('Blog article');
        await expect(page.getByTestId('graph-announcement')).toHaveText(/Blog article selected/);
        await expect(page.getByTestId('issue-circular-reference:blogArticle:*')).toHaveAttribute(
            'aria-current',
            'true',
        );

        // The node is selected and centred in the Cytoscape viewport.
        await expect
            .poll(() =>
                page.evaluate(() => {
                    const el = document.querySelector('app-cytoscape-graph') as HTMLElement & {
                        _cyreg?: {
                            cy?: {
                                $id(id: string): {
                                    selected(): boolean;
                                    renderedPosition(): { x: number; y: number };
                                };
                                width(): number;
                                height(): number;
                            };
                        };
                    };
                    const cy = el._cyreg?.cy;
                    const node = cy?.$id('blogArticle');

                    if (!cy || !node) return null;

                    const p = node.renderedPosition();

                    return {
                        selected: node.selected(),
                        dx: Math.round(Math.abs(p.x - cy.width() / 2)),
                        dy: Math.round(Math.abs(p.y - cy.height() / 2)),
                    };
                }),
            )
            .toEqual({ selected: true, dx: 0, dy: 0 });
    });

    test('list view is a full alternative to the graph', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('example-clean').click();
        await page.getByRole('tab', { name: 'List' }).click();

        const rows = page.locator('tbody tr[data-type-id]');
        await expect(rows).toHaveCount(11);
        await page.getByRole('columnheader', { name: 'Fields' }).getByRole('button').click();
        await expect(page.getByRole('columnheader', { name: 'Fields' })).toHaveAttribute(
            'aria-sort',
            'descending',
        );

        await page.getByRole('searchbox', { name: 'Filter content types' }).fill('art');
        await expect(rows).toHaveCount(2);
        await page.getByRole('button', { name: 'Article article', exact: true }).click();
        await expect(
            page.getByTestId('details-panel').getByRole('heading', { level: 2 }),
        ).toHaveText('Article');
    });

    test('works with the keyboard only', async ({ page }) => {
        await page.goto('/');
        await page.keyboard.press('Tab');
        await expect(page.getByRole('link', { name: 'Skip to main content' })).toBeFocused();

        await page.getByTestId('example-messy').focus();
        await page.keyboard.press('Enter');
        await page.getByTestId('graph-canvas').focus();
        await page.keyboard.press('ArrowRight');
        await expect(page.getByTestId('graph-announcement')).toHaveText(/Landing page selected/);
        await page.keyboard.press('Escape');
        await expect(page.getByTestId('details-panel')).toHaveCount(0);
    });

    test('switches language and remembers it', async ({ page }) => {
        await page.goto('/');
        await page.getByTestId('language').selectOption('de');
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            'Content-Modell untersuchen',
        );
        await expect(page.locator('html')).toHaveAttribute('lang', 'de');
        await page.reload();
        await expect(page.getByRole('heading', { level: 1 })).toHaveText(
            'Content-Modell untersuchen',
        );
    });

    test('shows parser errors for an invalid file', async ({ page }) => {
        await page.goto('/');
        await page
            .locator('input[type="file"]')
            .first()
            .setInputFiles({
                name: 'broken.json',
                mimeType: 'application/json',
                buffer: Buffer.from('{"contentTypes": [{"fields": []}]}'),
            });
        const alert = page.getByRole('alert');
        await expect(alert).toContainText('Could not import broken.json');
        await expect(alert).toContainText('contentTypes[0].sys.id');
    });
});
