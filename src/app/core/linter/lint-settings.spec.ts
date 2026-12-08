import { DEFAULT_LINT_SETTINGS, normalizeLintSettings } from './lint-settings';

describe('normalizeLintSettings', () => {
    it.each([undefined, null, 'x', [], 42])('returns defaults for %j', (input) => {
        expect(normalizeLintSettings(input)).toEqual(DEFAULT_LINT_SETTINGS);
    });

    it('keeps valid values', () => {
        const input = {
            disabledRules: ['field-id-naming'],
            maxReferenceDepth: 6,
            maxFieldCount: 40,
            topLevelPatterns: ['page'],
        };
        expect(normalizeLintSettings(input)).toEqual(input);
    });

    it('clamps and rounds numbers, falls back on non-numbers per property', () => {
        expect(normalizeLintSettings({ maxReferenceDepth: 0, maxFieldCount: 999 })).toMatchObject({
            maxReferenceDepth: 1,
            maxFieldCount: 50,
        });
        expect(
            normalizeLintSettings({ maxReferenceDepth: 3.6, maxFieldCount: 'many' }),
        ).toMatchObject({
            maxReferenceDepth: 4,
            maxFieldCount: DEFAULT_LINT_SETTINGS.maxFieldCount,
        });
        expect(normalizeLintSettings({ maxReferenceDepth: Number.NaN }).maxReferenceDepth).toBe(
            DEFAULT_LINT_SETTINGS.maxReferenceDepth,
        );
    });

    it('cleans string lists', () => {
        expect(
            normalizeLintSettings({ topLevelPatterns: [' page ', '', 3, 'page', 'home'] })
                .topLevelPatterns,
        ).toEqual(['page', 'home']);
    });
});
