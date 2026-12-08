/** Triggers a browser download for in-memory content. Nothing is uploaded anywhere. */
export function downloadBlob(blob: Blob, fileName: string, doc: Document = document): void {
    const url = URL.createObjectURL(blob);
    const a = doc.createElement('a');
    a.href = url;
    a.download = fileName;
    a.rel = 'noopener';
    a.style.display = 'none';
    doc.body.append(a);
    a.click();
    a.remove();
    // Give the browser a moment to start the download before revoking.
    setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadText(text: string, fileName: string, type: string, doc?: Document): void {
    downloadBlob(new Blob([text], { type: `${type};charset=utf-8` }), fileName, doc);
}

/** `messy-model.json` → `messy-model` */
export function baseName(fileName: string): string {
    return fileName.replace(/\.[^.]+$/, '') || 'content-model';
}
