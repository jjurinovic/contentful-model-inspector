import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideServiceWorker } from '@angular/service-worker';
import { App } from './app';
import { KEY_VALUE_STORAGE, MemoryStorage } from './shared/storage/key-value-storage';
import { ModelStore } from './state/model.store';

describe('App', () => {
    beforeEach(async () => {
        await TestBed.configureTestingModule({
            imports: [App],
            providers: [
                provideHttpClient(),
                provideServiceWorker('ngsw-worker.js', { enabled: false }),
                { provide: KEY_VALUE_STORAGE, useValue: new MemoryStorage() },
            ],
        }).compileComponents();
    });

    it('shows the import screen with a skip link when no model is loaded', async () => {
        const fixture = TestBed.createComponent(App);
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('.skip-link')?.getAttribute('href')).toBe('#main');
        expect(el.querySelector('h1')?.textContent).toContain('Inspect a content model');
        expect(el.querySelector('app-workspace')).toBeNull();
    });

    it('switches to the workspace once a model is loaded', async () => {
        const fixture = TestBed.createComponent(App);
        TestBed.inject(ModelStore).loadText('{"contentTypes": []}', 'empty.json');
        await fixture.whenStable();
        const el = fixture.nativeElement as HTMLElement;
        expect(el.querySelector('app-import-panel')).toBeNull();
        expect(el.querySelector('app-workspace')).not.toBeNull();
        expect(el.querySelector('header')?.textContent).toContain('empty.json');
        expect(document.title).toBe('empty.json – Contentful Model Inspector');
    });
});
