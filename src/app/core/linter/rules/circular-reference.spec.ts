import { check } from '../../testing/lint-helpers';
import { contentType, model, ref } from '../../testing/model-builders';
import { circularReference as rule } from './circular-reference';

describe(rule.id, () => {
    it('reports a multi-type cycle once with the chain', () => {
        const findings = check(
            rule,
            model([
                contentType('article', [ref('related', ['teaser'])]),
                contentType('teaser', [ref('target', ['article'])]),
            ]),
        );
        expect(findings).toEqual([
            {
                contentTypeId: 'article',
                related: ['teaser'],
                message: 'Circular reference: article → teaser → article.',
                params: { chain: 'article → teaser → article', count: 2 },
            },
        ]);
    });

    it('reports self references as info', () => {
        const [finding] = check(
            rule,
            model([contentType('category', [ref('parent', ['category'])])]),
        );
        expect(finding).toMatchObject({
            contentTypeId: 'category',
            severity: 'info',
            messageId: 'self',
        });
    });

    it('reports nothing for acyclic models', () => {
        expect(check(rule, model([contentType('a', [ref('b', ['b'])]), contentType('b')]))).toEqual(
            [],
        );
    });
});
