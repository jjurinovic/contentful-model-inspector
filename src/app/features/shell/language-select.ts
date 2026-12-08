import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n, SUPPORTED_LOCALES } from '../../shared/i18n/i18n.service';
import type { AppLocale } from '../../shared/i18n/messages';
import { Icon } from '../../shared/ui/icon';

@Component({
    selector: 'app-language-select',
    imports: [Icon],
    template: `
        <label class="visually-hidden" for="language">{{ t('header.language') }}</label>
        <app-icon name="globe" class="icon" />
        <select
            #select
            id="language"
            data-testid="language"
            [value]="i18n.locale()"
            (change)="change(select.value)"
        >
            @for (locale of locales; track locale) {
                <option [value]="locale" [attr.lang]="locale" [selected]="locale === i18n.locale()">
                    {{ label(locale) }}
                </option>
            }
        </select>
    `,
    styles: `
        :host {
            position: relative;
            display: inline-flex;
            align-items: center;
        }
        .icon {
            position: absolute;
            inset-inline-start: var(--space-2);
            pointer-events: none;
            color: var(--color-text-muted);
        }
        select {
            appearance: none;
            min-height: 2.25rem;
            padding: 0 var(--space-3) 0 calc(var(--space-2) * 2 + 1.125rem);
            border: 1px solid transparent;
            border-radius: var(--radius-md);
            background: transparent;
            font-size: var(--text-sm);
            cursor: pointer;
        }
        select:hover {
            background: var(--color-surface);
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LanguageSelect {
    protected readonly i18n = inject(I18n);

    protected readonly t = this.i18n.t;
    protected readonly locales = SUPPORTED_LOCALES;

    protected label(locale: AppLocale): string {
        return this.t(`header.language.${locale}`);
    }

    protected change(value: string): void {
        const locale = SUPPORTED_LOCALES.find((l): l is AppLocale => l === value);

        if (locale) this.i18n.setLocale(locale);
    }
}
