import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { ModelStore } from '../../state/model.store';

/** Main layout once a model is loaded. Views are added in later steps. */
@Component({
  selector: 'app-workspace',
  template: `<p class="placeholder">{{ store.model()?.contentTypes?.length }}</p>`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Workspace {
  protected readonly store = inject(ModelStore);
}
