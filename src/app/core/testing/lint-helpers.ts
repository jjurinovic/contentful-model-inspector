import { buildReferenceGraph } from '../graph/reference-graph';
import type { LintFinding, LintRule } from '../linter/lint-rule';
import { DEFAULT_LINT_SETTINGS, type LintSettings } from '../linter/lint-settings';
import type { ContentModel } from '../model/content-model';

/** Runs a single rule against a model, test-only. */
export function check(
    rule: LintRule,
    model: ContentModel,
    settings: Partial<LintSettings> = {},
): readonly LintFinding[] {
    return rule.check({
        model,
        graph: buildReferenceGraph(model),
        settings: { ...DEFAULT_LINT_SETTINGS, ...settings },
    });
}
