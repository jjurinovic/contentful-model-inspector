import type { LintIssue } from '../../core/linter';
import { groupIssues } from './group-issues.util';

const issue = (id: string, severity: LintIssue['severity']): LintIssue => ({
    id,
    ruleId: 'r',
    severity,
    contentTypeId: 'a',
    fieldId: null,
    related: [],
    messageId: 'default',
    message: id,
    params: {},
});

describe('groupIssues', () => {
    const issues = [issue('i1', 'info'), issue('w1', 'warning'), issue('w2', 'warning')];

    it('groups in severity order and skips empty groups', () => {
        const groups = groupIssues(issues, new Set(['error', 'warning', 'info']));
        expect(groups.map((g) => [g.severity, g.issues.map((i) => i.id)])).toEqual([
            ['warning', ['w1', 'w2']],
            ['info', ['i1']],
        ]);
    });

    it('respects the visible severities', () => {
        expect(groupIssues(issues, new Set(['info'])).map((g) => g.severity)).toEqual(['info']);
        expect(groupIssues(issues, new Set())).toEqual([]);
    });
});
