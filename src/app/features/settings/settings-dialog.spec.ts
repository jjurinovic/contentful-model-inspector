import { TestBed } from '@angular/core/testing';
import { DEFAULT_LINT_SETTINGS } from '../../core/linter';
import { configureApp, loadMessy } from '../../testing/setup-store';
import { SettingsDialog } from './settings-dialog';

describe('SettingsDialog', () => {
    beforeAll(() => {
        // jsdom does not implement modal dialogs.
        HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
            this.open = true;
        };
        HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
            this.open = false;
        };
    });

    async function render() {
        const store = configureApp([SettingsDialog]);
        loadMessy(store);
        const fixture = TestBed.createComponent(SettingsDialog);
        await fixture.whenStable();
        fixture.componentInstance.open();
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;

        return { store, fixture, el, dialog: el.querySelector('dialog') as HTMLDialogElement };
    }

    it('opens as a labelled dialog showing current settings', async () => {
        const { dialog } = await render();
        expect(dialog.open).toBe(true);
        expect(dialog.getAttribute('aria-labelledby')).toBe('settings-title');
        expect(dialog.querySelector<HTMLInputElement>('#max-depth')?.value).toBe(
            String(DEFAULT_LINT_SETTINGS.maxReferenceDepth),
        );
        expect(dialog.querySelectorAll('.rules input[type="checkbox"]')).toHaveLength(9);
    });

    it('updates thresholds live and re-syncs clamped values on blur', async () => {
        const { dialog, store } = await render();
        const input = dialog.querySelector<HTMLInputElement>('#max-fields');

        if (!input) throw new Error('no input');

        input.value = '99';
        input.dispatchEvent(new Event('input'));
        expect(store.settings().maxFieldCount).toBe(50);
        input.dispatchEvent(new Event('blur'));
        expect(input.value).toBe('50');
    });

    it('disables and re-enables a rule, changing the issues', async () => {
        const { dialog, store, fixture } = await render();
        const before = store.issues().length;
        const checkbox = dialog.querySelector<HTMLInputElement>(
            '[aria-describedby="rule-docs-field-id-naming"]',
        );
        checkbox?.click();
        await fixture.whenStable();
        expect(store.settings().disabledRules).toEqual(['field-id-naming']);
        expect(store.issues().length).toBeLessThan(before);
        checkbox?.click();
        expect(store.issues().length).toBe(before);
    });

    it('parses top-level patterns and resets to defaults', async () => {
        const { dialog, store } = await render();
        const textarea = dialog.querySelector<HTMLTextAreaElement>('#top-level');

        if (!textarea) throw new Error('no textarea');

        textarea.value = 'promo, banner\nfooter';
        textarea.dispatchEvent(new Event('change'));
        expect(store.settings().topLevelPatterns).toEqual(['promo', 'banner', 'footer']);

        [...dialog.querySelectorAll('button')]
            .find((b) => b.textContent?.includes('Reset'))
            ?.click();
        expect(store.settings()).toEqual(DEFAULT_LINT_SETTINGS);
    });

    it('closes via the done button', async () => {
        const { dialog } = await render();
        [...dialog.querySelectorAll('button')]
            .find((b) => b.textContent?.includes('Done'))
            ?.click();
        expect(dialog.open).toBe(false);
    });
});
