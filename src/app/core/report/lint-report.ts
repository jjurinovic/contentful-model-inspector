import type { ReferenceGraph } from '../graph/reference-graph';
import type { LintIssue, LintRule, LintSettings, LintSeverity } from '../linter';
import type { ContentModel } from '../model/content-model';

export const REPORT_SCHEMA_VERSION = 1;

export interface LintReport {
    readonly schemaVersion: number;
    readonly tool: { readonly name: string };
    readonly generatedAt: string;
    readonly source: { readonly fileName: string };
    readonly summary: {
        readonly contentTypes: number;
        readonly fields: number;
        readonly references: number;
        readonly locales: readonly string[];
        readonly issues: Readonly<Record<LintSeverity, number>> & { readonly total: number };
    };
    readonly settings: LintSettings;
    readonly rules: readonly {
        readonly id: string;
        readonly title: string;
        readonly severity: LintSeverity;
        readonly enabled: boolean;
    }[];
    readonly issues: readonly {
        readonly ruleId: string;
        readonly severity: LintSeverity;
        readonly contentType: string;
        readonly field: string | null;
        readonly related: readonly string[];
        readonly message: string;
    }[];
}

export interface ReportInput {
    readonly fileName: string;
    readonly model: ContentModel;
    readonly graph: ReferenceGraph;
    readonly issues: readonly LintIssue[];
    readonly settings: LintSettings;
    readonly rules: readonly LintRule[];
    readonly generatedAt: Date;
}

export function buildLintReport(input: ReportInput): LintReport {
    const counts: Record<LintSeverity, number> = { error: 0, warning: 0, info: 0 };

    for (const issue of input.issues) counts[issue.severity]++;

    const disabled = new Set(input.settings.disabledRules);

    return {
        schemaVersion: REPORT_SCHEMA_VERSION,
        tool: { name: 'Contentful Model Inspector' },
        generatedAt: input.generatedAt.toISOString(),
        source: { fileName: input.fileName },
        summary: {
            contentTypes: input.model.contentTypes.length,
            fields: input.model.contentTypes.reduce((n, ct) => n + ct.fields.length, 0),
            references: input.graph.edges.length,
            locales: input.model.locales.map((l) => l.code),
            issues: { ...counts, total: input.issues.length },
        },
        settings: input.settings,
        rules: input.rules.map((r) => ({
            id: r.id,
            title: r.title,
            severity: r.severity,
            enabled: !disabled.has(r.id),
        })),
        issues: input.issues.map((i) => ({
            ruleId: i.ruleId,
            severity: i.severity,
            contentType: i.contentTypeId,
            field: i.fieldId,
            related: i.related,
            message: i.message,
        })),
    };
}

/** Escapes characters that would break a Markdown table cell or inline text. */
function md(text: string): string {
    return text
        .replace(/\\/g, '\\\\')
        .replace(/\|/g, '\\|')
        .replace(/[\r\n]+/g, ' ');
}

const SEVERITY_HEADINGS: Record<LintSeverity, string> = {
    error: 'Errors',
    warning: 'Warnings',
    info: 'Info',
};

export function lintReportToMarkdown(report: LintReport): string {
    const s = report.summary;
    const lines: string[] = [
        `# Content model lint report`,
        '',
        `- **Source:** \`${md(report.source.fileName)}\``,
        `- **Generated:** ${report.generatedAt}`,
        `- **Content types:** ${s.contentTypes} · **Fields:** ${s.fields} · **References:** ${s.references}`,
        `- **Locales:** ${s.locales.length > 0 ? s.locales.map((l) => `\`${md(l)}\``).join(', ') : 'unknown'}`,
        '',
        '## Summary',
        '',
        '| Severity | Issues |',
        '| --- | ---: |',
        `| Error | ${s.issues.error} |`,
        `| Warning | ${s.issues.warning} |`,
        `| Info | ${s.issues.info} |`,
        `| **Total** | **${s.issues.total}** |`,
        '',
    ];

    const titles = new Map(report.rules.map((r) => [r.id, r.title]));

    for (const severity of ['error', 'warning', 'info'] as const) {
        const issues = report.issues.filter((i) => i.severity === severity);

        if (issues.length === 0) continue;

        lines.push(`## ${SEVERITY_HEADINGS[severity]} (${issues.length})`, '');
        lines.push('| Content type | Field | Rule | Message |', '| --- | --- | --- | --- |');

        for (const i of issues) {
            const field = i.field ? `\`${md(i.field)}\`` : '–';
            const rule = `${md(titles.get(i.ruleId) ?? i.ruleId)} (\`${i.ruleId}\`)`;
            lines.push(`| \`${md(i.contentType)}\` | ${field} | ${rule} | ${md(i.message)} |`);
        }

        lines.push('');
    }

    if (report.issues.length === 0) lines.push('No issues found. 🎉', '');

    lines.push('## Rules', '', '| Rule | Default severity | Enabled |', '| --- | --- | :---: |');

    for (const r of report.rules) {
        lines.push(
            `| ${md(r.title)} (\`${r.id}\`) | ${r.severity} | ${r.enabled ? 'yes' : 'no'} |`,
        );
    }

    lines.push(
        '',
        `Thresholds: max reference depth ${report.settings.maxReferenceDepth}, max fields ${report.settings.maxFieldCount}.`,
        '',
        `_Generated by ${report.tool.name}._`,
        '',
    );

    return lines.join('\n');
}
