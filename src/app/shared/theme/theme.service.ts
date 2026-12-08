import { DOCUMENT } from '@angular/common';
import { computed, DestroyRef, effect, inject, Injectable, signal } from '@angular/core';
import { KEY_VALUE_STORAGE } from '../storage/key-value-storage';

export type ThemePreference = 'system' | 'light' | 'dark';
export type ResolvedTheme = 'light' | 'dark';

export const THEME_STORAGE_KEY = 'cmi.theme';
const PREFERENCES: readonly ThemePreference[] = ['system', 'light', 'dark'];

/**
 * Light/dark theme with a "system" default. Sets `data-theme` on <html>;
 * all colors are CSS custom properties keyed off that attribute.
 */
@Injectable({ providedIn: 'root' })
export class ThemeService {
    private readonly storage = inject(KEY_VALUE_STORAGE);
    private readonly document = inject(DOCUMENT);

    private readonly media = this.document.defaultView?.matchMedia?.(
        '(prefers-color-scheme: dark)',
    );

    private readonly _preference = signal<ThemePreference>(this.initialPreference());
    private readonly systemDark = signal(this.media?.matches ?? false);

    readonly preference = this._preference.asReadonly();

    readonly resolved = computed<ResolvedTheme>(() => {
        const pref = this._preference();

        if (pref !== 'system') return pref;

        return this.systemDark() ? 'dark' : 'light';
    });

    constructor() {
        const onChange = (e: MediaQueryListEvent) => this.systemDark.set(e.matches);
        this.media?.addEventListener('change', onChange);
        inject(DestroyRef).onDestroy(() => this.media?.removeEventListener('change', onChange));

        effect(() => {
            const root = this.document.documentElement;
            root.dataset['theme'] = this.resolved();
            root.style.colorScheme = this.resolved();
            this.storage.set(THEME_STORAGE_KEY, this._preference());
        });
    }

    setPreference(preference: ThemePreference): void {
        this._preference.set(preference);
    }

    /** Cycles system → light → dark → system. */
    cycle(): void {
        const next =
            PREFERENCES[(PREFERENCES.indexOf(this._preference()) + 1) % PREFERENCES.length];
        this._preference.set(next ?? 'system');
    }

    private initialPreference(): ThemePreference {
        const stored = this.storage.get(THEME_STORAGE_KEY);

        return PREFERENCES.find((p) => p === stored) ?? 'system';
    }
}
