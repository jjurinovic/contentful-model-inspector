import {
    ChangeDetectionStrategy,
    Component,
    ElementRef,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { ReportExportService, type ReportFormat } from './report-export.service';

/** Menu button (WAI-ARIA menu pattern) offering the report downloads. */
@Component({
    selector: 'app-export-menu',
    imports: [Icon],
    template: `
        <button
            #trigger
            type="button"
            class="btn"
            aria-haspopup="menu"
            aria-controls="export-menu"
            data-testid="export-menu"
            [attr.aria-expanded]="open()"
            (click)="toggle()"
            (keydown.arrowDown)="openAndFocus($event)"
        >
            <app-icon name="download" />
            <span class="label">{{ t('export.report') }}</span>
            <app-icon name="chevronDown" />
        </button>
        @if (open()) {
            <ul id="export-menu" class="menu" role="menu" [attr.aria-label]="t('export.report')">
                @for (item of items; track item.format) {
                    <li role="none">
                        <button
                            type="button"
                            role="menuitem"
                            tabindex="-1"
                            [attr.data-testid]="'export-' + item.format"
                            (click)="choose(item.format)"
                            (keydown)="onMenuKeydown($event)"
                        >
                            {{ t(item.label) }}
                        </button>
                    </li>
                }
            </ul>
        }
    `,
    styles: `
        :host {
            position: relative;
            display: inline-block;
        }
        .menu {
            position: absolute;
            inset-inline-end: 0;
            top: calc(100% + var(--space-1));
            z-index: 30;
            min-width: 14rem;
            margin: 0;
            padding: var(--space-1);
            list-style: none;
            border: 1px solid var(--color-border);
            border-radius: var(--radius-md);
            background: var(--color-surface-raised);
            box-shadow: var(--shadow-md);
        }
        [role='menuitem'] {
            display: block;
            width: 100%;
            padding: var(--space-2) var(--space-3);
            border: 0;
            border-radius: var(--radius-sm);
            background: none;
            text-align: start;
            font-size: var(--text-sm);
            cursor: pointer;
        }
        [role='menuitem']:hover,
        [role='menuitem']:focus-visible {
            background: var(--color-accent-soft);
        }
        @media (max-width: 40rem) {
            .label {
                position: absolute;
                width: 1px;
                height: 1px;
                overflow: hidden;
                clip-path: inset(50%);
            }
        }
    `,
    host: { '(document:click)': 'onDocumentClick($event)' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ExportMenu {
    private readonly exporter = inject(ReportExportService);

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    private readonly trigger = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');

    protected readonly t = inject(I18n).t;

    protected readonly open = signal(false);

    protected readonly items = [
        { format: 'markdown', label: 'export.markdown' },
        { format: 'json', label: 'export.json' },
    ] as const;

    protected toggle(): void {
        this.open.update((o) => !o);

        if (this.open()) this.focusItem(0);
    }

    protected openAndFocus(event: Event): void {
        event.preventDefault();
        this.open.set(true);
        this.focusItem(0);
    }

    protected choose(format: ReportFormat): void {
        this.exporter.download(format);
        this.close();
    }

    protected onMenuKeydown(event: KeyboardEvent): void {
        const items = this.menuItems();
        const index = items.indexOf(document.activeElement as HTMLElement);

        if (event.key === 'ArrowDown') this.focusItem((index + 1) % items.length);
        else if (event.key === 'ArrowUp') this.focusItem((index - 1 + items.length) % items.length);
        else if (event.key === 'Home') this.focusItem(0);
        else if (event.key === 'End') this.focusItem(items.length - 1);
        else if (event.key === 'Escape' || event.key === 'Tab') {
            this.close(event.key === 'Escape');

            if (event.key === 'Tab') return;
        } else return;

        event.preventDefault();
    }

    protected onDocumentClick(event: MouseEvent): void {
        if (this.open() && !this.host.contains(event.target as Node)) this.open.set(false);
    }

    private close(refocus = true): void {
        this.open.set(false);

        if (refocus) this.trigger().nativeElement.focus();
    }

    private menuItems(): HTMLElement[] {
        return [...this.host.querySelectorAll<HTMLElement>('[role="menuitem"]')];
    }

    private focusItem(index: number): void {
        // The menu renders on the next change detection pass.
        setTimeout(() => {
            if (this.open()) this.menuItems()[index]?.focus();
        });
    }
}
