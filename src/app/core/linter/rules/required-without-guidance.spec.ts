import { check } from '../../testing/lint-helpers';
import { contentType, field, model, ref } from '../../testing/model-builders';
import { requiredWithoutGuidance as rule } from './required-without-guidance';

describe(rule.id, () => {
    it('flags required fields with neither validations nor help text', () => {
        const m = model([
            contentType('a', [
                field('bare', { required: true }),
                field('optional'),
                field('validated', {
                    required: true,
                    validations: [{ kind: 'size', value: { max: 80 }, message: null }],
                }),
                field('helped', { required: true, helpText: 'Max 80 characters' }),
                field('tags', {
                    required: true,
                    type: 'Array',
                    itemsType: 'Symbol',
                    itemValidations: [{ kind: 'in', value: ['a'], message: null }],
                }),
            ]),
        ]);
        expect(check(rule, m).map((f) => f.fieldId)).toEqual(['bare']);
    });

    it('flags a required unrestricted reference', () => {
        const m = model([contentType('a', [ref('link', null, 'link', { required: true })])]);
        expect(check(rule, m)).toHaveLength(1);
    });
});
