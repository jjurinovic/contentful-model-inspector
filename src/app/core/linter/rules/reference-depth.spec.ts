import { check } from '../../testing/lint-helpers';
import { contentType, field, model, ref } from '../../testing/model-builders';
import { referenceDepth as rule } from './reference-depth';

/** a → b → c → ... */
const chainModel = (...ids: string[]) =>
    model(
        ids.map((id, i) => {
            const next = ids[i + 1];

            return contentType(id, next ? [field('title'), ref('next', [next])] : [field('title')]);
        }),
    );

describe(rule.id, () => {
    it('reports only the start of a chain exceeding the threshold', () => {
        const findings = check(rule, chainModel('a', 'b', 'c', 'd'), { maxReferenceDepth: 2 });
        expect(findings).toEqual([
            {
                contentTypeId: 'a',
                related: ['b', 'c', 'd'],
                message: 'Reference chain of depth 3 exceeds 2: a → b → c → d.',
                params: { depth: 3, max: 2, chain: 'a → b → c → d' },
            },
        ]);
    });

    it('does not report chains at exactly the threshold', () => {
        expect(check(rule, chainModel('a', 'b', 'c'), { maxReferenceDepth: 2 })).toEqual([]);
    });

    it('reports each independent entry point', () => {
        const m = model([
            contentType('x', [ref('n', ['b'])]),
            contentType('y', [ref('n', ['b'])]),
            contentType('b', [ref('n', ['c'])]),
            contentType('c'),
        ]);
        expect(check(rule, m, { maxReferenceDepth: 1 }).map((f) => f.contentTypeId)).toEqual([
            'x',
            'y',
        ]);
    });

    it('terminates on cycles and reports the cycle once', () => {
        const m = model([
            contentType('a', [ref('n', ['b'])]),
            contentType('b', [ref('n', ['a', 'c'])]),
            contentType('c', [ref('n', ['d'])]),
            contentType('d'),
        ]);
        const findings = check(rule, m, { maxReferenceDepth: 1 });
        expect(findings.map((f) => f.contentTypeId)).toEqual(['a', 'b']);
    });
});
