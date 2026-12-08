import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { DomainMessages } from '../../shared/i18n/domain-messages';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { ImportService } from './import.service';

@Component({
    selector: 'app-import-errors',
    imports: [Icon],
    template: `
        @if (importer.errors().length > 0) {
            <div class="alert" role="alert">
                <div class="alert__head">
                    <app-icon name="error" />
                    <h2>
                        {{ t('import.errors.heading', { file: importer.failedFileName() ?? '' }) }}
                    </h2>
                    <button
                        type="button"
                        class="btn btn--ghost btn--icon"
                        [attr.aria-label]="t('import.errors.dismiss')"
                        (click)="importer.dismissErrors()"
                    >
                        <app-icon name="close" />
                    </button>
                </div>
                <ul>
                    @for (error of importer.errors(); track $index) {
                        <li>
                            {{ messages.importError(error) }}
                            @if (error.kind === 'parse' && error.issue.path) {
                                <code class="path">{{ error.issue.path }}</code>
                            }
                        </li>
                    }
                </ul>
            </div>
        }
    `,
    styles: `
        .alert {
            border: 1px solid var(--color-error);
            background: var(--color-error-soft);
            border-radius: var(--radius-md);
            padding: var(--space-3) var(--space-4);
            text-align: start;
        }
        .alert__head {
            display: flex;
            align-items: center;
            gap: var(--space-2);
            color: var(--color-error);
            h2 {
                font-size: var(--text-md);
                flex: 1;
                overflow-wrap: anywhere;
            }
        }
        ul {
            margin: var(--space-2) 0 0;
            padding-inline-start: var(--space-5);
            max-height: 14rem;
            overflow: auto;
        }
        li + li {
            margin-top: var(--space-1);
        }
        .path {
            display: inline-block;
            margin-inline-start: var(--space-2);
            color: var(--color-text-muted);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportErrors {
    protected readonly importer = inject(ImportService);
    protected readonly messages = inject(DomainMessages);

    protected readonly t = inject(I18n).t;
}
