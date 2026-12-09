import { DOCUMENT } from '@angular/common';
import {
    afterNextRender,
    ChangeDetectionStrategy,
    Component,
    computed,
    type ElementRef,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { ThemeService } from '../../shared/theme/theme.service';
import { Icon } from '../../shared/ui/icon';
import { ModelStore } from '../../state/model.store';
import { CytoscapeGraph, type LayoutDirection } from './cytoscape-graph';
import { stepThrough, toGraphElements } from './graph-elements.util';
import { snapshotToSvg } from './graph-svg.util';
import { buildGraphStyle, readPalette } from './graph-style.util';
import { baseName, downloadBlob, downloadText } from '../../shared/download';

@Component({
    selector: 'app-graph-view',
    imports: [CytoscapeGraph, Icon],
    templateUrl: './graph-view.html',
    styleUrl: './graph-view.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GraphView {
    protected readonly store = inject(ModelStore);
    private readonly i18n = inject(I18n);
    private readonly theme = inject(ThemeService);
    private readonly document = inject(DOCUMENT);

    protected readonly t = this.i18n.t;

    protected readonly graph = viewChild.required(CytoscapeGraph);
    private readonly canvas = viewChild.required<ElementRef<HTMLElement>>('canvas');

    protected readonly direction = signal<LayoutDirection>('LR');

    protected readonly animate = !(
        this.document.defaultView?.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false
    );

    protected readonly elements = computed(() => {
        const graph = this.store.graph();

        if (!graph) return [];

        return toGraphElements(graph, this.store.issuesByType(), {
            fields: (n) => this.i18n.plural('graph.node.fields', n),
            issues: (n) => this.i18n.plural('graph.node.issues', n),
        });
    });

    protected readonly stylesheet = computed(() => {
        this.theme.resolved();

        return buildGraphStyle(readPalette(this.document.documentElement));
    });

    /** Keyboard order: search matches first if searching, otherwise model order. */
    private readonly navigableIds = computed(() => {
        const ids = this.store.graph()?.nodeIds ?? [];
        const matches = this.store.searchMatches();

        return matches ? ids.filter((id) => matches.has(id)) : ids;
    });

    protected readonly announcement = computed(() => {
        const details = this.store.selectedDetails();

        if (!details) return '';

        return this.t('graph.announce', {
            name: details.contentType.name,
            out: details.referencesTo.length,
            in: details.referencedBy.length,
        });
    });

    constructor() {
        // Cytoscape blurs the active element in its own mousedown handler, so a
        // click would never leave focus on the canvas. Re-focus after it ran.
        afterNextRender(() => {
            this.canvas().nativeElement.addEventListener(
                'pointerdown',
                () => setTimeout(() => this.focusCanvas()),
                { capture: true },
            );
        });
    }

    protected async exportPng(): Promise<void> {
        const palette = readPalette(this.document.documentElement);
        const blob = await this.graph().exportPng(palette.bg);

        if (blob) downloadBlob(blob, `${this.exportName()}.png`);
    }

    protected exportSvg(): void {
        const snapshot = this.graph().snapshot();

        if (!snapshot) return;

        const palette = readPalette(this.document.documentElement);
        const title = this.t('graph.label', { count: snapshot.nodes.length });
        downloadText(
            snapshotToSvg(snapshot, palette, title),
            `${this.exportName()}.svg`,
            'image/svg+xml',
        );
    }

    private exportName(): string {
        return `${baseName(this.store.loaded()?.fileName ?? 'content-model')}-graph`;
    }

    protected onNodeClick(id: string | null): void {
        this.store.select(id);
    }

    protected toggleDirection(): void {
        this.direction.update((d) => (d === 'LR' ? 'TB' : 'LR'));
    }

    protected onKeydown(event: KeyboardEvent): void {
        const graph = this.graph();

        switch (event.key) {
            case 'ArrowRight':
            case 'ArrowDown':
            case 'ArrowLeft':
            case 'ArrowUp': {
                const delta = event.key === 'ArrowRight' || event.key === 'ArrowDown' ? 1 : -1;
                const next = stepThrough(this.navigableIds(), this.store.selectedId(), delta);

                if (next) this.store.select(next, { focus: true });

                break;
            }
            case '+':
            case '=':
                graph.zoomBy(1.2);
                break;
            case '-':
                graph.zoomBy(1 / 1.2);
                break;
            case '0':
                graph.fit();
                break;
            case 'Escape':
                this.store.select(null);
                break;
            default:
                return;
        }

        event.preventDefault();
    }

    /** Focus the canvas so keyboard shortcuts work after a click. */
    focusCanvas(): void {
        this.canvas().nativeElement.focus({ preventScroll: true });
    }
}
