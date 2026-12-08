import { check } from '../../testing/lint-helpers';
import { contentType, model } from '../../testing/model-builders';
import { missingDisplayField as rule } from './missing-display-field';

describe(rule.id, () => {
    it('flags content types without displayField', () => {
        const m = model([contentType('a'), contentType('b', undefined, { displayField: null })]);
        expect(check(rule, m).map((f) => f.contentTypeId)).toEqual(['b']);
    });

    it('flags types with no fields at all', () => {
        expect(check(rule, model([contentType('empty', [])]))).toHaveLength(1);
    });
});
