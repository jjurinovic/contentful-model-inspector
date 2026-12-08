import { inject, Injectable } from '@angular/core';
import { LINT_RULES } from '../../core/linter';
import {
    buildLintReport,
    lintReportToMarkdown,
    type LintReport,
} from '../../core/report/lint-report';
import { baseName, downloadText } from '../../shared/download';
import { ModelStore } from '../../state/model.store';

export type ReportFormat = 'json' | 'markdown';

@Injectable({ providedIn: 'root' })
export class ReportExportService {
    private readonly store = inject(ModelStore);

    buildReport(now = new Date()): LintReport | null {
        const loaded = this.store.loaded();
        const graph = this.store.graph();

        if (!loaded || !graph) return null;

        return buildLintReport({
            fileName: loaded.fileName,
            model: loaded.model,
            graph,
            issues: this.store.issues(),
            settings: this.store.settings(),
            rules: LINT_RULES,
            generatedAt: now,
        });
    }

    download(format: ReportFormat): void {
        const report = this.buildReport();

        if (!report) return;

        const name = `${baseName(report.source.fileName)}-lint-report`;

        if (format === 'json') {
            downloadText(
                `${JSON.stringify(report, null, 2)}\n`,
                `${name}.json`,
                'application/json',
            );
        } else {
            downloadText(lintReportToMarkdown(report), `${name}.md`, 'text/markdown');
        }
    }
}
