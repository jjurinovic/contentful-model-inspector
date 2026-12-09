import type { GraphSnapshot } from './cytoscape-graph';
import type { GraphPalette } from './graph-style.util';

const PADDING = 24;
const FONT = 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif';

export function escapeXml(text: string): string {
    return text
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&apos;');
}

const n = (v: number) => Number(v.toFixed(1));

function edgePath(edge: GraphSnapshot['edges'][number]): string {
    const { source: s, target: t, controlPoints: cp } = edge;
    const [c1, c2] = cp;

    if (c1 && c2)
        return `M${n(s.x)},${n(s.y)} C${n(c1.x)},${n(c1.y)} ${n(c2.x)},${n(c2.y)} ${n(t.x)},${n(t.y)}`;

    if (c1) return `M${n(s.x)},${n(s.y)} Q${n(c1.x)},${n(c1.y)} ${n(t.x)},${n(t.y)}`;

    return `M${n(s.x)},${n(s.y)} L${n(t.x)},${n(t.y)}`;
}

function severityStroke(
    severity: string,
    p: GraphPalette,
): { color: string; width: number; dash: string | null } {
    switch (severity) {
        case 'error':
            return { color: p.error, width: 3, dash: null };
        case 'warning':
            return { color: p.warning, width: 2.5, dash: '6 4' };
        case 'info':
            return { color: p.info, width: 2, dash: null };
        default:
            return { color: p.border, width: 1.5, dash: null };
    }
}

/**
 * Serialises a laid-out graph to a standalone SVG document. We render from
 * Cytoscape's computed positions instead of using a plugin, which keeps the
 * output simple, dependency-free and editable in design tools.
 */
export function snapshotToSvg(
    snapshot: GraphSnapshot,
    palette: GraphPalette,
    title: string,
): string {
    const { x1, y1, w, h } = snapshot.bounds;
    const vx = n(x1 - PADDING);
    const vy = n(y1 - PADDING);
    const vw = n(w + PADDING * 2);
    const vh = n(h + PADDING * 2);

    const edges = snapshot.edges.map((e) => {
        const dash = e.via === 'richText' ? ' stroke-dasharray="5 4"' : '';

        return `    <path d="${edgePath(e)}" fill="none" stroke="${palette.border}" stroke-width="1.5"${dash} marker-end="url(#arrow)"><title>${escapeXml(e.label)}</title></path>`;
    });

    const nodes = snapshot.nodes.map((node) => {
        const stroke = severityStroke(node.severity, palette);
        const dash = stroke.dash ? ` stroke-dasharray="${stroke.dash}"` : '';
        const [name = '', ...rest] = node.label.split('\n');
        const lines = [name, ...rest];
        const lineHeight = 16;
        const firstY = node.y - ((lines.length - 1) * lineHeight) / 2;
        const tspans = lines
            .map(
                (line, i) =>
                    `<tspan x="${n(node.x)}" y="${n(firstY + i * lineHeight)}"${i === 0 ? ' font-weight="600"' : ` fill="${palette.muted}"`}>${escapeXml(line)}</tspan>`,
            )
            .join('');

        return [
            `    <g>`,
            `      <rect x="${n(node.x - node.width / 2)}" y="${n(node.y - node.height / 2)}" width="${n(node.width)}" height="${n(node.height)}" rx="6" fill="${palette.node}" stroke="${stroke.color}" stroke-width="${stroke.width}"${dash}/>`,
            `      <text text-anchor="middle" dominant-baseline="central" font-size="12" fill="${palette.text}">${tspans}</text>`,
            `    </g>`,
        ].join('\n');
    });

    return [
        `<?xml version="1.0" encoding="UTF-8"?>`,
        `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${vx} ${vy} ${vw} ${vh}" width="${vw}" height="${vh}" font-family="${FONT}" role="img">`,
        `  <title>${escapeXml(title)}</title>`,
        `  <defs>`,
        `    <marker id="arrow" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">`,
        `      <path d="M0,0 L10,5 L0,10 z" fill="${palette.border}"/>`,
        `    </marker>`,
        `  </defs>`,
        `  <rect x="${vx}" y="${vy}" width="${vw}" height="${vh}" fill="${palette.bg}"/>`,
        `  <g class="edges">`,
        ...edges,
        `  </g>`,
        `  <g class="nodes">`,
        ...nodes,
        `  </g>`,
        `</svg>`,
        '',
    ].join('\n');
}
