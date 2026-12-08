import { buildReferenceGraph } from '../graph/reference-graph';
import { DEFAULT_LINT_SETTINGS, LINT_RULES, runLint } from '../linter';
import { contentType, field, model, ref } from '../testing/model-builders';
import { buildLintReport, lintReportToMarkdown } from './lint-report';

function reportFor(m: ReturnType<typeof model>, settings = DEFAULT_LINT_SETTINGS) {
    const graph = buildReferenceGraph(m);

    return buildLintReport({
        fileName: 'my|export.json',
        model: m,
        graph,
        issues: runLint(m, { graph, settings }),
        settings,
        rules: LINT_RULES,
        generatedAt: new Date('2026-01-02T03:04:05Z'),
    });
}

const messy = model([
    contentType('page', [field('title'), field('slug'), ref('any', null)]),
    contentType('Promo', [field('Bad|Id')], { displayField: null }),
]);

describe('buildLintReport', () => {
    it('summarises the model and issues', () => {
        const report = reportFor(messy);
        expect(report.generatedAt).toBe('2026-01-02T03:04:05.000Z');
        expect(report.summary).toMatchObject({
            contentTypes: 2,
            fields: 4,
            references: 0,
            locales: ['en-US', 'de-DE'],
        });
        expect(report.summary.issues.total).toBe(report.issues.length);
        expect(report.issues[0]).toEqual({
            ruleId: 'unrestricted-reference',
            severity: 'warning',
            contentType: 'page',
            field: 'any',
            related: [],
            message: 'Reference field "any" can point to entries of any content type.',
        });
    });

    it('lists every rule with its enabled state', () => {
        const report = reportFor(messy, {
            ...DEFAULT_LINT_SETTINGS,
            disabledRules: ['field-id-naming'],
        });
        expect(report.rules).toHaveLength(LINT_RULES.length);
        expect(report.rules.find((r) => r.id === 'field-id-naming')?.enabled).toBe(false);
        expect(report.issues.some((i) => i.ruleId === 'field-id-naming')).toBe(false);
    });

    it('is JSON serialisable', () => {
        const report = reportFor(messy);
        expect(JSON.parse(JSON.stringify(report))).toEqual(report);
    });
});

describe('lintReportToMarkdown', () => {
    it('renders summary, grouped issue tables and rules', () => {
        const markdown = lintReportToMarkdown(reportFor(messy));
        expect(markdown).toContain('# Content model lint report');
        expect(markdown).toContain('| Warning | ');
        expect(markdown).toMatch(/## Warnings \(\d+\)/);
        expect(markdown).toMatch(/## Info \(\d+\)/);
        expect(markdown).not.toContain('## Errors');
        expect(markdown).toContain(
            '| Reference without content type validation (`unrestricted-reference`) | warning | yes |',
        );
    });

    it('escapes pipes so tables stay intact', () => {
        const markdown = lintReportToMarkdown(reportFor(messy));
        expect(markdown).toContain('`my\\|export.json`');
        const row = markdown
            .split('\n')
            .find((l) => l.includes('Bad\\|Id') && l.includes('field-id-naming'));
        expect(row).toBeDefined();
        // 4 columns → 5 unescaped pipes
        expect(row?.replace(/\\\|/g, '').split('|')).toHaveLength(6);
    });

    it('celebrates a clean model', () => {
        const markdown = lintReportToMarkdown(
            reportFor(model([contentType('page', [field('title'), field('slug')])])),
        );
        expect(markdown).toContain('No issues found.');
    });
});
