import { TestBed } from '@angular/core/testing';
import type { ContentfulExport } from '../core/model/contentful-export';
import { DEFAULT_LINT_SETTINGS } from '../core/linter';
import { KEY_VALUE_STORAGE, MemoryStorage } from '../shared/storage/key-value-storage';
import { ModelStore, SETTINGS_STORAGE_KEY } from './model.store';

const sample = {
    contentTypes: [
        {
            sys: { id: 'page' },
            name: 'Page',
            displayField: 'title',
            fields: [
                { id: 'title', name: 'Title', type: 'Symbol' },
                { id: 'slug', name: 'Slug', type: 'Symbol' },
                {
                    id: 'sections',
                    name: 'Sections',
                    type: 'Array',
                    items: {
                        type: 'Link',
                        linkType: 'Entry',
                        validations: [{ linkContentType: ['hero'] }],
                    },
                },
            ],
        },
        {
            sys: { id: 'hero' },
            name: 'Hero banner',
            displayField: null,
            fields: [{ id: 'headline', name: 'Headline', type: 'Symbol' }],
        },
    ],
    locales: [{ code: 'en-US', name: 'English', default: true }],
} satisfies ContentfulExport;

describe('ModelStore', () => {
    let storage: MemoryStorage;

    function setup(preset?: unknown): ModelStore {
        storage = new MemoryStorage();

        if (preset !== undefined) storage.set(SETTINGS_STORAGE_KEY, JSON.stringify(preset));

        TestBed.configureTestingModule({
            providers: [{ provide: KEY_VALUE_STORAGE, useValue: storage }],
        });

        return TestBed.inject(ModelStore);
    }

    it('starts empty', () => {
        const store = setup();
        expect(store.hasModel()).toBe(false);
        expect(store.issues()).toEqual([]);
        expect(store.stats()).toEqual([]);
        expect(store.selectedDetails()).toBeNull();
    });

    it('loads a valid export and derives graph, issues and stats', () => {
        const store = setup();
        const result = store.loadText(JSON.stringify(sample), 'model.json');
        expect(result.ok).toBe(true);
        expect(store.loaded()?.fileName).toBe('model.json');
        expect(store.graph()?.edges).toHaveLength(1);
        expect(store.issues().map((i) => i.ruleId)).toEqual(['missing-display-field']);
        expect(store.issueCounts()).toEqual({ error: 0, warning: 1, info: 0 });
        expect(store.stats()).toEqual([
            {
                id: 'page',
                name: 'Page',
                fieldCount: 3,
                incoming: 0,
                outgoing: 1,
                issueCount: 0,
                worstSeverity: null,
            },
            {
                id: 'hero',
                name: 'Hero banner',
                fieldCount: 1,
                incoming: 1,
                outgoing: 0,
                issueCount: 1,
                worstSeverity: 'warning',
            },
        ]);
    });

    it('keeps the current model when a new file fails to parse', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'good.json');
        const result = store.loadText('not json', 'bad.json');
        expect(result.ok).toBe(false);
        expect(store.loaded()?.fileName).toBe('good.json');
    });

    it('resets selection and search when a new model loads', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'a.json');
        store.select('hero');
        store.setSearch('her');
        store.loadText(JSON.stringify(sample), 'b.json');
        expect(store.selectedId()).toBeNull();
        expect(store.search()).toBe('');
    });

    it('exposes details for the selected content type', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'm.json');
        store.select('hero');
        const details = store.selectedDetails();
        expect(details?.contentType.name).toBe('Hero banner');
        expect(details?.referencedBy.map((e) => e.source)).toEqual(['page']);
        expect(details?.referencesTo).toEqual([]);
        expect(details?.issues).toHaveLength(1);
    });

    it('ignores selection of unknown ids and emits focus requests on demand', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'm.json');
        store.select('ghost', { focus: true });
        expect(store.selectedId()).toBeNull();
        expect(store.focusRequest()).toBeNull();

        store.select('page', { focus: true });
        store.select('page', { focus: true });
        expect(store.focusRequest()).toEqual({ id: 'page', seq: 2 });

        store.select('hero');
        expect(store.focusRequest()?.id).toBe('page');
    });

    it('matches search by id or name, case-insensitively', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'm.json');
        expect(store.searchMatches()).toBeNull();
        store.setSearch('  BANNER ');
        expect([...(store.searchMatches() ?? [])]).toEqual(['hero']);
        store.setSearch('   ');
        expect(store.searchMatches()).toBeNull();
    });

    it('loads persisted settings, normalizing invalid values', () => {
        const store = setup({ maxFieldCount: 2, maxReferenceDepth: 'deep' });
        expect(store.settings().maxFieldCount).toBe(2);
        expect(store.settings().maxReferenceDepth).toBe(DEFAULT_LINT_SETTINGS.maxReferenceDepth);
    });

    it('recomputes issues and persists when settings change', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'm.json');
        store.updateSettings({ maxFieldCount: 2 });
        expect(store.issues().map((i) => i.ruleId)).toContain('large-content-type');

        TestBed.tick();
        expect(JSON.parse(storage.get(SETTINGS_STORAGE_KEY) ?? '{}')).toMatchObject({
            maxFieldCount: 2,
        });

        store.updateSettings({ disabledRules: ['missing-display-field', 'large-content-type'] });
        expect(store.issues()).toEqual([]);

        store.resetSettings();
        expect(store.settings()).toEqual(DEFAULT_LINT_SETTINGS);
    });

    it('unloads the model', () => {
        const store = setup();
        store.loadText(JSON.stringify(sample), 'm.json');
        store.unload();
        expect(store.hasModel()).toBe(false);
    });
});
