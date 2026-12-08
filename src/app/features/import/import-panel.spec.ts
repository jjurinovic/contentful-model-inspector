import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed, type ComponentFixture } from '@angular/core/testing';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../../shared/storage/key-value-storage';
import { ModelStore } from '../../state/model.store';
import { ImportPanel } from './import-panel';
import { ImportService } from './import.service';

const validExport = JSON.stringify({
    contentTypes: [
        {
            sys: { id: 'page' },
            name: 'Page',
            displayField: 'title',
            fields: [{ id: 'title', name: 'Title', type: 'Symbol' }],
        },
    ],
    locales: [{ code: 'en-US', name: 'English', default: true }],
});

function jsonFile(content: string, name = 'export.json', type = 'application/json'): File {
    return new File([content], name, { type });
}

describe('ImportPanel', () => {
    let fixture: ComponentFixture<ImportPanel>;
    let el: HTMLElement;
    let store: ModelStore;
    let http: HttpTestingController;

    beforeEach(async () => {
        TestBed.configureTestingModule({
            imports: [ImportPanel],
            providers: [
                provideHttpClient(),
                provideHttpClientTesting(),
                { provide: KEY_VALUE_STORAGE, useValue: new MemoryStorage() },
            ],
        });
        fixture = TestBed.createComponent(ImportPanel);
        el = fixture.nativeElement as HTMLElement;
        store = TestBed.inject(ModelStore);
        http = TestBed.inject(HttpTestingController);
        await fixture.whenStable();
    });

    afterEach(() => http.verify());

    /** FileReader is async; wait until the store or errors change. */
    async function settle() {
        const importer = TestBed.inject(ImportService);
        await vi.waitFor(() => expect(importer.busy()).toBe(false));
        await fixture.whenStable();
    }

    function pick(file: File) {
        const input = el.querySelector<HTMLInputElement>('input[type="file"]');

        if (!input) throw new Error('no file input');

        Object.defineProperty(input, 'files', { value: [file], configurable: true });
        input.dispatchEvent(new Event('change'));
    }

    it('offers an accessible file picker button and example buttons', () => {
        const buttons = [...el.querySelectorAll('button')].map((b) => b.textContent?.trim());
        expect(buttons).toContain('Choose file');
        expect(el.querySelector('[data-testid="example-clean"]')).not.toBeNull();
        expect(el.querySelector('[data-testid="example-messy"]')).not.toBeNull();
    });

    it('loads a bundled example', async () => {
        el.querySelector<HTMLButtonElement>('[data-testid="example-clean"]')?.click();
        await fixture.whenStable();
        expect(el.querySelector('[data-testid="example-clean"]')?.hasAttribute('disabled')).toBe(
            true,
        );

        http.expectOne('examples/clean-model.json').flush(validExport);
        await fixture.whenStable();
        expect(store.loaded()?.fileName).toBe('clean-model.json');
        expect(store.model()?.contentTypes).toHaveLength(1);
    });

    it('shows an alert when an example fails to load', async () => {
        el.querySelector<HTMLButtonElement>('[data-testid="example-messy"]')?.click();
        http.expectOne('examples/messy-model.json').flush('', {
            status: 404,
            statusText: 'Not Found',
        });
        await fixture.whenStable();
        expect(el.querySelector('[role="alert"]')?.textContent).toContain(
            'example could not be loaded',
        );
        expect(store.hasModel()).toBe(false);
    });

    it('imports a picked JSON file', async () => {
        pick(jsonFile(validExport));
        await settle();
        expect(store.loaded()?.fileName).toBe('export.json');
        expect(el.querySelector('[role="alert"]')).toBeNull();
    });

    it('rejects non-JSON files before reading them', async () => {
        pick(jsonFile('hello', 'notes.txt', 'text/plain'));
        await fixture.whenStable();
        const alert = el.querySelector('[role="alert"]');
        expect(alert?.textContent).toContain('Could not import notes.txt');
        expect(alert?.textContent).toContain('not a JSON file');
    });

    it('lists parser errors with their paths and can dismiss them', async () => {
        pick(jsonFile(JSON.stringify({ contentTypes: [{ sys: {}, fields: [] }] }), 'broken.json'));
        await settle();
        const alert = el.querySelector('[role="alert"]');
        expect(alert?.textContent).toContain('missing "sys.id"');
        expect(alert?.querySelector('code')?.textContent).toBe('contentTypes[0].sys.id');

        alert?.querySelector<HTMLButtonElement>('button[aria-label="Dismiss errors"]')?.click();
        await fixture.whenStable();
        expect(el.querySelector('[role="alert"]')).toBeNull();
    });

    it('imports a dropped file and highlights the drop zone while dragging', async () => {
        const zone = el.querySelector<HTMLElement>('[data-testid="dropzone"]');

        if (!zone) throw new Error('no dropzone');

        const file = jsonFile(validExport, 'dropped.json');
        const dataTransfer = { types: ['Files'], files: [file], dropEffect: 'none' };
        const dragEvent = (type: string) =>
            Object.assign(new Event(type, { cancelable: true }), { dataTransfer });

        zone.dispatchEvent(dragEvent('dragenter'));
        await fixture.whenStable();
        expect(zone.classList).toContain('dropzone--active');

        const drop = dragEvent('drop');
        zone.dispatchEvent(drop);
        expect(drop.defaultPrevented).toBe(true);
        await settle();
        expect(zone.classList).not.toContain('dropzone--active');
        expect(store.loaded()?.fileName).toBe('dropped.json');
    });
});
