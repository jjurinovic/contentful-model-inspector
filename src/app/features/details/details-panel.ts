import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { DomainMessages } from '../../shared/i18n/domain-messages';
import { I18n } from '../../shared/i18n/i18n.service';
import { describeFieldType, describeValidationValue } from '../../shared/format/field-format';
import { Icon } from '../../shared/ui/icon';
import { SeverityBadge } from '../../shared/ui/severity-badge';
import { ModelStore } from '../../state/model.store';

/** Side panel with everything about the selected content type. */
@Component({
  selector: 'app-details-panel',
  imports: [Icon, SeverityBadge],
  templateUrl: './details-panel.html',
  styleUrl: './details-panel.scss',
  host: { '(keydown.escape)': 'close()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DetailsPanel {
  protected readonly store = inject(ModelStore);
  protected readonly messages = inject(DomainMessages);
  protected readonly t = inject(I18n).t;
  protected readonly describeType = describeFieldType;
  protected readonly describeValidation = describeValidationValue;

  protected readonly details = this.store.selectedDetails;
  protected readonly nameOf = computed(() => {
    const graph = this.store.graph();
    return (id: string) => graph?.contentTypeById.get(id)?.name ?? id;
  });

  protected close(): void {
    this.store.select(null);
  }

  protected goTo(id: string): void {
    this.store.select(id, { focus: true });
  }
}
