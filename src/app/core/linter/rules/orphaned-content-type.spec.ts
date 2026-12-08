import { check } from '../../testing/lint-helpers';
import { contentType, field, model, ref } from '../../testing/model-builders';
import { orphanedContentType as rule } from './orphaned-content-type';

describe(rule.id, () => {
    it('flags unreferenced types that do not look top-level', () => {
        const findings = check(
            rule,
            model([
                contentType('landingPage', [ref('hero', ['hero'])]),
                contentType('hero'),
                contentType('quote'),
            ]),
        );
        expect(findings.map((f) => f.contentTypeId)).toEqual(['quote']);
        expect(findings[0]?.severity).toBeUndefined();
    });

    it('treats a type that only references itself as orphaned', () => {
        const findings = check(
            rule,
            model([contentType('category', [ref('parent', ['category'])])]),
        );
        expect(findings.map((f) => f.contentTypeId)).toEqual(['category']);
    });

    it('considers types with a slug-like field top-level', () => {
        const findings = check(
            rule,
            model([contentType('event', [field('title'), field('slug')])]),
        );
        expect(findings).toEqual([]);
    });

    it('matches top-level patterns case-insensitively from settings', () => {
        const m = model([contentType('globalFooter'), contentType('blogPost')]);
        expect(check(rule, m).map((f) => f.contentTypeId)).toEqual(['globalFooter']);
        expect(
            check(rule, m, { topLevelPatterns: ['FOOTER'] }).map((f) => f.contentTypeId),
        ).toEqual(['blogPost']);
    });

    it('downgrades to info when unrestricted references exist', () => {
        const [finding] = check(
            rule,
            model([contentType('page', [ref('any', null)]), contentType('quote')]),
        );
        expect(finding).toMatchObject({
            contentTypeId: 'quote',
            severity: 'info',
            messageId: 'uncertain',
        });
    });
});
