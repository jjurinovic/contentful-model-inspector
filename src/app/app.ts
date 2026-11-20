import { ChangeDetectionStrategy, Component, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { ImportErrors } from './features/import/import-errors';
import { ImportPanel } from './features/import/import-panel';
import { SettingsDialog } from './features/settings/settings-dialog';
import { AppHeader } from './features/shell/app-header';
import { UpdateBanner } from './features/shell/update-banner';
import { Workspace } from './features/shell/workspace';
import { I18n } from './shared/i18n/i18n.service';
import { ThemeService } from './shared/theme/theme.service';
import { ModelStore } from './state/model.store';

@Component({
  selector: 'app-root',
  imports: [AppHeader, ImportPanel, ImportErrors, Workspace, SettingsDialog, UpdateBanner],
  templateUrl: './app.html',
  styleUrl: './app.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {
  protected readonly store = inject(ModelStore);
  protected readonly t = inject(I18n).t;

  constructor() {
    // Instantiate eagerly so the theme is applied before first paint of content.
    inject(ThemeService);

    // Page title reflects the loaded file (WCAG 2.4.2).
    const title = inject(Title);
    effect(() => {
      const file = this.store.loaded()?.fileName;
      const app = this.t('app.title');
      title.setTitle(file ? `${file} – ${app}` : app);
    });
  }
}
