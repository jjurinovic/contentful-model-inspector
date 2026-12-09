import { Observable } from 'rxjs';

/** 20 MB is far beyond any real content model export (they are usually < 1 MB). */
export const MAX_IMPORT_BYTES = 20 * 1024 * 1024;

export function isJsonFile(file: File): boolean {
    return file.type === 'application/json' || file.name.toLowerCase().endsWith('.json');
}

/**
 * Reads a file as UTF-8 text. Cold and cancellable: unsubscribing aborts the read.
 */
export function readFileAsText(file: File): Observable<string> {
    return new Observable<string>((subscriber) => {
        const reader = new FileReader();
        reader.onload = () => {
            subscriber.next(typeof reader.result === 'string' ? reader.result : '');
            subscriber.complete();
        };
        reader.onerror = () => subscriber.error(reader.error ?? new Error('Could not read file'));
        reader.readAsText(file);

        return () => {
            if (reader.readyState === FileReader.LOADING) reader.abort();
        };
    });
}
