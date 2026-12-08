import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { I18n } from '../../shared/i18n/i18n.service';
import { Icon } from '../../shared/ui/icon';
import { FilePickerButton } from './file-picker-button';
import { ImportErrors } from './import-errors';
import { EXAMPLES, ImportService } from './import.service';

/** Empty state: drop zone, file picker and example loaders. */
@Component({
    selector: 'app-import-panel',
    imports: [FilePickerButton, ImportErrors, Icon],
    templateUrl: './import-panel.html',
    styleUrl: './import-panel.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImportPanel {
    protected readonly importer = inject(ImportService);

    protected readonly t = inject(I18n).t;
    protected readonly examples = EXAMPLES;

    protected readonly dragging = signal(false);

    private dragDepth = 0;

    protected onDragEnter(event: DragEvent): void {
        if (!this.hasFiles(event)) return;

        event.preventDefault();
        this.dragDepth++;
        this.dragging.set(true);
    }

    protected onDragOver(event: DragEvent): void {
        if (!this.hasFiles(event)) return;

        event.preventDefault();

        if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    }

    protected onDragLeave(): void {
        this.dragDepth = Math.max(0, this.dragDepth - 1);

        if (this.dragDepth === 0) this.dragging.set(false);
    }

    protected onDrop(event: DragEvent): void {
        event.preventDefault();
        this.dragDepth = 0;
        this.dragging.set(false);
        const file = event.dataTransfer?.files[0];

        if (file) this.importer.importFile(file);
    }

    private hasFiles(event: DragEvent): boolean {
        return event.dataTransfer?.types.includes('Files') ?? false;
    }
}
