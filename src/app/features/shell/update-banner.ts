import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { SwUpdate, type VersionReadyEvent } from '@angular/service-worker';
import { filter, map } from 'rxjs';
import { I18n } from '../../shared/i18n/i18n.service';

/** Offers a reload once the service worker has downloaded a new app version. */
@Component({
    selector: 'app-update-banner',
    template: `
        @if (ready()) {
            <div class="banner" role="status">
                <span>{{ t('pwa.updateReady') }}</span>
                <button type="button" class="btn btn--primary" (click)="reload()">
                    {{ t('pwa.reload') }}
                </button>
            </div>
        }
    `,
    styles: `
        .banner {
            position: fixed;
            inset-inline: var(--space-4);
            bottom: var(--space-4);
            z-index: 50;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: var(--space-3);
            max-width: 28rem;
            margin-inline: auto;
            padding: var(--space-3) var(--space-4);
            border: 1px solid var(--color-border);
            border-radius: var(--radius-lg);
            background: var(--color-surface-raised);
            box-shadow: var(--shadow-md);
            font-size: var(--text-sm);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class UpdateBanner {
    private readonly updates = inject(SwUpdate);

    protected readonly t = inject(I18n).t;

    protected readonly ready = toSignal(
        this.updates.versionUpdates.pipe(
            filter((e): e is VersionReadyEvent => e.type === 'VERSION_READY'),
            map(() => true),
        ),
        { initialValue: false },
    );

    protected reload(): void {
        document.location.reload();
    }
}
