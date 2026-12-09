import type { ContentTypeStats } from '../../state/model.store';

export type SortKey = 'name' | 'fieldCount' | 'incoming' | 'outgoing' | 'issueCount';
export type SortDirection = 'asc' | 'desc';

export interface SortState {
    readonly key: SortKey;
    readonly direction: SortDirection;
}

const collator = new Intl.Collator(undefined, { sensitivity: 'base', numeric: true });

/** Stable sort; ties fall back to name so the order is deterministic. */
export function sortStats(rows: readonly ContentTypeStats[], sort: SortState): ContentTypeStats[] {
    const sign = sort.direction === 'asc' ? 1 : -1;

    return [...rows].sort((a, b) => {
        const primary =
            sort.key === 'name' ? collator.compare(a.name, b.name) : a[sort.key] - b[sort.key];

        return sign * primary || collator.compare(a.name, b.name);
    });
}

/** Clicking the active column flips direction; a new column starts with a sensible default. */
export function nextSort(current: SortState, key: SortKey): SortState {
    if (current.key === key) {
        return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
    }

    return { key, direction: key === 'name' ? 'asc' : 'desc' };
}
