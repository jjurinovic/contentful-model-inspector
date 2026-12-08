import { findCycles } from '../../graph/graph-algorithms';
import { defineRule, type LintFinding } from '../lint-rule';

export const circularReference = defineRule({
    id: 'circular-reference',
    severity: 'warning',
    title: 'Circular reference chain',
    docs:
        'Content types reference each other in a loop. Resolving links (e.g. with the ' +
        '"include" parameter or GraphQL) can then fetch the same entries repeatedly, and ' +
        'naive recursive renderers never terminate. Break the loop or make sure clients ' +
        'limit the depth. A type that references itself (e.g. a category with a parent) is ' +
        'a common tree pattern and reported as info.',
    check: ({ graph }) =>
        findCycles(graph).map((cycle): LintFinding => {
            const contentTypeId = cycle.members[0] ?? '';
            const chain = cycle.path.join(' → ');

            return cycle.isSelfReference
                ? {
                      contentTypeId,
                      severity: 'info',
                      messageId: 'self',
                      message: `"${contentTypeId}" references itself.`,
                      params: { contentType: contentTypeId },
                  }
                : {
                      contentTypeId,
                      related: cycle.members.slice(1),
                      message: `Circular reference: ${chain}.`,
                      params: { chain, count: cycle.members.length },
                  };
        }),
});
