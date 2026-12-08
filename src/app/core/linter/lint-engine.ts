import { buildReferenceGraph, type ReferenceGraph } from '../graph/reference-graph';
import type { ContentModel } from '../model/content-model';
import { SEVERITY_ORDER, type LintIssue, type LintRule } from './lint-rule';
import { DEFAULT_LINT_SETTINGS, type LintSettings } from './lint-settings';
import { LINT_RULES } from './rules';

export interface LintOptions {
    readonly settings?: LintSettings;
    readonly rules?: readonly LintRule[];
    readonly graph?: ReferenceGraph;
}

/**
 * Runs all enabled rules and returns issues sorted by severity, then rule
 * registration order, then content type order in the model.
 */
export function runLint(model: ContentModel, options: LintOptions = {}): LintIssue[] {
    const settings = options.settings ?? DEFAULT_LINT_SETTINGS;
    const rules = options.rules ?? LINT_RULES;
    const graph = options.graph ?? buildReferenceGraph(model);
    const context = { model, graph, settings };
    const disabled = new Set(settings.disabledRules);
    const typeOrder = new Map(model.contentTypes.map((ct, i) => [ct.id, i]));

    const issues: (LintIssue & { ruleIndex: number })[] = [];
    const usedIds = new Map<string, number>();

    rules.forEach((rule, ruleIndex) => {
        if (disabled.has(rule.id)) return;

        for (const finding of rule.check(context)) {
            const baseId = `${rule.id}:${finding.contentTypeId}:${finding.fieldId ?? '*'}`;
            const seen = usedIds.get(baseId) ?? 0;
            usedIds.set(baseId, seen + 1);
            issues.push({
                id: seen === 0 ? baseId : `${baseId}:${seen}`,
                ruleId: rule.id,
                severity: finding.severity ?? rule.severity,
                contentTypeId: finding.contentTypeId,
                fieldId: finding.fieldId ?? null,
                related: finding.related ?? [],
                messageId: finding.messageId ?? 'default',
                message: finding.message,
                params: finding.params ?? {},
                ruleIndex,
            });
        }
    });

    return issues
        .sort(
            (a, b) =>
                SEVERITY_ORDER.indexOf(a.severity) - SEVERITY_ORDER.indexOf(b.severity) ||
                a.ruleIndex - b.ruleIndex ||
                (typeOrder.get(a.contentTypeId) ?? 0) - (typeOrder.get(b.contentTypeId) ?? 0),
        )
        .map(({ ruleIndex: _ruleIndex, ...issue }) => issue);
}
