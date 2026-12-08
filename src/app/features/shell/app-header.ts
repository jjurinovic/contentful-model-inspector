import { ChangeDetectionStrategy, Component, computed, inject, output } from '@angular/core';
import { ModelStore } from '../../state/model.store';
import { I18n } from '../../shared/i18n/i18n.service';
import { ThemeService } from '../../shared/theme/theme.service';
import { Icon, type IconName } from '../../shared/ui/icon';
import { FilePickerButton } from '../import/file-picker-button';
import { ImportService } from '../import/import.service';
import { ExportMenu } from '../report/export-menu';
import { LanguageSelect } from './language-select';

@Component({
    selector: 'app-header',
    imports: [Icon, FilePickerButton, ExportMenu, LanguageSelect],
    templateUrl: './app-header.html',
    styleUrl: './app-header.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AppHeader {
    protected readonly store = inject(ModelStore);
    protected readonly importer = inject(ImportService);
    protected readonly theme = inject(ThemeService);

    protected readonly t = inject(I18n).t;

    readonly settingsRequested = output();

    protected readonly themeIcon = computed<IconName>(() => {
        const pref = this.theme.preference();

        return pref === 'system' ? 'monitor' : pref === 'light' ? 'sun' : 'moon';
    });

    protected readonly themeLabel = computed(() =>
        this.t('header.theme', { theme: this.t(`header.theme.${this.theme.preference()}`) }),
    );
}
