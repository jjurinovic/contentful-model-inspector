import { inject, Injectable } from '@angular/core';
import type { ParseIssue } from '../../core/parser';
import type { ImportError } from '../../features/import/import.service';
import { I18n } from './i18n.service';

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
}
