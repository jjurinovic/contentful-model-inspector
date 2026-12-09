import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    DestroyRef,
    effect,
    ElementRef,
    inject,
    input,
    output,
    signal,
    untracked,
} from '@angular/core';
import cytoscape, { type Core, type StylesheetJson } from 'cytoscape';
import dagre from 'cytoscape-dagre';
import type { FocusRequest } from '../../state/model.store';
import type { GraphElement } from './graph-elements.util';

cytoscape.use(dagre);

export type LayoutDirection = 'TB' | 'LR';

/** Positions and sizes after layout, used for SVG export. */
export interface GraphSnapshot {
    readonly nodes: readonly {
        readonly id: string;
        readonly label: string;
        readonly severity: string;
        readonly x: number;
        readonly y: number;
        readonly width: number;
        readonly height: number;
    }[];
    readonly edges: readonly {
        readonly id: string;
        readonly label: string;
        readonly via: string;
        readonly self: boolean;
        readonly source: { x: number; y: number };
        readonly target: { x: number; y: number };
        readonly controlPoints: readonly { x: number; y: number }[];
    }[];
    readonly bounds: {
        readonly x1: number;
        readonly y1: number;
        readonly w: number;
        readonly h: number;
    };
}

/**
 * Thin, typed Angular wrapper around a Cytoscape instance. It owns the
 * instance lifecycle and maps signal inputs to imperative Cytoscape calls;
 * it knows nothing about content models.
 */
@Component({
    selector: 'app-cytoscape-graph',
    template: '',
    styles: `
        :host {
            display: block;
            width: 100%;
            height: 100%;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CytoscapeGraph {
    readonly elements = input.required<readonly GraphElement[]>();
    readonly stylesheet = input.required<StylesheetJson>();
    readonly direction = input<LayoutDirection>('LR');
    readonly selectedId = input<string | null>(null);
    /** Ids to emphasise (others are dimmed); `null` disables highlighting. */
    readonly highlightIds = input<ReadonlySet<string> | null>(null);
    readonly focusRequest = input<FocusRequest | null>(null);
    readonly animate = input(true);

    readonly nodeClick = output<string | null>();

    private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

    private readonly destroyRef = inject(DestroyRef);

    private cy: Core | null = null;

    private readonly ready = signal(false);

    constructor() {
        afterNextRender(() => {
            this.cy = cytoscape({
                container: this.host,
                style: untracked(this.stylesheet),
                minZoom: 0.1,
                maxZoom: 3,
                boxSelectionEnabled: false,
                selectionType: 'single',
            });
            this.cy.on('tap', 'node', (event) => this.nodeClick.emit(event.target.id() as string));
            this.cy.on('tap', (event) => {
                if (event.target === this.cy) this.nodeClick.emit(null);
            });
            // Keep selection under our control (driven by the `selectedId` input).
            this.cy.autounselectify(true);
            const observer = new ResizeObserver(() => this.cy?.resize());
            observer.observe(this.host);
            this.destroyRef.onDestroy(() => observer.disconnect());
            this.ready.set(true);
        });

        effect(() => {
            if (!this.ready()) return;

            const elements = this.elements();
            const direction = this.direction();
            untracked(() => this.rebuild(elements, direction));
        });

        effect(() => {
            if (!this.ready()) return;

            this.cy?.style(this.stylesheet());
        });

        effect(() => {
            if (!this.ready()) return;

            this.applySelection(this.selectedId());
        });

        effect(() => {
            if (!this.ready()) return;

            this.applyHighlight(this.highlightIds());
        });

        effect(() => {
            if (!this.ready()) return;

            const request = this.focusRequest();

            if (request) untracked(() => this.center(request.id));
        });

        this.destroyRef.onDestroy(() => {
            this.cy?.destroy();
            this.cy = null;
        });
    }

    fit(): void {
        this.cy?.animate(
            { fit: { eles: this.cy.elements(), padding: 30 } },
            { duration: this.duration() },
        );
    }

    zoomBy(factor: number): void {
        const cy = this.cy;

        if (!cy) return;

        const center = { x: cy.width() / 2, y: cy.height() / 2 };
        cy.zoom({ level: cy.zoom() * factor, renderedPosition: center });
    }

    /** Full-graph PNG at 2× resolution. */
    async exportPng(background: string): Promise<Blob | null> {
        if (!this.cy) return null;

        return this.cy.png({ output: 'blob-promise', full: true, scale: 2, bg: background });
    }

    snapshot(): GraphSnapshot | null {
        const cy = this.cy;

        if (!cy) return null;

        const bb = cy.elements().boundingBox({});

        return {
            bounds: { x1: bb.x1, y1: bb.y1, w: bb.w, h: bb.h },
            nodes: cy.nodes().map((n) => ({
                id: n.id(),
                label: String(n.data('label')),
                severity: String(n.data('severity')),
                x: n.position('x'),
                y: n.position('y'),
                width: n.width(),
                height: n.height(),
            })),
            edges: cy.edges().map((e) => ({
                id: e.id(),
                label: String(e.data('label')),
                via: String(e.data('via')),
                self: e.data('self') === true,
                source: e.sourceEndpoint(),
                target: e.targetEndpoint(),
                controlPoints: e.controlPoints() ?? [],
            })),
        };
    }

    private duration(): number {
        return untracked(this.animate) ? 250 : 0;
    }

    private rebuild(elements: readonly GraphElement[], direction: LayoutDirection): void {
        const cy = this.cy;

        if (!cy) return;

        cy.batch(() => {
            cy.elements().remove();
            cy.add([...elements]);
        });
        cy.layout({
            name: 'dagre',
            rankDir: direction,
            nodeSep: 30,
            rankSep: 90,
            edgeSep: 12,
            padding: 30,
            fit: true,
            animate: false,
        } as cytoscape.LayoutOptions).run();
        this.applySelection(untracked(this.selectedId));
        this.applyHighlight(untracked(this.highlightIds));
    }

    private applySelection(id: string | null): void {
        const cy = this.cy;

        if (!cy) return;

        cy.batch(() => {
            cy.elements().removeClass('neighbour faded');
            cy.autounselectify(false);
            cy.elements().unselect();
            const node = id ? cy.getElementById(id) : null;

            if (node && node.nonempty()) {
                node.select();
                const hood = node.closedNeighborhood();
                hood.addClass('neighbour');
                node.removeClass('neighbour');
                cy.elements().not(hood).addClass('faded');
            }

            cy.autounselectify(true);
        });
    }

    private applyHighlight(ids: ReadonlySet<string> | null): void {
        const cy = this.cy;

        if (!cy) return;

        cy.batch(() => {
            cy.elements().removeClass('match dimmed');

            if (!ids) return;

            cy.nodes().forEach((n) => {
                n.addClass(ids.has(n.id()) ? 'match' : 'dimmed');
            });
            cy.edges().forEach((e) => {
                if (!ids.has(e.source().id()) && !ids.has(e.target().id())) e.addClass('dimmed');
            });
        });
    }

    private center(id: string): void {
        // Wait a frame: selecting often opens a side panel that resizes the container.
        requestAnimationFrame(() => {
            const cy = this.cy;
            const node = cy?.getElementById(id);

            if (!cy || !node || node.empty()) return;

            cy.resize();
            cy.stop();
            cy.animate(
                { center: { eles: node }, zoom: Math.max(cy.zoom(), 1) },
                { duration: this.duration() },
            );
        });
    }
}
