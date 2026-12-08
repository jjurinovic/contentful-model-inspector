import { check } from '../../testing/lint-helpers';
import { contentType, EN, field, model } from '../../testing/model-builders';
import { localizedSingleLocale as rule } from './localized-single-locale';

const types = [
    contentType('a', [
        field('title', { localized: true }),
        field('body', { localized: true }),
        field('x'),
    ]),
    contentType('b', [field('plain')]),
];

describe(rule.id, () => {
    it('reports one finding per type listing the localized fields', () => {
        const findings = check(rule, model(types, { locales: [EN] }));
        expect(findings).toEqual([
            {
                contentTypeId: 'a',
                message: '2 localized field(s) in "a" but only one locale exists: title, body.',
                params: { contentType: 'a', count: 2, fields: 'title, body' },
            },
        ]);
    });

    it('does nothing with multiple locales', () => {
        expect(check(rule, model(types))).toEqual([]);
    });

    it('does nothing when the export had no locales section', () => {
        expect(check(rule, model(types, { locales: [], hasLocales: false }))).toEqual([]);
    });
});
