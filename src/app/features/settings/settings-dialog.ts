import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    type ElementRef,
    inject,
    viewChild,
} from '@angular/core';
import { LINT_RULES, LINT_SETTINGS_LIMITS } from '../../core/linter';
import { DomainMessages } from '../../shared/i18n/domain-messages';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import { ModelStore } from '../../state/model.store';

/**
 * Lint settings in a native modal <dialog> (focus trap, Escape and inert
 * background for free). Changes apply immediately and are persisted by the store.
 */
@Component({
    selector: 'app-settings-dialog',
    imports: [Icon, SeverityBadge],
    templateUrl: './settings-dialog.html',
    styleUrl: './settings-dialog.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsDialog {
    protected readonly store = inject(ModelStore);
    protected readonly messages = inject(DomainMessages);

    protected readonly t = inject(I18n).t;
    protected readonly rules = LINT_RULES;
    protected readonly limits = LINT_SETTINGS_LIMITS;

    private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');

    protected readonly disabled = computed(() => new Set(this.store.settings().disabledRules));
    protected readonly patterns = computed(() => this.store.settings().topLevelPatterns.join(', '));

    constructor() {
        // Clicking the backdrop targets the <dialog> itself; close in that case.
        // (Keyboard users close with Escape, handled natively.)
        afterNextRender(() => {
            const dialog = this.dialog().nativeElement;
            dialog.addEventListener('click', (event) => {
                if (event.target === dialog) this.close();
            });
        });
    }

    open(): void {
        const dialog = this.dialog().nativeElement;

        if (!dialog.open) dialog.showModal();
    }

    close(): void {
        this.dialog().nativeElement.close();
    }

    protected setNumber(key: 'maxReferenceDepth' | 'maxFieldCount', input: HTMLInputElement): void {
        const value = input.valueAsNumber;

        if (!Number.isFinite(value)) return;

        this.store.updateSettings(
            key === 'maxReferenceDepth' ? { maxReferenceDepth: value } : { maxFieldCount: value },
        );
    }

    /** Re-sync the field with the (possibly clamped) stored value when the user leaves it. */
    protected syncNumber(
        key: 'maxReferenceDepth' | 'maxFieldCount',
        input: HTMLInputElement,
    ): void {
        input.value = String(this.store.settings()[key]);
    }

    protected setPatterns(input: HTMLTextAreaElement): void {
        this.store.updateSettings({ topLevelPatterns: input.value.split(/[,\n]/) });
    }

    protected toggleRule(ruleId: string, enabled: boolean): void {
        const current = this.store.settings().disabledRules;
        this.store.updateSettings({
            disabledRules: enabled ? current.filter((id) => id !== ruleId) : [...current, ruleId],
        });
    }
}
