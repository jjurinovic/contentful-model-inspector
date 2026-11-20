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
  /** Other content types involved (e.g. members of a cycle). */
  readonly related?: readonly string[];
  /** Overrides the rule's default severity for this finding. */
  readonly severity?: LintSeverity;
  /** Selects a message variant for translation; defaults to `default`. */
  readonly messageId?: string;
  /** English message, used in reports and as a translation fallback. */
  readonly message: string;
  readonly params?: LintParams;
}

export interface LintRule {
  /** Kebab-case, unique, stable (used in settings and reports). */
  readonly id: string;
  readonly severity: LintSeverity;
  readonly title: string;
  /** Why this matters and how to fix it. Plain text. */
  readonly docs: string;
  /** Settings keys this rule reads, shown next to the rule in the settings dialog. */
  readonly settings?: readonly (keyof LintSettings)[];
  check(context: LintContext): readonly LintFinding[];
}

export interface LintIssue {
  /** Unique within one lint run, stable across runs on the same model. */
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
