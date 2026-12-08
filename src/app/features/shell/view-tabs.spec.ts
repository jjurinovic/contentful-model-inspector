import { TestBed } from '@angular/core/testing';
import { configureApp } from '../../testing/setup-store';
import { ViewTabs } from './view-tabs';

describe('ViewTabs', () => {
    async function render() {
        configureApp([ViewTabs]);
        const fixture = TestBed.createComponent(ViewTabs);
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        const tabs = () => [...el.querySelectorAll<HTMLButtonElement>('[role="tab"]')];

        return { fixture, el, tabs };
    }

    it('renders tabs with roving tabindex and aria-selected', async () => {
        const { tabs } = await render();
        expect(
            tabs().map((t) => [t.textContent?.trim(), t.getAttribute('aria-selected'), t.tabIndex]),
        ).toEqual([
            ['Graph', 'true', 0],
            ['List', 'false', -1],
        ]);
    });

    it('switches with arrow keys and moves focus', async () => {
        const { fixture, tabs } = await render();
        tabs()[0]?.focus();
        tabs()[0]?.dispatchEvent(
            new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }),
        );
        await fixture.whenStable();
        expect(fixture.componentInstance.value()).toBe('list');
        expect(document.activeElement).toBe(tabs()[1]);

        tabs()[1]?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
        expect(fixture.componentInstance.value()).toBe('graph');
    });

    it('switches on click', async () => {
        const { fixture, tabs } = await render();
        tabs()[1]?.click();
        expect(fixture.componentInstance.value()).toBe('list');
    });
});
