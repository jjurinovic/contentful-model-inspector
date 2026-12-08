import type { ContentModel, ContentType, ReferenceSource } from '../model/content-model';

/** A directed reference from one content type to another, declared by one field. */
export interface ReferenceEdge {
    readonly id: string;
    readonly source: string;
    readonly target: string;
    readonly fieldId: string;
    readonly fieldName: string;
    readonly via: ReferenceSource;
}

export interface ReferenceGraph {
    readonly nodeIds: readonly string[];
    readonly edges: readonly ReferenceEdge[];
    readonly outgoing: ReadonlyMap<string, readonly ReferenceEdge[]>;
    readonly incoming: ReadonlyMap<string, readonly ReferenceEdge[]>;
    readonly contentTypeById: ReadonlyMap<string, ContentType>;
    readonly hasUnrestrictedReferences: boolean;
}

/**
 * Builds a directed graph of entry references between content types.
 * Asset links, unrestricted references and targets missing from the model
 * produce no edges.
 */
export function buildReferenceGraph(model: ContentModel): ReferenceGraph {
    const contentTypeById = new Map(model.contentTypes.map((ct) => [ct.id, ct]));
    const outgoing = new Map<string, ReferenceEdge[]>();
    const incoming = new Map<string, ReferenceEdge[]>();

    for (const ct of model.contentTypes) {
        outgoing.set(ct.id, []);
        incoming.set(ct.id, []);
    }

    const edges: ReferenceEdge[] = [];
    let hasUnrestrictedReferences = false;

    for (const ct of model.contentTypes) {
        for (const field of ct.fields) {
            const ref = field.reference;

            if (ref?.linkType !== 'Entry') continue;

            if (ref.targets === null) {
                hasUnrestrictedReferences = true;
                continue;
            }

            for (const target of ref.targets) {
                if (!contentTypeById.has(target)) continue;

                const edge: ReferenceEdge = {
                    id: `${ct.id}.${field.id}->${target}`,
                    source: ct.id,
                    target,
                    fieldId: field.id,
                    fieldName: field.name,
                    via: ref.source,
                };
                edges.push(edge);
                outgoing.get(ct.id)?.push(edge);
                incoming.get(target)?.push(edge);
            }
        }
    }

    return {
        nodeIds: model.contentTypes.map((ct) => ct.id),
        edges,
        outgoing,
        incoming,
        contentTypeById,
        hasUnrestrictedReferences,
    };
}

/** Distinct content type ids that `id` references (excluding duplicates from multiple fields). */
export function successors(graph: ReferenceGraph, id: string): string[] {
    return [...new Set((graph.outgoing.get(id) ?? []).map((e) => e.target))];
}

/** Distinct content type ids that reference `id`. */
export function predecessors(graph: ReferenceGraph, id: string): string[] {
    return [...new Set((graph.incoming.get(id) ?? []).map((e) => e.source))];
}
