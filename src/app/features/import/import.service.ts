import { HttpClient } from '@angular/common/http';
import { inject, Injectable, signal } from '@angular/core';
import { finalize, type Observable, type Subscription } from 'rxjs';
import type { ParseIssue } from '../../core/parser';
import { ModelStore } from '../../state/model.store';
import { isJsonFile, MAX_IMPORT_BYTES, readFileAsText } from './read-file.util';

export type ExampleId = 'clean' | 'messy';

export const EXAMPLES: readonly { id: ExampleId; file: string }[] = [
    { id: 'clean', file: 'examples/clean-model.json' },
    { id: 'messy', file: 'examples/messy-model.json' },
];

export type ImportError =
    | { readonly kind: 'parse'; readonly issue: ParseIssue }
    | {
          readonly kind: 'file';
          readonly code: 'notJson' | 'tooLarge' | 'readFailed' | 'exampleFailed';
          readonly fileName: string;
      };

/**
 * Coordinates getting text into the store: from a picked/dropped file or a
 * bundled example. Owns loading and error state for the import UI.
 */
@Injectable({ providedIn: 'root' })
export class ImportService {
    private readonly store = inject(ModelStore);
    private readonly http = inject(HttpClient);

    private pending: Subscription | null = null;

    private readonly _busy = signal(false);
    private readonly _errors = signal<readonly ImportError[]>([]);
    private readonly _failedFileName = signal<string | null>(null);

    readonly busy = this._busy.asReadonly();
    readonly errors = this._errors.asReadonly();
    /** Name of the file whose import failed (for the error heading). */
    readonly failedFileName = this._failedFileName.asReadonly();

    importFile(file: File): void {
        if (!isJsonFile(file)) return this.fail(file.name, 'notJson');

        if (file.size > MAX_IMPORT_BYTES) return this.fail(file.name, 'tooLarge');

        this.run(readFileAsText(file), file.name, 'readFailed');
    }

    loadExample(id: ExampleId): void {
        const example = EXAMPLES.find((e) => e.id === id);

        if (!example) return;

        this.run(
            this.http.get(example.file, { responseType: 'text' }),
            example.file.split('/').pop() ?? example.file,
            'exampleFailed',
        );
    }

    dismissErrors(): void {
        this._errors.set([]);
        this._failedFileName.set(null);
    }

    private run(
        source: Observable<string>,
        fileName: string,
        failure: 'readFailed' | 'exampleFailed',
    ): void {
        this.pending?.unsubscribe();
        this._busy.set(true);
        this.pending = source.pipe(finalize(() => this._busy.set(false))).subscribe({
            next: (text) => this.apply(text, fileName),
            error: () => this.fail(fileName, failure),
        });
    }

    private apply(text: string, fileName: string): void {
        const result = this.store.loadText(text, fileName);

        if (result.ok) {
            this.dismissErrors();
        } else {
            this._failedFileName.set(fileName);
            this._errors.set(result.errors.map((issue) => ({ kind: 'parse', issue })));
        }
    }

    private fail(fileName: string, code: Extract<ImportError, { kind: 'file' }>['code']): void {
        this._failedFileName.set(fileName);
        this._errors.set([{ kind: 'file', code, fileName }]);
    }
}
