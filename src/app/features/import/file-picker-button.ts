import {
    ChangeDetectionStrategy,
    Component,
    type ElementRef,
    input,
    output,
    viewChild,
} from '@angular/core';
import { Icon } from '../../shared/ui/icon';

/** A real <button> that opens a hidden file input, so keyboard and screen reader users get a normal control. */
@Component({
    selector: 'app-file-picker-button',
    imports: [Icon],
    template: `
        <button type="button" [class]="buttonClass()" (click)="input().nativeElement.click()">
            <app-icon name="upload" />
            <span [class.visually-hidden]="iconOnly()">{{ label() }}</span>
        </button>
        <input
            #fileInput
            type="file"
            accept=".json,application/json"
            hidden
            tabindex="-1"
            aria-hidden="true"
            (change)="onChange(fileInput)"
        />
    `,
    styles: `
        :host {
            display: contents;
        }
    `,
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilePickerButton {
    readonly label = input.required<string>();
    readonly buttonClass = input('btn');
    readonly iconOnly = input(false);

    readonly fileSelected = output<File>();

    protected readonly input = viewChild.required<ElementRef<HTMLInputElement>>('fileInput');

    protected onChange(el: HTMLInputElement): void {
        const file = el.files?.[0];

        if (file) this.fileSelected.emit(file);

        // Allow choosing the same file again.
        el.value = '';
    }
}
