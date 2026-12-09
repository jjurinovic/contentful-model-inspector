import { buildGraphStyle, readPalette } from './graph-style.util';

describe('graph style', () => {
    afterEach(() => document.documentElement.style.removeProperty('--color-accent'));

    it('reads theme colors from CSS custom properties with fallbacks', () => {
        document.documentElement.style.setProperty('--color-accent', '#123456');
        const palette = readPalette(document.documentElement);
        expect(palette.accent).toBe('#123456');
        expect(palette.error).toMatch(/^#/);
    });

    it('styles severities and selection with palette colors', () => {
        const palette = readPalette(document.documentElement);
        const style = buildGraphStyle(palette);
        const selectors = style.map((s) => ('selector' in s ? s.selector : ''));
        expect(selectors).toEqual(
            expect.arrayContaining([
                'node',
                'edge',
                'node[severity = "warning"]',
                'node:selected',
                '.dimmed',
            ]),
        );
    });
});
