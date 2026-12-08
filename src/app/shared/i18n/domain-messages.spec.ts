import { TestBed } from '@angular/core/testing';
import messy from '../../../../public/examples/messy-model.json';
import { LINT_RULES, runLint } from '../../core/linter';
import { parseContentModel } from '../../core/parser';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../storage/key-value-storage';
import { DomainMessages } from './domain-messages';
import { I18n } from './i18n.service';
import { PARSE_ISSUES_DE, RULES_DE } from './translations/domain-de';

const placeholders = (s: string) => [...s.matchAll(/\{(\w+)\}/g)].map((m) => m[1]);

describe('DomainMessages', () => {
    function setup(locale: 'en' | 'de') {
        TestBed.configureTestingModule({
            providers: [{ provide: KEY_VALUE_STORAGE, useValue: new MemoryStorage() }],
        });
        TestBed.inject(I18n).setLocale(locale);

        return TestBed.inject(DomainMessages);
    }

    const parsed = parseContentModel(messy);

    if (!parsed.ok) throw new Error('messy failed');

    const issues = runLint(parsed.model);

    it('returns the English core messages in English', () => {
        const messages = setup('en');
        expect(messages.lintMessage(issues[0]!)).toBe(issues[0]!.message);
        expect(messages.ruleTitle('circular-reference')).toBe('Circular reference chain');
        expect(messages.ruleTitle('unknown-rule')).toBe('unknown-rule');
    });

    it('translates rules, lint messages and parse issues to German', () => {
        const messages = setup('de');
        expect(messages.ruleTitle('circular-reference')).toBe('Zirkuläre Referenzkette');
        const self = issues.find(
            (i) => i.ruleId === 'circular-reference' && i.messageId === 'self',
        )!;
        expect(messages.lintMessage(self)).toBe('„product“ verweist auf sich selbst.');
        const warning = parsed.warnings.find((w) => w.code === 'unknownTargetContentType')!;
        expect(messages.parseIssue(warning)).toContain('„deprecatedWidget“');
    });

    it('has German texts for every rule and every message variant the messy example produces', () => {
        for (const rule of LINT_RULES) expect(RULES_DE[rule.id], rule.id).toBeDefined();

        for (const issue of issues) {
            const template = RULES_DE[issue.ruleId]?.messages[issue.messageId];
            expect(template, `${issue.ruleId}/${issue.messageId}`).toBeDefined();

            for (const name of placeholders(template ?? '')) {
                expect(issue.params, `${issue.ruleId}: {${name}}`).toHaveProperty(name!);
            }
        }
    });

    it('only uses placeholders that parse issues provide', () => {
        for (const warning of parsed.warnings) {
            for (const name of placeholders(PARSE_ISSUES_DE[warning.code])) {
                expect(warning.params, `${warning.code}: {${name}}`).toHaveProperty(name!);
            }
        }
    });
});
