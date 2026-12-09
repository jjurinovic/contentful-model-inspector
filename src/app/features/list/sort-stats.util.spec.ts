import type { ContentTypeStats } from '../../state/model.store';
import { nextSort, sortStats } from './sort-stats.util';

const row = (name: string, fieldCount: number, issueCount = 0): ContentTypeStats => ({
    id: name.toLowerCase(),
    name,
    fieldCount,
    incoming: 0,
    outgoing: 0,
    issueCount,
    worstSeverity: null,
});

describe('sortStats', () => {
    const rows = [row('beta', 3, 1), row('Alpha', 3, 2), row('item10', 1), row('item2', 5)];

    it('sorts names case-insensitively and numerically', () => {
        expect(sortStats(rows, { key: 'name', direction: 'asc' }).map((r) => r.name)).toEqual([
            'Alpha',
            'beta',
            'item2',
            'item10',
        ]);
    });

    it('sorts numbers and breaks ties by name', () => {
        expect(
            sortStats(rows, { key: 'fieldCount', direction: 'desc' }).map((r) => r.name),
        ).toEqual(['item2', 'Alpha', 'beta', 'item10']);
    });

    it('does not mutate the input', () => {
        const copy = [...rows];
        sortStats(rows, { key: 'issueCount', direction: 'asc' });
        expect(rows).toEqual(copy);
    });
});

describe('nextSort', () => {
    it('toggles direction on the same column', () => {
        expect(nextSort({ key: 'name', direction: 'asc' }, 'name')).toEqual({
            key: 'name',
            direction: 'desc',
        });
    });

    it('starts numeric columns descending and name ascending', () => {
        expect(nextSort({ key: 'name', direction: 'asc' }, 'issueCount').direction).toBe('desc');
        expect(nextSort({ key: 'issueCount', direction: 'asc' }, 'name').direction).toBe('asc');
    });
});
