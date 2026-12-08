import { field, ref } from '../../core/testing/model-builders';
import { describeFieldType, describeValidationValue } from './field-format';

describe('describeFieldType', () => {
    it.each([
        [field('a'), 'Symbol'],
        [field('a', { type: 'RichText' }), 'RichText'],
        [ref('a', ['x']), 'Link<Entry>'],
        [ref('a', ['x'], 'array'), 'Array<Link<Entry>>'],
        [field('a', { type: 'Array', itemsType: 'Symbol' }), 'Array<Symbol>'],
        [
            field('a', {
                type: 'Array',
                itemsType: 'Link',
                reference: { linkType: 'Asset', source: 'array', targets: null },
            }),
            'Array<Link<Asset>>',
        ],
    ])('describes %#', (f, expected) => {
        expect(describeFieldType(f)).toBe(expected);
    });
});

describe('describeValidationValue', () => {
    const v = (kind: string, value: unknown) => ({ kind, value, message: null });

    it('formats arrays, objects and primitives', () => {
        expect(describeValidationValue(v('linkContentType', ['page', 'article']))).toBe(
            'page, article',
        );
        expect(describeValidationValue(v('size', { min: 1, max: 80 }))).toBe('min 1, max 80');
        expect(describeValidationValue(v('regexp', { pattern: '^a$', flags: null }))).toBe(
            'pattern ^a$',
        );
        expect(describeValidationValue(v('unique', true))).toBe('true');
    });

    it('lists node names for rich text node validations', () => {
        expect(
            describeValidationValue(
                v('nodes', { 'embedded-entry-block': [{ linkContentType: ['x'] }] }),
            ),
        ).toBe('embedded-entry-block');
    });
});
