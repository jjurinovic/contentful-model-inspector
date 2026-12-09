import { SEVERITY_ORDER, type LintIssue, type LintSeverity } from '../../core/linter';

export interface IssueGroup {
    readonly severity: LintSeverity;
    readonly issues: readonly LintIssue[];
}

/** Groups issues by severity (in severity order), keeping only visible severities and non-empty groups. */
export function groupIssues(
    issues: readonly LintIssue[],
    visible: ReadonlySet<LintSeverity>,
): IssueGroup[] {
    return SEVERITY_ORDER.filter((s) => visible.has(s))
        .map((severity) => ({ severity, issues: issues.filter((i) => i.severity === severity) }))
        .filter((g) => g.issues.length > 0);
}
