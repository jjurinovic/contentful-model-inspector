import {
    ChangeDetectionStrategy,
    Component,
    type ElementRef,
    inject,
    signal,
    viewChild,
} from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { ModelStore } from '../../state/model.store';
import { DetailsPanel } from '../details/details-panel';
import { GraphView } from '../graph/graph-view';
import { IssuesPanel } from '../issues/issues-panel';
import { TypeList } from '../list/type-list';
import { SearchBox } from './search-box';
import { ViewTabs, type ViewMode } from './view-tabs';

/** Main layout once a model is loaded: toolbar, active view and details panel. */
@Component({
    selector: 'app-workspace',
    imports: [SearchBox, TypeList, DetailsPanel, GraphView, ViewTabs, IssuesPanel, Icon],
    templateUrl: './workspace.html',
    styleUrl: './workspace.scss',
    host: { '(keydown.escape)': 'closeIssues()' },
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Workspace {
    protected readonly store = inject(ModelStore);

    protected readonly t = inject(I18n).t;

    protected readonly view = signal<ViewMode>('graph');
    /** Only relevant on narrow screens, where the issues panel is a drawer. */
    protected readonly issuesOpen = signal(false);

    private readonly issuesToggle = viewChild<ElementRef<HTMLButtonElement>>('issuesToggle');

    protected closeIssues(): void {
        if (!this.issuesOpen()) return;

        this.issuesOpen.set(false);
        this.issuesToggle()?.nativeElement.focus();
    }
}
