import { baseName } from './download';

describe('baseName', () => {
    it('strips the extension and falls back for empty names', () => {
        expect(baseName('messy-model.json')).toBe('messy-model');
        expect(baseName('archive.tar.gz')).toBe('archive.tar');
        expect(baseName('noext')).toBe('noext');
        expect(baseName('.json')).toBe('content-model');
    });
});
