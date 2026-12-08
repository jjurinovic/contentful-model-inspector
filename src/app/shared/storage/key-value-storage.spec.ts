import { BrowserStorage, MemoryStorage, readJson } from './key-value-storage';

describe('key-value storage', () => {
    afterEach(() => vi.restoreAllMocks());

    it('reads JSON and tolerates missing or corrupt values', () => {
        const storage = new MemoryStorage();
        expect(readJson(storage, 'x')).toBeUndefined();
        storage.set('x', '{"a":1}');
        expect(readJson(storage, 'x')).toEqual({ a: 1 });
        storage.set('x', '{oops');
        expect(readJson(storage, 'x')).toBeUndefined();
    });

    it('BrowserStorage never throws', () => {
        vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
            throw new Error('denied');
        });
        vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
            throw new Error('quota');
        });
        const storage = new BrowserStorage();
        expect(storage.get('k')).toBeNull();
        expect(() => storage.set('k', 'v')).not.toThrow();
    });
});
