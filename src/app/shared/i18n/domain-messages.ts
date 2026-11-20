import { inject, Injectable } from '@angular/core';
import { LINT_RULES, type LintIssue, type LintRule } from '../../core/linter';
import type { ParseIssue } from '../../core/parser';
import type { ImportError } from '../../features/import/import.service';
import { I18n } from './i18n.service';

const RULES_BY_ID: ReadonlyMap<string, LintRule> = new Map(LINT_RULES.map((r) => [r.id, r]));

/**
 * Translates messages produced by the framework-free core (parser issues,
 * lint findings). The core emits English text plus a code and params; for
 * other locales we look up a template by code and fall back to English.
 */
@Injectable({ providedIn: 'root' })
export class DomainMessages {
  private readonly i18n = inject(I18n);

  parseIssue(issue: ParseIssue): string {
    return issue.message;
  }

  importError(error: ImportError): string {
    if (error.kind === 'parse') return this.parseIssue(error.issue);
    return this.i18n.t(`import.error.${error.code}`);
  }

  lintMessage(issue: LintIssue): string {
    return issue.message;
  }

  ruleTitle(ruleId: string): string {
    return RULES_BY_ID.get(ruleId)?.title ?? ruleId;
  }

  ruleDocs(ruleId: string): string {
    return RULES_BY_ID.get(ruleId)?.docs ?? '';
  }
}
