import { TestBed } from '@angular/core/testing';
import { configureApp, loadMessy } from '../../testing/setup-store';
import { ExportMenu } from './export-menu';

describe('ExportMenu', () => {
    let downloads: { name: string; blob: Blob }[];

    beforeEach(() => {
        downloads = [];
        const blobs = new Map<string, Blob>();
        vi.spyOn(URL, 'createObjectURL').mockImplementation((b) => {
            const url = `blob:${blobs.size}`;
            blobs.set(url, b as Blob);

            return url;
        });
        vi.spyOn(URL, 'revokeObjectURL').mockImplementation(() => undefined);
        vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(function (
            this: HTMLAnchorElement,
        ) {
            downloads.push({ name: this.download, blob: blobs.get(this.href) as Blob });
        });
    });
    afterEach(() => vi.restoreAllMocks());

    async function render() {
        const store = configureApp([ExportMenu]);
        loadMessy(store);
        const fixture = TestBed.createComponent(ExportMenu);
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        const trigger = el.querySelector<HTMLButtonElement>('[data-testid="export-menu"]');

        return { fixture, el, trigger };
    }

    it('toggles a menu with aria-expanded', async () => {
        const { fixture, el, trigger } = await render();
        expect(trigger?.getAttribute('aria-expanded')).toBe('false');
        trigger?.click();
        await fixture.whenStable();
        expect(trigger?.getAttribute('aria-expanded')).toBe('true');
        expect(el.querySelectorAll('[role="menuitem"]')).toHaveLength(2);
    });

    it('downloads the Markdown report', async () => {
        const { fixture, el, trigger } = await render();
        trigger?.click();
        await fixture.whenStable();
        el.querySelector<HTMLButtonElement>('[data-testid="export-markdown"]')?.click();
        await fixture.whenStable();
        expect(downloads.map((d) => d.name)).toEqual(['messy-model-lint-report.md']);
        expect(await downloads[0]?.blob.text()).toContain('# Content model lint report');
        expect(el.querySelector('[role="menu"]')).toBeNull();
    });

    it('downloads the JSON report', async () => {
        const { fixture, el, trigger } = await render();
        trigger?.click();
        await fixture.whenStable();
        el.querySelector<HTMLButtonElement>('[data-testid="export-json"]')?.click();
        const report = JSON.parse((await downloads[0]?.blob.text()) ?? '{}');
        expect(downloads[0]?.name).toBe('messy-model-lint-report.json');
        expect(report.source.fileName).toBe('messy-model.json');
        expect(report.issues.length).toBeGreaterThan(0);
    });

    it('moves focus into the menu, closes on Escape and returns focus to the trigger', async () => {
        const { fixture, el, trigger } = await render();
        trigger?.click();
        await fixture.whenStable();
        await vi.waitFor(() =>
            expect(document.activeElement?.getAttribute('role')).toBe('menuitem'),
        );
        el.querySelector('[role="menuitem"]')?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
        );
        await fixture.whenStable();
        expect(el.querySelector('[role="menu"]')).toBeNull();
        expect(document.activeElement).toBe(trigger);
    });
});
