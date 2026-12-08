import { DOCUMENT } from '@angular/common';
import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { KEY_VALUE_STORAGE } from '../storage/key-value-storage';
import { DICTIONARIES, type AppLocale, type MessageKey, type MessageParams } from './messages';

export const LOCALE_STORAGE_KEY = 'cmi.locale';
export const SUPPORTED_LOCALES: readonly AppLocale[] = ['en', 'de'];

function isAppLocale(value: unknown): value is AppLocale {
    return typeof value === 'string' && (SUPPORTED_LOCALES as readonly string[]).includes(value);
}

/** Replaces `{name}` placeholders. Unknown placeholders are left as is. */
export function interpolate(template: string, params: MessageParams = {}): string {
    return template.replace(/\{(\w+)\}/g, (match, name: string) => {
        const value = params[name];

        return value === undefined ? match : String(value);
    });
}

/**
 * Lightweight runtime i18n built on signals. `t()` reads the `locale` signal,
 * so templates calling it re-render automatically when the language changes.
 */
@Injectable({ providedIn: 'root' })
export class I18n {
    private readonly storage = inject(KEY_VALUE_STORAGE);
    private readonly document = inject(DOCUMENT);

    private readonly _locale = signal<AppLocale>(this.initialLocale());

    readonly locale = this._locale.asReadonly();

    private readonly dictionary = computed(() => DICTIONARIES[this._locale()]);

    constructor() {
        effect(() => {
            const locale = this._locale();
            this.document.documentElement.lang = locale;
            this.storage.set(LOCALE_STORAGE_KEY, locale);
        });
    }

    setLocale(locale: AppLocale): void {
        this._locale.set(locale);
    }

    /** Translates a key. Arrow function so it can be passed around unbound. */
    readonly t = (key: MessageKey, params?: MessageParams): string =>
        interpolate(this.dictionary()[key], params);

    /** Picks `<key>.one` or `<key>.other` using the locale's plural rules. */
    readonly plural = (key: PluralBase, count: number, params: MessageParams = {}): string => {
        const form = new Intl.PluralRules(this._locale()).select(count) === 'one' ? 'one' : 'other';

        return this.t(`${key}.${form}`, { count, ...params });
    };

    private initialLocale(): AppLocale {
        const stored = this.storage.get(LOCALE_STORAGE_KEY);

        if (isAppLocale(stored)) return stored;

        const browser = this.document.defaultView?.navigator.language.slice(0, 2);

        return isAppLocale(browser) ? browser : 'en';
    }
}

/** Keys that have `.one` / `.other` variants, without the suffix. */
export type PluralBase = {
    [K in MessageKey]: K extends `${infer Base}.one`
        ? `${Base}.other` extends MessageKey
            ? Base
            : never
        : never;
}[MessageKey];
