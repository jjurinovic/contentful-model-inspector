import { buildReferenceGraph } from '../../core/graph/reference-graph';
import { runLint } from '../../core/linter';
import { contentType, field, model, ref } from '../../core/testing/model-builders';
import { stepThrough, toGraphElements } from './graph-elements.util';

const labels = { fields: (n: number) => `${n} f`, issues: (n: number) => `${n} i` };

describe('toGraphElements', () => {
    const m = model([
        contentType('page', [
            field('title'),
            ref('blocks', ['hero'], 'array'),
            ref('body', ['hero'], 'richText'),
        ]),
        contentType('hero', [field('title'), ref('next', ['hero'])], { displayField: null }),
    ]);
    const graph = buildReferenceGraph(m);
    const issues = runLint(m);
    const byType = new Map<string, typeof issues>();

    for (const i of issues)
        byType.set(i.contentTypeId, [...(byType.get(i.contentTypeId) ?? []), i]);

    const elements = toGraphElements(graph, byType, labels);

    it('creates nodes with labels, counts and worst severity', () => {
        const nodes = elements.filter((e) => e.group === 'nodes').map((e) => e.data);
        expect(nodes[0]).toMatchObject({
            id: 'page',
            label: 'page\n3 f',
            issueCount: 0,
            severity: 'none',
        });
        expect(nodes[1]).toMatchObject({ id: 'hero', severity: 'warning' });
        expect(nodes[1]?.label).toMatch(/^hero\n2 f · \d+ i$/);
    });

    it('creates one edge per reference, marking rich text and self loops', () => {
        const edges = elements.filter((e) => e.group === 'edges').map((e) => e.data);
        expect(edges.map((e) => [e.id, e.via, 'self' in e && e.self])).toEqual([
            ['page.blocks->hero', 'array', false],
            ['page.body->hero', 'richText', false],
            ['hero.next->hero', 'link', true],
        ]);
    });
});

describe('stepThrough', () => {
    const ids = ['a', 'b', 'c'];
    it('starts at the beginning or end without a current id', () => {
        expect(stepThrough(ids, null, 1)).toBe('a');
        expect(stepThrough(ids, null, -1)).toBe('c');
        expect(stepThrough(ids, 'zzz', 1)).toBe('a');
    });
    it('wraps around', () => {
        expect(stepThrough(ids, 'c', 1)).toBe('a');
        expect(stepThrough(ids, 'a', -1)).toBe('c');
        expect(stepThrough(ids, 'a', 1)).toBe('b');
    });
    it('returns null for an empty list', () => {
        expect(stepThrough([], 'a', 1)).toBeNull();
    });
});
