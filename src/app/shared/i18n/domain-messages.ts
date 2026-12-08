import { inject, Injectable } from '@angular/core';
import { LINT_RULES, type LintIssue, type LintRule } from '../../core/linter';
import type { ParseIssue } from '../../core/parser';
import type { ImportError } from '../../features/import/import.service';
import { I18n, interpolate } from './i18n.service';
import { PARSE_ISSUES_DE, RULES_DE, type RuleTexts } from './translations/domain-de';

const RULES_BY_ID: ReadonlyMap<string, LintRule> = new Map(LINT_RULES.map((r) => [r.id, r]));

/**
 * Translates messages produced by the framework-free core (parser issues,
 * lint findings). The core emits English text plus a code and params; for
 * German we look up a template by code and fall back to English.
 */
@Injectable({ providedIn: 'root' })
export class DomainMessages {
    private readonly i18n = inject(I18n);

    private germanRule(ruleId: string): RuleTexts | undefined {
        return this.i18n.locale() === 'de' ? RULES_DE[ruleId] : undefined;
    }

    parseIssue(issue: ParseIssue): string {
        if (this.i18n.locale() !== 'de') return issue.message;

        return interpolate(PARSE_ISSUES_DE[issue.code], issue.params);
    }

    importError(error: ImportError): string {
        if (error.kind === 'parse') return this.parseIssue(error.issue);

        return this.i18n.t(`import.error.${error.code}`);
    }

    lintMessage(issue: LintIssue): string {
        const template = this.germanRule(issue.ruleId)?.messages[issue.messageId];

        return template ? interpolate(template, issue.params) : issue.message;
    }

    ruleTitle(ruleId: string): string {
        return this.germanRule(ruleId)?.title ?? RULES_BY_ID.get(ruleId)?.title ?? ruleId;
    }

    ruleDocs(ruleId: string): string {
        return this.germanRule(ruleId)?.docs ?? RULES_BY_ID.get(ruleId)?.docs ?? '';
    }
}
