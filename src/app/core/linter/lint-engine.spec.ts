import { contentType, field, model, ref } from '../testing/model-builders';
import { runLint } from './lint-engine';
import { defineRule, type LintRule } from './lint-rule';
import { DEFAULT_LINT_SETTINGS } from './lint-settings';
import { LINT_RULES } from './rules';

const fakeRule = (id: string, severity: LintRule['severity'], ids: string[]): LintRule =>
    defineRule({
        id,
        severity,
        title: id,
        docs: '',
        check: () =>
            ids.map((contentTypeId) => ({ contentTypeId, message: `${id} ${contentTypeId}` })),
    });

describe('runLint', () => {
    const m = model([contentType('a'), contentType('b')]);

    it('sorts by severity, then rule order, then content type order', () => {
        const issues = runLint(m, {
            rules: [
                fakeRule('r-info', 'info', ['a']),
                fakeRule('r-warn', 'warning', ['b', 'a']),
                fakeRule('r-err', 'error', ['b']),
            ],
        });
        expect(issues.map((i) => `${i.ruleId}:${i.contentTypeId}`)).toEqual([
            'r-err:b',
            'r-warn:a',
            'r-warn:b',
            'r-info:a',
        ]);
    });

    it('fills defaults and applies per-finding severity overrides', () => {
        const rule = defineRule({
            id: 'x',
            severity: 'warning',
            title: 'x',
            docs: '',
            check: () => [
                { contentTypeId: 'a', message: 'm1' },
                {
                    contentTypeId: 'b',
                    fieldId: 'title',
                    severity: 'info',
                    messageId: 'alt',
                    message: 'm2',
                    params: { n: 1 },
                    related: ['a'],
                },
            ],
        });
        expect(runLint(m, { rules: [rule] })).toEqual([
            {
                id: 'x:a:*',
                ruleId: 'x',
                severity: 'warning',
                contentTypeId: 'a',
                fieldId: null,
                related: [],
                messageId: 'default',
                message: 'm1',
                params: {},
            },
            {
                id: 'x:b:title',
                ruleId: 'x',
                severity: 'info',
                contentTypeId: 'b',
                fieldId: 'title',
                related: ['a'],
                messageId: 'alt',
                message: 'm2',
                params: { n: 1 },
            },
        ]);
    });

    it('generates unique ids for repeated findings', () => {
        const issues = runLint(m, { rules: [fakeRule('dup', 'info', ['a', 'a', 'a'])] });
        expect(issues.map((i) => i.id)).toEqual(['dup:a:*', 'dup:a:*:1', 'dup:a:*:2']);
    });

    it('skips disabled rules', () => {
        const issues = runLint(m, {
            rules: [fakeRule('on', 'info', ['a']), fakeRule('off', 'info', ['a'])],
            settings: { ...DEFAULT_LINT_SETTINGS, disabledRules: ['off'] },
        });
        expect(issues.map((i) => i.ruleId)).toEqual(['on']);
    });

    it('runs the registered rules by default', () => {
        const messy = model([
            contentType(
                'page',
                [field('title'), ref('any', null), field('Bad_Id', { required: true })],
                {
                    displayField: null,
                },
            ),
        ]);
        const ruleIds = new Set(runLint(messy).map((i) => i.ruleId));
        expect(ruleIds).toEqual(
            new Set([
                'unrestricted-reference',
                'missing-display-field',
                'required-without-guidance',
                'field-id-naming',
            ]),
        );
    });
});

describe('LINT_RULES registry', () => {
    it('has unique kebab-case ids and complete docs', () => {
        const ids = LINT_RULES.map((r) => r.id);
        expect(new Set(ids).size).toBe(ids.length);

        for (const rule of LINT_RULES) {
            expect(rule.id).toMatch(/^[a-z]+(-[a-z]+)*$/);
            expect(rule.title.length).toBeGreaterThan(0);
            expect(rule.docs.length).toBeGreaterThan(50);
        }
    });

    it('only references existing settings keys', () => {
        const keys = Object.keys(DEFAULT_LINT_SETTINGS);

        for (const rule of LINT_RULES) {
            for (const key of rule.settings ?? []) expect(keys).toContain(key);
        }
    });
});
