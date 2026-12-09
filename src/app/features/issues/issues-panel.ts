import {
    ChangeDetectionStrategy,
    Component,
    computed,
    inject,
    output,
    signal,
} from '@angular/core';
import { SEVERITY_ORDER, type LintIssue, type LintSeverity } from '../../core/linter';
import { DomainMessages } from '../../shared/i18n/domain-messages';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import { ModelStore } from '../../state/model.store';
import { groupIssues } from './group-issues.util';

/** Lint issues grouped by severity. Activating an issue focuses its content type. */
@Component({
    selector: 'app-issues-panel',
    imports: [Icon, SeverityBadge],
    templateUrl: './issues-panel.html',
    styleUrl: './issues-panel.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IssuesPanel {
    protected readonly store = inject(ModelStore);
    protected readonly messages = inject(DomainMessages);

    protected readonly t = inject(I18n).t;
    protected readonly severities = SEVERITY_ORDER;

    /** Emitted after an issue was activated, so the host can move focus to the view. */
    readonly issueActivated = output<LintIssue>();

    protected readonly visible = signal<ReadonlySet<LintSeverity>>(new Set(SEVERITY_ORDER));
    protected readonly openDocs = signal<string | null>(null);

    protected readonly groups = computed(() => groupIssues(this.store.issues(), this.visible()));
    protected readonly warnings = computed(() => this.store.loaded()?.warnings ?? []);

    protected nameOf(id: string): string {
        return this.store.graph()?.contentTypeById.get(id)?.name ?? id;
    }

    protected toggleSeverity(severity: LintSeverity): void {
        this.visible.update((current) => {
            const next = new Set(current);

            if (next.has(severity)) next.delete(severity);
            else next.add(severity);

            return next;
        });
    }

    protected toggleDocs(issueId: string): void {
        this.openDocs.update((current) => (current === issueId ? null : issueId));
    }

    protected activate(issue: LintIssue): void {
        this.store.select(issue.contentTypeId, { focus: true });
        this.issueActivated.emit(issue);
    }
}
