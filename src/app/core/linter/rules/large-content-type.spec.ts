import { check } from '../../testing/lint-helpers';
import { contentType, field, model } from '../../testing/model-builders';
import { largeContentType as rule } from './large-content-type';

const withFields = (id: string, count: number) =>
    contentType(
        id,
        Array.from({ length: count }, (_, i) => field(`f${i}`)),
    );

describe(rule.id, () => {
    it('flags types above the configured threshold', () => {
        const m = model([withFields('small', 3), withFields('exact', 4), withFields('big', 5)]);
        const findings = check(rule, m, { maxFieldCount: 4 });
        expect(findings).toEqual([
            {
                contentTypeId: 'big',
                message: '"big" has 5 fields (threshold 4).',
                params: { contentType: 'big', count: 5, max: 4 },
            },
        ]);
    });

    it('uses the default threshold of 25', () => {
        expect(check(rule, model([withFields('a', 25)]))).toEqual([]);
        expect(check(rule, model([withFields('a', 26)]))).toHaveLength(1);
    });
});
