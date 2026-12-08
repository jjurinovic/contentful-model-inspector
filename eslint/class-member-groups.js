// @ts-check

/**
 * Groups class fields by what initialises them (input, output, query, inject,
 * signal, computed, other). Consecutive single-line fields of the same group
 * stay together without a blank line; a new group, a multi-line field or any
 * non-field member is separated by exactly one blank line. Groups other than
 * `other` must be contiguous; field order is not fixed automatically because initialisers may
 * depend on earlier fields.
 */

const GROUPS = {
    input: 'input',
    model: 'input',
    output: 'output',
    outputFromObservable: 'output',
    viewChild: 'query',
    viewChildren: 'query',
    contentChild: 'query',
    contentChildren: 'query',
    inject: 'inject',
    signal: 'signal',
    linkedSignal: 'signal',
    computed: 'computed',
};

/** @param {import('estree').Node | null | undefined} node */
function calleeName(node) {
    if (!node || node.type !== 'CallExpression') return null;
    let callee = node.callee;
    while (callee.type === 'MemberExpression') callee = callee.object;
    return callee.type === 'Identifier' ? callee.name : null;
}

/** @param {any} member */
function groupOf(member) {
    if (member.type !== 'PropertyDefinition' || member.static) return null;
    const name = calleeName(member.value);
    return (name && GROUPS[/** @type {keyof typeof GROUPS} */ (name)]) || 'other';
}

/** @type {import('eslint').Rule.RuleModule} */
module.exports = {
    meta: {
        type: 'layout',
        fixable: 'whitespace',
        schema: [],
        messages: {
            blankRequired: 'Expected a blank line before this member.',
            blankForbidden: 'Unexpected blank line between members of the same group.',
            splitGroup: "Fields of group '{{group}}' should be declared together.",
        },
    },
    create(context) {
        const source = context.sourceCode;

        return {
            /** @param {any} body */
            ClassBody(body) {
                const members = body.body;
                const closedGroups = new Set();

                for (let i = 1; i < members.length; i++) {
                    const prev = members[i - 1];
                    const curr = members[i];
                    const prevGroup = groupOf(prev);
                    const currGroup = groupOf(curr);

                    if (currGroup && prevGroup && currGroup !== prevGroup) {
                        closedGroups.add(prevGroup);

                        if (currGroup !== 'other' && closedGroups.has(currGroup)) {
                            context.report({
                                node: curr,
                                messageId: 'splitGroup',
                                data: { group: currGroup },
                            });
                        }
                    }

                    const prevEnd = source.getLastToken(prev);

                    if (!prevEnd) continue;

                    const firstOfCurr = source.getTokenAfter(prevEnd, { includeComments: true });

                    if (!firstOfCurr) continue;

                    const sameCompactGroup =
                        prevGroup !== null &&
                        prevGroup === currGroup &&
                        prev.loc.start.line === prev.loc.end.line &&
                        curr.loc.start.line === curr.loc.end.line;
                    const gap = firstOfCurr.loc.start.line - prevEnd.loc.end.line;

                    if (sameCompactGroup && gap > 1) {
                        context.report({
                            node: curr,
                            messageId: 'blankForbidden',
                            fix: (fixer) =>
                                fixer.replaceTextRange(
                                    [prevEnd.range[1], firstOfCurr.range[0]],
                                    '\n' + ' '.repeat(firstOfCurr.loc.start.column),
                                ),
                        });
                    } else if (!sameCompactGroup && gap < 2) {
                        context.report({
                            node: curr,
                            messageId: 'blankRequired',
                            fix: (fixer) => fixer.insertTextAfter(prevEnd, '\n'),
                        });
                    }
                }
            },
        };
    },
};
