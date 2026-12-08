import { TestBed } from '@angular/core/testing';
import { configureApp, loadMessy } from '../../testing/setup-store';
import { DetailsPanel } from './details-panel';

describe('DetailsPanel', () => {
    async function render(selected: string | null) {
        const store = configureApp([DetailsPanel]);
        loadMessy(store);
        store.select(selected);
        const fixture = TestBed.createComponent(DetailsPanel);
        await fixture.whenStable();

        return { store, fixture, el: fixture.nativeElement as HTMLElement };
    }

    it('renders nothing without a selection', async () => {
        const { el } = await render(null);
        expect(el.querySelector('[data-testid="details-panel"]')).toBeNull();
    });

    it('shows fields, types, references and issues of the selected type', async () => {
        const { el } = await render('product');
        expect(el.querySelector('h2')?.textContent).toContain('Product');
        const text = el.textContent ?? '';
        expect(text).toContain('Array<Link<Entry>>');
        expect(text).toContain('related_products');
        expect(text).toContain('Referenced by (2)');
        expect(text).toContain('Inconsistent field ID naming');
    });

    it('flags unrestricted references in the field list', async () => {
        const { el } = await render('internalLink');
        expect(el.textContent).toContain('Any entry type');
    });

    it('navigates to a referenced type with a focus request', async () => {
        const { el, store } = await render('landingPage');
        const link = [...el.querySelectorAll<HTMLButtonElement>('.refs button')].find((b) =>
            b.textContent?.includes('Section'),
        );
        link?.click();
        expect(store.selectedId()).toBe('section');
        expect(store.focusRequest()?.id).toBe('section');
    });

    it('closes with the close button and with Escape', async () => {
        const { el, store, fixture } = await render('product');
        el.querySelector<HTMLButtonElement>('button[aria-label="Close details"]')?.click();
        expect(store.selectedId()).toBeNull();

        store.select('product');
        await fixture.whenStable();
        el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
        expect(store.selectedId()).toBeNull();
    });
});
