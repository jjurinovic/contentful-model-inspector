import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import type { LintSeverity } from '../../core/linter';
import { I18n } from '../i18n/i18n.service';
import { Icon } from './icon';

/** Severity shown with icon + text (never color alone). Optional count. */
@Component({
    selector: 'app-severity-badge',
    imports: [Icon],
    template: `<app-icon [name]="severity()" />
        @if (count() !== null) {
            <span>{{ count() }}</span>
            <span class="visually-hidden">{{ label() }}</span>
        } @else {
            <span [class.visually-hidden]="compact()">{{ label() }}</span>
        }`,
    styles: `
        :host {
            display: inline-flex;
            align-items: center;
            gap: var(--space-1);
            padding: 0 var(--space-2);
            min-height: 1.5rem;
            border-radius: 999px;
            font-size: var(--text-xs);
            font-weight: 600;
            white-space: nowrap;
        }
        :host(.error) {
            color: var(--color-error);
            background: var(--color-error-soft);
        }
        :host(.warning) {
            color: var(--color-warning);
            background: var(--color-warning-soft);
        }
        :host(.info) {
            color: var(--color-info);
            background: var(--color-info-soft);
        }
        app-icon {
            width: 0.875rem;
            height: 0.875rem;
        }
    `,
    host: { '[class]': 'severity()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SeverityBadge {
    private readonly t = inject(I18n).t;

    readonly severity = input.required<LintSeverity>();
    readonly count = input<number | null>(null);
    /** Hide the text visually (still read by screen readers). */
    readonly compact = input(false);

    protected readonly label = computed(() => this.t(`severity.${this.severity()}`));
}
