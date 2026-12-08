import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../storage/key-value-storage';
import { THEME_STORAGE_KEY, ThemeService } from './theme.service';

describe('ThemeService', () => {
    function setup(stored?: string) {
        const storage = new MemoryStorage();

        if (stored) storage.set(THEME_STORAGE_KEY, stored);

        TestBed.configureTestingModule({
            providers: [{ provide: KEY_VALUE_STORAGE, useValue: storage }],
        });

        return { theme: TestBed.inject(ThemeService), storage, doc: TestBed.inject(DOCUMENT) };
    }

    it('defaults to system preference', () => {
        const { theme } = setup();
        expect(theme.preference()).toBe('system');
        expect(['light', 'dark']).toContain(theme.resolved());
    });

    it('applies an explicit preference to the document and persists it', () => {
        const { theme, storage, doc } = setup('dark');
        TestBed.tick();
        expect(doc.documentElement.dataset['theme']).toBe('dark');
        theme.setPreference('light');
        TestBed.tick();
        expect(doc.documentElement.dataset['theme']).toBe('light');
        expect(storage.get(THEME_STORAGE_KEY)).toBe('light');
    });

    it('cycles system → light → dark → system', () => {
        const { theme } = setup();
        const seen = [theme.preference()];

        for (let i = 0; i < 3; i++) {
            theme.cycle();
            seen.push(theme.preference());
        }

        expect(seen).toEqual(['system', 'light', 'dark', 'system']);
    });
});
