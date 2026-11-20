import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import messy from '../../../public/examples/messy-model.json';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../shared/storage/key-value-storage';
import { ModelStore } from '../state/model.store';

/** Test-only: configures TestBed with isolated storage and returns the store. */
export function configureApp(imports: unknown[] = []): ModelStore {
  TestBed.configureTestingModule({
    imports,
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      { provide: KEY_VALUE_STORAGE, useValue: new MemoryStorage() },
    ],
  });
  return TestBed.inject(ModelStore);
}

export function loadMessy(store: ModelStore): void {
  const result = store.loadText(JSON.stringify(messy), 'messy-model.json');
  if (!result.ok) throw new Error('messy example failed to parse');
}
