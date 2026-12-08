import { TestBed } from '@angular/core/testing';
import { configureApp, loadMessy } from '../../testing/setup-store';
import { TypeList } from './type-list';

describe('TypeList', () => {
    async function render() {
        const store = configureApp([TypeList]);
        loadMessy(store);
        const fixture = TestBed.createComponent(TypeList);
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        const ids = () =>
            [...el.querySelectorAll('tbody tr[data-type-id]')].map((r) =>
                r.getAttribute('data-type-id'),
            );
        const header = (label: string) =>
            [...el.querySelectorAll('thead th')].find((th) =>
                th.textContent?.includes(label),
            ) as HTMLElement;

        return { store, fixture, el, ids, header };
    }

    it('renders one row per content type sorted by name', async () => {
        const { ids, el } = await render();
        expect(ids()).toHaveLength(13);
        expect(ids()[0]).toBe('authorProfile');
        expect(el.textContent).toContain('Showing 13 of 13 content types');
    });

    it('sorts by a column and exposes aria-sort', async () => {
        const { fixture, ids, header } = await render();
        const fields = header('Fields');
        expect(fields.getAttribute('aria-sort')).toBe('none');
        fields.querySelector('button')?.click();
        await fixture.whenStable();
        expect(fields.getAttribute('aria-sort')).toBe('descending');
        expect(ids()[0]).toBe('productSpecSheet');

        fields.querySelector('button')?.click();
        await fixture.whenStable();
        expect(fields.getAttribute('aria-sort')).toBe('ascending');
        expect(header('Content type').getAttribute('aria-sort')).toBe('none');
    });

    it('filters by the store search term and the issues checkbox', async () => {
        const { store, fixture, ids, el } = await render();
        store.setSearch('product');
        await fixture.whenStable();
        expect(ids()).toEqual([
            'product',
            'productCard',
            'productCategory',
            'productGrid',
            'productSpecSheet',
        ]);

        const checkbox = el.querySelector<HTMLInputElement>('input[type="checkbox"]');
        checkbox?.click();
        await fixture.whenStable();
        expect(ids()).not.toContain('productCard');

        store.setSearch('nothing-matches');
        await fixture.whenStable();
        expect(el.textContent).toContain('No content types match');
    });

    it('selects a type from its name button and toggles it off again', async () => {
        const { store, fixture, el } = await render();
        const button = el.querySelector<HTMLButtonElement>('tr[data-type-id="product"] th button');
        button?.click();
        await fixture.whenStable();
        expect(store.selectedId()).toBe('product');
        expect(button?.getAttribute('aria-pressed')).toBe('true');
        button?.click();
        expect(store.selectedId()).toBeNull();
    });

    it('navigates to a referenced type via its chip', async () => {
        const { store, el } = await render();
        const chip = [
            ...el.querySelectorAll<HTMLButtonElement>('tr[data-type-id="landingPage"] .chip'),
        ].find((b) => b.textContent?.trim() === 'Section');
        chip?.click();
        expect(store.selectedId()).toBe('section');
    });
});
