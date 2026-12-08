import type { ContentType } from '../../model/content-model';
import { predecessors } from '../../graph/reference-graph';
import { defineRule, type LintFinding } from '../lint-rule';

/** Fields whose presence suggests an entry is addressable on its own (has a URL). */
const ROUTABLE_FIELD_IDS = new Set(['slug', 'url', 'path', 'route']);

function looksTopLevel(ct: ContentType, patterns: readonly string[]): boolean {
    const id = ct.id.toLowerCase();

    return (
        patterns.some((p) => id.includes(p.toLowerCase())) ||
        ct.fields.some((f) => ROUTABLE_FIELD_IDS.has(f.id.toLowerCase()))
    );
}

export const orphanedContentType = defineRule({
    id: 'orphaned-content-type',
    severity: 'warning',
    title: 'Orphaned content type',
    docs:
        'No other content type references this one, and it does not look like a top-level ' +
        'entry point (no slug/url field, and its id does not match a top-level pattern from ' +
        'the settings). It may be unused, or the references to it may be missing validations. ' +
        'If the model has unrestricted references, the finding is downgraded to info because ' +
        'those could still point here. Add the id to the top-level patterns to silence it.',
    settings: ['topLevelPatterns'],
    check: ({ model, graph, settings }) =>
        model.contentTypes.flatMap((ct): LintFinding[] => {
            const referencedByOthers = predecessors(graph, ct.id).some((p) => p !== ct.id);

            if (referencedByOthers || looksTopLevel(ct, settings.topLevelPatterns)) return [];

            const uncertain = graph.hasUnrestrictedReferences;

            return [
                {
                    contentTypeId: ct.id,
                    ...(uncertain ? { severity: 'info' as const, messageId: 'uncertain' } : {}),
                    message: uncertain
                        ? `"${ct.id}" is not referenced by any validated reference (unrestricted references might still point to it).`
                        : `"${ct.id}" is not referenced by any other content type.`,
                    params: { contentType: ct.id },
                },
            ];
        }),
});
