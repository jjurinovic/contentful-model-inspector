import { ChangeDetectionStrategy, Component, ElementRef, inject, model } from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon, type IconName } from '../../shared/ui/icon';

export type ViewMode = 'graph' | 'list';

const VIEWS: readonly { id: ViewMode; icon: IconName }[] = [
    { id: 'graph', icon: 'graph' },
    { id: 'list', icon: 'list' },
];

/** WAI-ARIA tabs with automatic activation and arrow-key navigation. */
@Component({
    selector: 'app-view-tabs',
    imports: [Icon],
    template: `
        <div role="tablist" [attr.aria-label]="t('view.tabs')">
            @for (view of views; track view.id) {
                <button
                    type="button"
                    role="tab"
                    class="tab"
                    [id]="'tab-' + view.id"
                    [attr.aria-selected]="value() === view.id"
                    [attr.aria-controls]="'panel-' + view.id"
                    [tabIndex]="value() === view.id ? 0 : -1"
                    (click)="value.set(view.id)"
                    (keydown)="onKeydown($event)"
                >
                    <app-icon [name]="view.icon" />
                    {{ t(view.id === 'graph' ? 'view.graph' : 'view.list') }}
                </button>
            }
        </div>
    `,
    styles: `
        [role='tablist'] {
            display: inline-flex;
            padding: 2px;
            gap: 2px;
            border: 1px solid var(--color-border-strong);
            border-radius: var(--radius-md);
            background: var(--color-surface);
        }
        .tab {
            display: inline-flex;
            align-items: center;
            gap: var(--space-2);
            min-height: 2rem;
            padding: 0 var(--space-3);
            border: 0;
            border-radius: calc(var(--radius-md) - 2px);
            background: transparent;
            font-size: var(--text-sm);
            font-weight: 500;
            cursor: pointer;
            color: var(--color-text-muted);
        }
        .tab[aria-selected='true'] {
            background: var(--color-surface-raised);
            color: var(--color-text);
            box-shadow: 0 0 0 1px var(--color-border-strong);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ViewTabs {
    readonly value = model<ViewMode>('graph');

    protected readonly views = VIEWS;
    protected readonly t = inject(I18n).t;
    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    protected onKeydown(event: KeyboardEvent): void {
        const index = VIEWS.findIndex((v) => v.id === this.value());
        let next: number;

        if (event.key === 'ArrowRight') next = (index + 1) % VIEWS.length;
        else if (event.key === 'ArrowLeft') next = (index - 1 + VIEWS.length) % VIEWS.length;
        else if (event.key === 'Home') next = 0;
        else if (event.key === 'End') next = VIEWS.length - 1;
        else return;

        event.preventDefault();
        const view = VIEWS[next];

        if (!view) return;

        this.value.set(view.id);
        this.host.querySelector<HTMLElement>(`#tab-${view.id}`)?.focus();
    }
}
