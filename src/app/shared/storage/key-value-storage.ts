import { InjectionToken } from '@angular/core';

/** Minimal storage contract so persistence can be swapped in tests. */
export interface KeyValueStorage {
    get(key: string): string | null;
    set(key: string, value: string): void;
}

/** In-memory implementation, used in tests and as a fallback when localStorage is unavailable. */
export class MemoryStorage implements KeyValueStorage {
    private readonly data = new Map<string, string>();

    get(key: string): string | null {
        return this.data.get(key) ?? null;
    }

    set(key: string, value: string): void {
        this.data.set(key, value);
    }
}

/** localStorage wrapper that never throws (private mode, quota, disabled storage). */
export class BrowserStorage implements KeyValueStorage {
    get(key: string): string | null {
        try {
            return globalThis.localStorage.getItem(key);
        } catch {
            return null;
        }
    }

    set(key: string, value: string): void {
        try {
            globalThis.localStorage.setItem(key, value);
        } catch {
            // Persisting is best effort.
        }
    }
}

export const KEY_VALUE_STORAGE = new InjectionToken<KeyValueStorage>('KEY_VALUE_STORAGE', {
    providedIn: 'root',
    factory: () => new BrowserStorage(),
});

/** Reads and parses JSON, returning `undefined` for missing or corrupt values. */
export function readJson(storage: KeyValueStorage, key: string): unknown {
    const raw = storage.get(key);

    if (raw === null) return undefined;

    try {
        return JSON.parse(raw) as unknown;
    } catch {
        return undefined;
    }
}
