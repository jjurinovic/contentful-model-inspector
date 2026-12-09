import type { StylesheetJson } from 'cytoscape';

/** Concrete colors for the canvas; read from CSS custom properties so the graph follows the theme. */
export interface GraphPalette {
    readonly bg: string;
    readonly node: string;
    readonly text: string;
    readonly muted: string;
    readonly border: string;
    readonly accent: string;
    readonly accentSoft: string;
    readonly error: string;
    readonly warning: string;
    readonly info: string;
    readonly highlight: string;
}

const PALETTE_VARS: Record<keyof GraphPalette, string> = {
    bg: '--color-bg',
    node: '--color-surface-raised',
    text: '--color-text',
    muted: '--color-text-muted',
    border: '--color-border-strong',
    accent: '--color-accent',
    accentSoft: '--color-accent-soft',
    error: '--color-error',
    warning: '--color-warning',
    info: '--color-info',
    highlight: '--color-highlight',
};

export function readPalette(element: Element): GraphPalette {
    const styles = getComputedStyle(element);
    const read = (name: string, fallback: string) =>
        styles.getPropertyValue(name).trim() || fallback;

    return {
        bg: read(PALETTE_VARS.bg, '#ffffff'),
        node: read(PALETTE_VARS.node, '#ffffff'),
        text: read(PALETTE_VARS.text, '#1f2328'),
        muted: read(PALETTE_VARS.muted, '#59636e'),
        border: read(PALETTE_VARS.border, '#818b98'),
        accent: read(PALETTE_VARS.accent, '#0a5cc2'),
        accentSoft: read(PALETTE_VARS.accentSoft, '#ddf4ff'),
        error: read(PALETTE_VARS.error, '#b42318'),
        warning: read(PALETTE_VARS.warning, '#8a5300'),
        info: read(PALETTE_VARS.info, '#3451b2'),
        highlight: read(PALETTE_VARS.highlight, '#fff1b8'),
    };
}

export const NODE_WIDTH = 170;
export const NODE_HEIGHT = 52;

export function buildGraphStyle(p: GraphPalette): StylesheetJson {
    return [
        {
            selector: 'node',
            style: {
                shape: 'round-rectangle',
                width: NODE_WIDTH,
                height: NODE_HEIGHT,
                'background-color': p.node,
                'border-width': 1.5,
                'border-color': p.border,
                label: 'data(label)',
                color: p.text,
                'font-size': 12,
                'font-family': 'system-ui, -apple-system, Segoe UI, Roboto, sans-serif',
                'text-wrap': 'wrap',
                'text-max-width': `${NODE_WIDTH - 16}px`,
                'text-valign': 'center',
                'text-halign': 'center',
                'line-height': 1.35,
            },
        },
        {
            selector: 'node[severity = "info"]',
            style: { 'border-color': p.info, 'border-width': 2 },
        },
        {
            selector: 'node[severity = "warning"]',
            style: { 'border-color': p.warning, 'border-width': 2.5, 'border-style': 'dashed' },
        },
        {
            selector: 'node[severity = "error"]',
            style: { 'border-color': p.error, 'border-width': 3 },
        },
        {
            selector: 'edge',
            style: {
                width: 1.5,
                'curve-style': 'bezier',
                'line-color': p.border,
                'target-arrow-color': p.border,
                'target-arrow-shape': 'triangle',
                'arrow-scale': 1.1,
                'font-size': 10,
                color: p.muted,
                'text-background-color': p.bg,
                'text-background-opacity': 1,
                'text-background-padding': '2px',
                'text-rotation': 'autorotate',
            },
        },
        { selector: 'edge[via = "richText"]', style: { 'line-style': 'dashed' } },
        {
            selector: 'edge[?self]',
            style: {
                'loop-direction': '0deg',
                'loop-sweep': '-50deg',
                'control-point-step-size': 70,
            },
        },
        { selector: '.match', style: { 'background-color': p.highlight } },
        { selector: '.dimmed', style: { opacity: 0.25 } },
        { selector: '.faded', style: { opacity: 0.15 } },
        {
            selector: 'edge.neighbour',
            style: {
                'line-color': p.accent,
                'target-arrow-color': p.accent,
                width: 2.5,
                label: 'data(label)',
                color: p.text,
                'z-index': 10,
            },
        },
        { selector: 'node.neighbour', style: { 'border-color': p.accent } },
        {
            selector: 'node:selected',
            style: {
                'background-color': p.accentSoft,
                'border-color': p.accent,
                'border-width': 4,
                'border-style': 'solid',
            },
        },
        {
            selector: 'node.keyboard-focus',
            style: { 'overlay-color': p.accent, 'overlay-opacity': 0.15, 'overlay-padding': 6 },
        },
    ];
}
