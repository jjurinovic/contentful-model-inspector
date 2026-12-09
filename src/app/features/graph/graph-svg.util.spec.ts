import type { GraphSnapshot } from './cytoscape-graph';
import { escapeXml, snapshotToSvg } from './graph-svg.util';
import type { GraphPalette } from './graph-style.util';

const palette: GraphPalette = {
    bg: '#fff',
    node: '#fafafa',
    text: '#111',
    muted: '#666',
    border: '#888',
    accent: '#00f',
    accentSoft: '#eef',
    error: '#c00',
    warning: '#a60',
    info: '#33a',
    highlight: '#ff0',
};

const snapshot: GraphSnapshot = {
    bounds: { x1: 0, y1: 0, w: 400, h: 100 },
    nodes: [
        {
            id: 'a',
            label: 'Page <A>\n3 fields',
            severity: 'warning',
            x: 85,
            y: 50,
            width: 170,
            height: 52,
        },
        { id: 'b', label: 'Hero', severity: 'none', x: 315, y: 50, width: 170, height: 52 },
    ],
    edges: [
        {
            id: 'a.x->b',
            label: 'x',
            via: 'link',
            self: false,
            source: { x: 170, y: 50 },
            target: { x: 230, y: 50 },
            controlPoints: [],
        },
        {
            id: 'a.y->b',
            label: 'y',
            via: 'richText',
            self: false,
            source: { x: 170, y: 50 },
            target: { x: 230, y: 50 },
            controlPoints: [{ x: 200, y: 30 }],
        },
        {
            id: 'b.z->b',
            label: 'z',
            via: 'link',
            self: true,
            source: { x: 315, y: 24 },
            target: { x: 330, y: 24 },
            controlPoints: [
                { x: 300, y: 0 },
                { x: 345, y: 0 },
            ],
        },
    ],
};

describe('snapshotToSvg', () => {
    const svg = snapshotToSvg(snapshot, palette, 'Model & graph');
    const doc = new DOMParser().parseFromString(svg, 'image/svg+xml');

    it('produces well-formed SVG with a padded viewBox and title', () => {
        expect(doc.querySelector('parsererror')).toBeNull();
        expect(doc.documentElement.getAttribute('viewBox')).toBe('-24 -24 448 148');
        expect(doc.querySelector('svg > title')?.textContent).toBe('Model & graph');
    });

    it('draws nodes with escaped multi-line labels and severity strokes', () => {
        const rects = doc.querySelectorAll('.nodes rect');
        expect(rects).toHaveLength(2);
        expect(rects[0]?.getAttribute('stroke')).toBe('#a60');
        expect(rects[0]?.getAttribute('stroke-dasharray')).toBe('6 4');
        expect(rects[1]?.getAttribute('stroke')).toBe('#888');
        const tspans = [...doc.querySelectorAll('.nodes text')][0]?.querySelectorAll('tspan');
        expect([...(tspans ?? [])].map((t) => t.textContent)).toEqual(['Page <A>', '3 fields']);
    });

    it('draws straight, quadratic and cubic edges with arrows', () => {
        const paths = [...doc.querySelectorAll('.edges path')].map((p) => p.getAttribute('d'));
        expect(paths[0]).toBe('M170,50 L230,50');
        expect(paths[1]).toBe('M170,50 Q200,30 230,50');
        expect(paths[2]).toBe('M315,24 C300,0 345,0 330,24');
        expect(doc.querySelectorAll('.edges path[marker-end="url(#arrow)"]')).toHaveLength(3);
        expect(doc.querySelectorAll('.edges path[stroke-dasharray]')).toHaveLength(1);
    });
});

describe('escapeXml', () => {
    it('escapes all XML special characters', () => {
        expect(escapeXml(`<a href="x">'&'</a>`)).toBe(
            '&lt;a href=&quot;x&quot;&gt;&apos;&amp;&apos;&lt;/a&gt;',
        );
    });
});
