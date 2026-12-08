import { referenceDepths } from '../../graph/graph-algorithms';
import { predecessors } from '../../graph/reference-graph';
import { defineRule, type LintFinding } from '../lint-rule';

export const referenceDepth = defineRule({
    id: 'reference-depth',
    severity: 'warning',
    title: 'Deep reference chain',
    docs:
        'The longest chain of references starting at this content type is longer than the ' +
        'configured threshold. Deeply nested content is hard for editors to navigate, and ' +
        'the Delivery API resolves at most 10 levels of links per request. Consider ' +
        'flattening the structure. Only the start of each over-deep chain is reported; ' +
        'cycles are collapsed and reported by "circular-reference".',
    settings: ['maxReferenceDepth'],
    check: ({ graph, settings }) => {
        const depths = referenceDepths(graph);
        const max = settings.maxReferenceDepth;
        const depthOf = (id: string) => depths.get(id)?.depth ?? 0;

        return graph.nodeIds.flatMap((id): LintFinding[] => {
            const info = depths.get(id);

            if (!info || info.depth <= max) return [];

            // A deeper predecessor already covers this chain.
            if (predecessors(graph, id).some((p) => depthOf(p) > info.depth)) return [];

            const chain = info.chain.join(' → ');

            return [
                {
                    contentTypeId: id,
                    related: info.chain.slice(1),
                    message: `Reference chain of depth ${info.depth} exceeds ${max}: ${chain}.`,
                    params: { depth: info.depth, max, chain },
                },
            ];
        });
    },
});
