import type { ReferenceGraph } from '../graph/reference-graph';
import type { ContentModel } from '../model/content-model';
import type { LintSettings } from './lint-settings';

export type LintSeverity = 'error' | 'warning' | 'info';

export const SEVERITY_ORDER: readonly LintSeverity[] = ['error', 'warning', 'info'];

export type LintParams = Readonly<Record<string, string | number>>;

/** Everything a rule may look at. Rules must not mutate it. */
export interface LintContext {
    readonly model: ContentModel;
    readonly graph: ReferenceGraph;
    readonly settings: LintSettings;
}

/** What a rule returns; the engine turns findings into {@link LintIssue}s. */
export interface LintFinding {
    readonly contentTypeId: string;
    readonly fieldId?: string;
    readonly related?: readonly string[];
    readonly severity?: LintSeverity;
    readonly messageId?: string;
    readonly message: string;
    readonly params?: LintParams;
}

export interface LintRule {
    readonly id: string;
    readonly severity: LintSeverity;
    readonly title: string;
    readonly docs: string;
    readonly settings?: readonly (keyof LintSettings)[];
    check(context: LintContext): readonly LintFinding[];
}

export interface LintIssue {
    readonly id: string;
    readonly ruleId: string;
    readonly severity: LintSeverity;
    readonly contentTypeId: string;
    readonly fieldId: string | null;
    readonly related: readonly string[];
    readonly messageId: string;
    readonly message: string;
    readonly params: LintParams;
}

/** Identity helper that gives rule literals full type checking. */
export function defineRule(rule: LintRule): LintRule {
    return rule;
}
