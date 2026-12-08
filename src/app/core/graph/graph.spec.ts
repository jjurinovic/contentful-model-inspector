import { contentType, field, model, ref } from '../testing/model-builders';
import { findCycles, referenceDepths, stronglyConnectedComponents } from './graph-algorithms';
import { buildReferenceGraph, predecessors, successors } from './reference-graph';

describe('buildReferenceGraph', () => {
    const m = model([
        contentType('page', [
            field('title'),
            ref('sections', ['hero', 'faq'], 'array'),
            ref('seo', ['seo']),
        ]),
        contentType('hero', [
            field('title'),
            ref('cta', ['page']),
            field('image', {
                type: 'Link',
                reference: { linkType: 'Asset', source: 'link', targets: null },
            }),
        ]),
        contentType('faq', [field('q'), ref('body', ['hero'], 'richText')]),
        contentType('seo'),
        contentType('loose', [
            field('title'),
            ref('anything', null),
            ref('ghost', ['doesNotExist']),
        ]),
    ]);
    const graph = buildReferenceGraph(m);

    it('creates one edge per (field, target) pair with stable ids', () => {
        expect(graph.edges.map((e) => e.id)).toEqual([
            'page.sections->hero',
            'page.sections->faq',
            'page.seo->seo',
            'hero.cta->page',
            'faq.body->hero',
        ]);
        expect(graph.edges[4]?.via).toBe('richText');
    });

    it('ignores assets, unrestricted and dangling references', () => {
        expect(graph.outgoing.get('loose')).toEqual([]);
        expect(graph.hasUnrestrictedReferences).toBe(true);
    });

    it('indexes incoming and outgoing edges for every node', () => {
        expect(successors(graph, 'page')).toEqual(['hero', 'faq', 'seo']);
        expect(predecessors(graph, 'hero')).toEqual(['page', 'faq']);
        expect(predecessors(graph, 'loose')).toEqual([]);
        expect(graph.nodeIds).toHaveLength(5);
    });

    it('dedupes successors when several fields point to the same type', () => {
        const g = buildReferenceGraph(
            model([contentType('a', [ref('x', ['b']), ref('y', ['b'])]), contentType('b')]),
        );
        expect(g.edges).toHaveLength(2);
        expect(successors(g, 'a')).toEqual(['b']);
    });

    it('reports no unrestricted references when every link is constrained', () => {
        expect(buildReferenceGraph(model([contentType('a')])).hasUnrestrictedReferences).toBe(
            false,
        );
    });
});

describe('graph algorithms', () => {
    const chain = (...ids: string[]) =>
        ids.map((id, i) =>
            contentType(
                id,
                ids[i + 1] ? [field('title'), ref('next', [ids[i + 1]!])] : [field('title')],
            ),
        );

    it('finds strongly connected components', () => {
        const g = buildReferenceGraph(
            model([
                contentType('a', [ref('x', ['b'])]),
                contentType('b', [ref('x', ['c'])]),
                contentType('c', [ref('x', ['a', 'd'])]),
                contentType('d'),
            ]),
        );
        const sccs = stronglyConnectedComponents(g).map((c) => [...c].sort());
        expect(sccs).toContainEqual(['a', 'b', 'c']);
        expect(sccs).toContainEqual(['d']);
    });

    describe('findCycles', () => {
        it('returns nothing for an acyclic graph', () => {
            expect(findCycles(buildReferenceGraph(model(chain('a', 'b', 'c'))))).toEqual([]);
        });

        it('detects self references separately', () => {
            const g = buildReferenceGraph(
                model([contentType('category', [ref('parent', ['category'])])]),
            );
            expect(findCycles(g)).toEqual([
                { members: ['category'], path: ['category', 'category'], isSelfReference: true },
            ]);
        });

        it('returns a concrete closed path for multi-node cycles', () => {
            const g = buildReferenceGraph(
                model([
                    contentType('a', [ref('x', ['b'])]),
                    contentType('b', [ref('x', ['c'])]),
                    contentType('c', [ref('x', ['a'])]),
                ]),
            );
            expect(findCycles(g)).toEqual([
                { members: ['a', 'b', 'c'], path: ['a', 'b', 'c', 'a'], isSelfReference: false },
            ]);
        });

        it('reports separate components separately, in model order', () => {
            const g = buildReferenceGraph(
                model([
                    contentType('x', [ref('r', ['y'])]),
                    contentType('y', [ref('r', ['x'])]),
                    contentType('a', [ref('r', ['b'])]),
                    contentType('b', [ref('r', ['a'])]),
                ]),
            );
            expect(findCycles(g).map((c) => c.members)).toEqual([
                ['x', 'y'],
                ['a', 'b'],
            ]);
        });

        it('handles very long chains without stack overflow', () => {
            const ids = Array.from({ length: 5000 }, (_, i) => `t${i}`);
            const types = chain(...ids);
            types[types.length - 1] = contentType(ids.at(-1)!, [ref('back', ['t0'])]);
            const cycles = findCycles(buildReferenceGraph(model(types)));
            expect(cycles).toHaveLength(1);
            expect(cycles[0]?.members).toHaveLength(5000);
        });
    });

    describe('referenceDepths', () => {
        it('computes longest chains in a DAG', () => {
            const g = buildReferenceGraph(
                model([
                    contentType('page', [ref('a', ['section']), ref('b', ['card'])]),
                    contentType('section', [ref('cards', ['card'], 'array')]),
                    contentType('card', [ref('cta', ['button'])]),
                    contentType('button'),
                ]),
            );
            const depths = referenceDepths(g);
            expect(depths.get('page')).toEqual({
                depth: 3,
                chain: ['page', 'section', 'card', 'button'],
            });
            expect(depths.get('card')?.depth).toBe(1);
            expect(depths.get('button')).toEqual({ depth: 0, chain: ['button'] });
        });

        it('stays finite with cycles by collapsing them', () => {
            const g = buildReferenceGraph(
                model([
                    contentType('a', [ref('x', ['b'])]),
                    contentType('b', [ref('x', ['a', 'c'])]),
                    contentType('c'),
                ]),
            );
            const depths = referenceDepths(g);
            expect(depths.get('a')?.depth).toBe(1);
            expect(depths.get('b')?.depth).toBe(1);
            expect(depths.get('a')?.chain).toEqual(['a', 'b', 'c']);
        });
    });
});
