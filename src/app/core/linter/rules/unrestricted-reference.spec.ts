import { check } from '../../testing/lint-helpers';
import { contentType, field, model, ref } from '../../testing/model-builders';
import { unrestrictedReference as rule } from './unrestricted-reference';

describe(rule.id, () => {
    it('flags single and array entry references without linkContentType', () => {
        const findings = check(
            rule,
            model([
                contentType('page', [
                    field('title'),
                    ref('hero', null),
                    ref('blocks', null, 'array'),
                ]),
            ]),
        );
        expect(findings.map((f) => [f.fieldId, f.severity])).toEqual([
            ['hero', undefined],
            ['blocks', undefined],
        ]);
    });

    it('reports unrestricted rich text embeds as info with a separate message', () => {
        const [finding] = check(rule, model([contentType('a', [ref('body', null, 'richText')])]));
        expect(finding).toMatchObject({ severity: 'info', messageId: 'richText', fieldId: 'body' });
    });

    it('ignores restricted references, assets and plain fields', () => {
        const findings = check(
            rule,
            model([
                contentType('a', [
                    ref('ok', ['b']),
                    ref('emptyList', []),
                    field('img', {
                        type: 'Link',
                        reference: { linkType: 'Asset', source: 'link', targets: null },
                    }),
                ]),
                contentType('b'),
            ]),
        );
        expect(findings).toEqual([]);
    });
});
