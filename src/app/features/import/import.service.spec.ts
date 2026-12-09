import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../../shared/storage/key-value-storage';
import { ImportService } from './import.service';
import { MAX_IMPORT_BYTES } from './read-file.util';

describe('ImportService', () => {
    function setup() {
        TestBed.configureTestingModule({
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: KEY_VALUE_STORAGE, useValue: new MemoryStorage() },
            ],
        });

        return TestBed.inject(ImportService);
    }

    it('rejects files above the size limit without reading them', () => {
        const service = setup();
        const file = new File(['{}'], 'huge.json', { type: 'application/json' });
        Object.defineProperty(file, 'size', { value: MAX_IMPORT_BYTES + 1 });
        service.importFile(file);
        expect(service.errors()).toEqual([
            { kind: 'file', code: 'tooLarge', fileName: 'huge.json' },
        ]);
        expect(service.busy()).toBe(false);
    });

    it('accepts .json files with an empty MIME type', async () => {
        const service = setup();
        service.importFile(new File(['{"contentTypes": []}'], 'export.JSON', { type: '' }));
        await vi.waitFor(() => expect(service.busy()).toBe(false));
        expect(service.errors()).toEqual([]);
    });
});
