import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { ModelStore } from '../../state/model.store';
import { DetailsPanel } from '../details/details-panel';
import { TypeList } from '../list/type-list';
import { SearchBox } from './search-box';

/** Main layout once a model is loaded: toolbar, active view and details panel. */
@Component({
  selector: 'app-workspace',
  imports: [SearchBox, TypeList, DetailsPanel],
  templateUrl: './workspace.html',
  styleUrl: './workspace.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Workspace {
  protected readonly store = inject(ModelStore);
  protected readonly t = inject(I18n).t;
}
