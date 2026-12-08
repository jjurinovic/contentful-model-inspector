import { successors, type ReferenceGraph } from './reference-graph';

/**
 * Strongly connected components (Tarjan, iterative to avoid stack overflows on
 * large models). Returned in reverse topological order of the condensation:
 * a component appears after every component it references.
 */
export function stronglyConnectedComponents(graph: ReferenceGraph): string[][] {
    let counter = 0;
    const index = new Map<string, number>();
    const low = new Map<string, number>();
    const onStack = new Set<string>();
    const stack: string[] = [];
    const components: string[][] = [];
    const lowOf = (n: string) => low.get(n) ?? Infinity;

    for (const start of graph.nodeIds) {
        if (index.has(start)) continue;

        const work: { node: string; next: string[]; i: number }[] = [];
        const visit = (node: string) => {
            index.set(node, counter);
            low.set(node, counter);
            counter++;
            stack.push(node);
            onStack.add(node);
            work.push({ node, next: successors(graph, node), i: 0 });
        };
        visit(start);

        for (let frame = work.at(-1); frame; frame = work.at(-1)) {
            const child = frame.next[frame.i];

            if (child !== undefined) {
                frame.i++;
                const childIndex = index.get(child);

                if (childIndex === undefined) {
                    visit(child);
                } else if (onStack.has(child)) {
                    low.set(frame.node, Math.min(lowOf(frame.node), childIndex));
                }

                continue;
            }

            work.pop();
            const parent = work.at(-1);

            if (parent) low.set(parent.node, Math.min(lowOf(parent.node), lowOf(frame.node)));

            if (low.get(frame.node) === index.get(frame.node)) {
                const component: string[] = [];

                for (let member = stack.pop(); member !== undefined; member = stack.pop()) {
                    onStack.delete(member);
                    component.push(member);

                    if (member === frame.node) break;
                }

                components.push(component.reverse());
            }
        }
    }

    return components;
}

export interface Cycle {
    readonly members: readonly string[];
    readonly path: readonly string[];
    readonly isSelfReference: boolean;
}

/** Finds reference cycles: one entry per strongly connected component that contains a cycle. */
export function findCycles(graph: ReferenceGraph): Cycle[] {
    const order = new Map(graph.nodeIds.map((id, i) => [id, i]));
    const rank = (id: string | undefined) => (id === undefined ? 0 : (order.get(id) ?? 0));
    const cycles: Cycle[] = [];

    for (const component of stronglyConnectedComponents(graph)) {
        const members = [...component].sort((a, b) => rank(a) - rank(b));
        const [first] = members;

        if (first === undefined) continue;

        if (members.length > 1) {
            cycles.push({
                members,
                path: cyclePath(graph, first, new Set(members)),
                isSelfReference: false,
            });
        } else if (successors(graph, first).includes(first)) {
            cycles.push({ members, path: [first, first], isSelfReference: true });
        }
    }

    return cycles.sort((a, b) => rank(a.members[0]) - rank(b.members[0]));
}

/** Shortest cycle through `start` inside its component (BFS). */
function cyclePath(graph: ReferenceGraph, start: string, members: ReadonlySet<string>): string[] {
    const parent = new Map<string, string>();
    const queue = [start];

    // Array iterators observe elements pushed during iteration, so this is a BFS.
    for (const node of queue) {
        for (const next of successors(graph, node)) {
            if (!members.has(next)) continue;

            if (next === start) {
                const path = [start];

                for (
                    let n: string | undefined = node;
                    n !== undefined && n !== start;
                    n = parent.get(n)
                ) {
                    path.unshift(n);
                }

                return [start, ...path];
            }

            if (!parent.has(next)) {
                parent.set(next, node);
                queue.push(next);
            }
        }
    }

    return [start, start];
}

export interface DepthInfo {
    readonly depth: number;
    readonly chain: readonly string[];
}

/**
 * Longest reference chain from every content type. Cycles are collapsed:
 * members of a strongly connected component count as a single step, so the
 * result is finite. Cycles themselves are reported by a separate rule.
 */
export function referenceDepths(graph: ReferenceGraph): ReadonlyMap<string, DepthInfo> {
    const components = stronglyConnectedComponents(graph);
    const componentOf = new Map<string, number>();
    components.forEach((members, i) => members.forEach((m) => componentOf.set(m, i)));

    // Tarjan emits a component only after every component it references,
    // so a single pass in emission order sees all successors already computed.
    const componentDepth: DepthInfo[] = [];
    components.forEach((members, ci) => {
        let best: DepthInfo = { depth: 0, chain: members.slice(0, 1) };

        for (const member of members) {
            for (const next of successors(graph, member)) {
                const nextComponent = componentOf.get(next);

                if (nextComponent === undefined || nextComponent === ci) continue;

                const candidate = componentDepth[nextComponent];

                if (candidate && candidate.depth + 1 > best.depth) {
                    best = { depth: candidate.depth + 1, chain: [member, ...candidate.chain] };
                }
            }
        }

        componentDepth[ci] = best;
    });

    const result = new Map<string, DepthInfo>();

    for (const id of graph.nodeIds) {
        const ci = componentOf.get(id);
        const info = ci === undefined ? undefined : componentDepth[ci];

        if (!info) continue;

        // Inside a cycle, `id` reaches the chain's start through the component itself.
        result.set(id, {
            depth: info.depth,
            chain: info.chain[0] === id ? info.chain : [id, ...info.chain],
        });
    }

    return result;
}
