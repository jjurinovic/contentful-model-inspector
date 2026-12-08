import { check } from '../../testing/lint-helpers';
import { contentType, field, model } from '../../testing/model-builders';
import { detectIdCase, fieldIdNaming as rule } from './field-id-naming';

describe(rule.id, () => {
    it.each([
        ['title', 'camelCase'],
        ['heroImage2', 'camelCase'],
        ['HeroImage', 'PascalCase'],
        ['hero_image', 'snake_case'],
        ['hero-image', 'kebab-case'],
        ['HERO_IMAGE', 'other'],
        ['_private', 'other'],
        ['1st', 'other'],
    ])('detects %s as %s', (id, expected) => {
        expect(detectIdCase(id)).toBe(expected);
    });

    it('flags non-camelCase field ids with the detected style', () => {
        const m = model([contentType('a', [field('title'), field('hero_image'), field('CTA')])]);
        expect(check(rule, m).map((f) => [f.fieldId, f.params?.['style']])).toEqual([
            ['hero_image', 'snake_case'],
            ['CTA', 'PascalCase'],
        ]);
    });
});
