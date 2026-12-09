import {
    afterRenderEffect,
    ChangeDetectionStrategy,
    Component,
    computed,
    ElementRef,
    inject,
    signal,
} from '@angular/core';
import { successors } from '../../core/graph/reference-graph';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon, type IconName } from '../../shared/ui/icon';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import { ModelStore } from '../../state/model.store';
import { nextSort, sortStats, type SortKey, type SortState } from './sort-stats.util';

interface Column {
    readonly key: SortKey;
    readonly label:
        | 'list.col.name'
        | 'list.col.fields'
        | 'list.col.incoming'
        | 'list.col.outgoing'
        | 'list.col.issues';
    readonly numeric: boolean;
}

const COLUMNS: readonly Column[] = [
    { key: 'name', label: 'list.col.name', numeric: false },
    { key: 'fieldCount', label: 'list.col.fields', numeric: true },
    { key: 'incoming', label: 'list.col.incoming', numeric: true },
    { key: 'outgoing', label: 'list.col.outgoing', numeric: true },
    { key: 'issueCount', label: 'list.col.issues', numeric: true },
];

/** Sortable, filterable table of content types: the non-graph view of the model. */
@Component({
    selector: 'app-type-list',
    imports: [Icon, SeverityBadge],
    templateUrl: './type-list.html',
    styleUrl: './type-list.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TypeList {
    protected readonly store = inject(ModelStore);

    protected readonly t = inject(I18n).t;
    protected readonly plural = inject(I18n).plural;
    protected readonly columns = COLUMNS;

    protected readonly sort = signal<SortState>({ key: 'name', direction: 'asc' });
    protected readonly onlyWithIssues = signal(false);

    protected readonly rows = computed(() => {
        const matches = this.store.searchMatches();
        const graph = this.store.graph();
        const filtered = this.store
            .stats()
            .filter((r) => (matches ? matches.has(r.id) : true))
            .filter((r) => !this.onlyWithIssues() || r.issueCount > 0);

        return sortStats(filtered, this.sort()).map((row) => ({
            ...row,
            targets: graph
                ? successors(graph, row.id).map((id) => graph.contentTypeById.get(id)?.name ?? id)
                : [],
            targetIds: graph ? successors(graph, row.id) : [],
        }));
    });

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    constructor() {
        // Bring the row into view when something (e.g. the issues panel) asks to focus a type.
        afterRenderEffect(() => {
            const request = this.store.focusRequest();

            if (!request) return;

            const row = this.host.querySelector(`tr[data-type-id="${CSS.escape(request.id)}"]`);
            row?.scrollIntoView?.({ block: 'nearest' });
        });
    }

    protected toggleSort(key: SortKey): void {
        this.sort.update((s) => nextSort(s, key));
    }

    protected ariaSort(key: SortKey): 'ascending' | 'descending' | 'none' {
        const s = this.sort();

        if (s.key !== key) return 'none';

        return s.direction === 'asc' ? 'ascending' : 'descending';
    }

    protected sortIcon(key: SortKey): IconName {
        const s = this.sort();

        if (s.key !== key) return 'sort';

        return s.direction === 'asc' ? 'sortAsc' : 'sortDesc';
    }

    protected select(id: string): void {
        this.store.select(this.store.selectedId() === id ? null : id);
    }
}
