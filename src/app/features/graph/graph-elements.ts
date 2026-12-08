import type { ReferenceGraph } from '../../core/graph/reference-graph';
import type { LintIssue, LintSeverity } from '../../core/linter';
import { SEVERITY_ORDER } from '../../core/linter';
import type { ReferenceSource } from '../../core/model/content-model';

export interface GraphNodeData {
    readonly id: string;
    readonly label: string;
    readonly name: string;
    readonly fieldCount: number;
    readonly issueCount: number;
    readonly severity: LintSeverity | 'none';
}

export interface GraphEdgeData {
    readonly id: string;
    readonly source: string;
    readonly target: string;
    readonly label: string;
    readonly via: ReferenceSource;
    readonly self: boolean;
}

export type GraphElement =
    | { readonly group: 'nodes'; readonly data: GraphNodeData }
    | { readonly group: 'edges'; readonly data: GraphEdgeData };

export interface NodeLabels {
    readonly fields: (count: number) => string;
    readonly issues: (count: number) => string;
}

/** Maps the reference graph to Cytoscape element definitions. Pure. */
export function toGraphElements(
    graph: ReferenceGraph,
    issuesByType: ReadonlyMap<string, readonly LintIssue[]>,
    labels: NodeLabels,
): GraphElement[] {
    const nodes: GraphElement[] = graph.nodeIds.map((id) => {
        const ct = graph.contentTypeById.get(id);
        const issues = issuesByType.get(id) ?? [];
        const fieldCount = ct?.fields.length ?? 0;
        const meta = [labels.fields(fieldCount)];

        if (issues.length > 0) meta.push(labels.issues(issues.length));

        return {
            group: 'nodes',
            data: {
                id,
                name: ct?.name ?? id,
                label: `${ct?.name ?? id}\n${meta.join(' · ')}`,
                fieldCount,
                issueCount: issues.length,
                severity:
                    SEVERITY_ORDER.find((s) => issues.some((i) => i.severity === s)) ?? 'none',
            },
        };
    });

    const edges: GraphElement[] = graph.edges.map((edge) => ({
        group: 'edges',
        data: {
            id: edge.id,
            source: edge.source,
            target: edge.target,
            label: edge.fieldId,
            via: edge.via,
            self: edge.source === edge.target,
        },
    }));

    return [...nodes, ...edges];
}

/** Next/previous id in a list, wrapping around. Used for keyboard navigation. */
export function stepThrough(
    ids: readonly string[],
    current: string | null,
    delta: 1 | -1,
): string | null {
    if (ids.length === 0) return null;

    const index = current === null ? -1 : ids.indexOf(current);

    if (index === -1) return delta === 1 ? (ids[0] ?? null) : (ids.at(-1) ?? null);

    return ids[(index + delta + ids.length) % ids.length] ?? null;
}
