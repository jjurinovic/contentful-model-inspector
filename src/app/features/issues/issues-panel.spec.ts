import { TestBed } from '@angular/core/testing';
import { configureApp, loadMessy } from '../../testing/setup-store';
import { IssuesPanel } from './issues-panel';

describe('IssuesPanel', () => {
    async function render(load = true) {
        const store = configureApp([IssuesPanel]);

        if (load) loadMessy(store);
        else store.loadText(JSON.stringify({ contentTypes: [], locales: [] }), 'empty.json');

        const fixture = TestBed.createComponent(IssuesPanel);
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;

        return { store, fixture, el };
    }

    it('groups issues by severity with counts', async () => {
        const { el, store } = await render();
        const headings = [...el.querySelectorAll('.group__head')].map((h) =>
            h.textContent?.replace(/\s+/g, ' ').trim(),
        );
        const counts = store.issueCounts();
        expect(headings).toEqual([`Warning${counts.warning}`, `Info${counts.info}`]);
        expect(el.querySelectorAll('.issue')).toHaveLength(store.issues().length);
    });

    it('shows a success message when there are no issues', async () => {
        const { el } = await render(false);
        expect(el.textContent).toContain('No issues found');
    });

    it('filters by severity with pressed toggle buttons', async () => {
        const { el, fixture } = await render();
        const info = el.querySelector<HTMLButtonElement>('[data-testid="filter-info"]');
        expect(info?.getAttribute('aria-pressed')).toBe('true');
        info?.click();
        await fixture.whenStable();
        expect(info?.getAttribute('aria-pressed')).toBe('false');
        expect(el.querySelector('#group-info')).toBeNull();
        expect(el.querySelector('#group-warning')).not.toBeNull();
    });

    it('selects and focuses the content type of an activated issue', async () => {
        const { el, store, fixture } = await render();
        const activated = vi.fn();
        fixture.componentInstance.issueActivated.subscribe(activated);
        const button = el.querySelector<HTMLButtonElement>(
            '[data-testid="issue-circular-reference:blogArticle:*"]',
        );
        expect(button).not.toBeNull();
        button?.click();
        await fixture.whenStable();
        expect(store.selectedId()).toBe('blogArticle');
        expect(store.focusRequest()?.id).toBe('blogArticle');
        expect(button?.getAttribute('aria-current')).toBe('true');
        expect(activated).toHaveBeenCalledOnce();
    });

    it('expands rule documentation as a disclosure', async () => {
        const { el, fixture } = await render();
        const toggle = el.querySelector<HTMLButtonElement>('.docs-toggle');
        expect(toggle?.getAttribute('aria-expanded')).toBe('false');
        toggle?.click();
        await fixture.whenStable();
        expect(toggle?.getAttribute('aria-expanded')).toBe('true');
        const docs = el.querySelector(
            `#${CSS.escape(toggle?.getAttribute('aria-controls') ?? '')}`,
        );
        expect(docs?.textContent?.length).toBeGreaterThan(50);
    });

    it('lists import warnings from the parser', async () => {
        const { el } = await render();
        const summary = el.querySelector('.warnings summary');
        expect(summary?.textContent).toContain('Import warnings (2)');
    });
});
