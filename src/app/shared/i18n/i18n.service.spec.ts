import { DOCUMENT } from '@angular/common';
import { TestBed } from '@angular/core/testing';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../storage/key-value-storage';
import { I18n, interpolate, LOCALE_STORAGE_KEY } from './i18n.service';
import { DICTIONARIES } from './messages';

describe('interpolate', () => {
    it('replaces known placeholders and keeps unknown ones', () => {
        expect(interpolate('{a} and {b}', { a: 1 })).toBe('1 and {b}');
        expect(interpolate('plain')).toBe('plain');
    });
});

describe('I18n', () => {
    function setup(stored?: string) {
        const storage = new MemoryStorage();

        if (stored) storage.set(LOCALE_STORAGE_KEY, stored);

        TestBed.configureTestingModule({
            providers: [{ provide: KEY_VALUE_STORAGE, useValue: storage }],
        });

        return { i18n: TestBed.inject(I18n), storage, doc: TestBed.inject(DOCUMENT) };
    }

    it('uses a stored locale and reflects it on <html lang> and storage', () => {
        const { i18n, storage, doc } = setup('de');
        expect(i18n.locale()).toBe('de');
        i18n.setLocale('en');
        TestBed.tick();
        expect(doc.documentElement.lang).toBe('en');
        expect(storage.get(LOCALE_STORAGE_KEY)).toBe('en');
    });

    it('ignores invalid stored locales', () => {
        const { i18n } = setup('fr');
        expect(['en', 'de']).toContain(i18n.locale());
    });

    it('translates keys', () => {
        const { i18n } = setup('en');
        expect(i18n.t('app.title')).toBe('Contentful Model Inspector');
    });
});

describe('dictionaries', () => {
    it('German has exactly the English keys with non-empty values', () => {
        const enKeys = Object.keys(DICTIONARIES.en).sort();
        expect(Object.keys(DICTIONARIES.de).sort()).toEqual(enKeys);

        for (const value of Object.values(DICTIONARIES.de)) expect(value.trim()).not.toBe('');
    });

    it('German uses the same placeholders as English', () => {
        const placeholders = (s: string) => (s.match(/\{\w+\}/g) ?? []).sort();

        for (const [key, value] of Object.entries(DICTIONARIES.en)) {
            const de = DICTIONARIES.de[key as keyof typeof DICTIONARIES.de];
            expect(placeholders(de), key).toEqual(placeholders(value));
        }
    });
});
