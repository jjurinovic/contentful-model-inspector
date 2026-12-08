import type { ContentModel } from '../model/content-model';
import type { ContentfulExport, RawContentType, RawField } from '../model/contentful-export';
import { parseContentModel, parseContentModelJson, type ParseResult } from './parse-content-model';

const symbol = (id: string, extra: Partial<RawField> = {}): RawField => ({
    id,
    name: id,
    type: 'Symbol',
    ...extra,
});

const contentType = (id: string, fields: RawField[], extra: Partial<RawContentType> = {}) =>
    ({
        sys: { id, type: 'ContentType' },
        name: id,
        displayField: null,
        fields,
        ...extra,
    }) satisfies RawContentType;

const exportOf = (types: RawContentType[], extra: Partial<ContentfulExport> = {}) =>
    ({
        contentTypes: types,
        locales: [{ code: 'en-US', name: 'English', default: true, fallbackCode: null }],
        editorInterfaces: [],
        ...extra,
    }) satisfies ContentfulExport;

function expectOk(result: ParseResult): ContentModel {
    if (!result.ok) throw new Error(`Expected ok, got ${JSON.stringify(result.errors)}`);

    return result.model;
}

function errorCodes(result: ParseResult): string[] {
    return result.ok ? [] : result.errors.map((e) => e.code);
}

describe('parseContentModelJson', () => {
    it('reports invalid JSON without throwing', () => {
        const result = parseContentModelJson('{ "contentTypes": [');
        expect(errorCodes(result)).toEqual(['invalidJson']);
    });

    it('parses valid JSON text', () => {
        const result = parseContentModelJson(JSON.stringify(exportOf([contentType('page', [])])));
        expect(expectOk(result).contentTypes).toHaveLength(1);
    });
});

describe('parseContentModel: top-level shape', () => {
    it.each([null, 42, 'str', [1, 2]])('rejects non-object input %j', (input) => {
        expect(errorCodes(parseContentModel(input))).toEqual(['notAnObject']);
    });

    it('rejects input without contentTypes array', () => {
        expect(errorCodes(parseContentModel({ entries: [] }))).toEqual(['missingContentTypes']);
        expect(errorCodes(parseContentModel({ contentTypes: {} }))).toEqual([
            'missingContentTypes',
        ]);
    });

    it('accepts an empty contentTypes array with a warning', () => {
        const result = parseContentModel(exportOf([]));
        expect(expectOk(result).contentTypes).toEqual([]);
        expect(result.warnings.map((w) => w.code)).toContain('emptyContentTypes');
    });

    it('warns when locales are missing and records hasLocales=false', () => {
        const result = parseContentModel({ contentTypes: [contentType('a', [])] });
        const model = expectOk(result);
        expect(model.hasLocales).toBe(false);
        expect(model.hasEditorInterfaces).toBe(false);
        expect(result.warnings.map((w) => w.code)).toContain('missingLocales');
    });
});

describe('parseContentModel: content types', () => {
    it('normalizes a content type', () => {
        const model = expectOk(
            parseContentModel(
                exportOf([
                    contentType('blogPost', [symbol('title')], {
                        name: 'Blog post',
                        description: 'An article',
                        displayField: 'title',
                    }),
                ]),
            ),
        );
        expect(model.contentTypes[0]).toMatchObject({
            id: 'blogPost',
            name: 'Blog post',
            description: 'An article',
            displayField: 'title',
        });
    });

    it('falls back to the id when name is missing and nulls empty description', () => {
        const raw = {
            contentTypes: [{ sys: { id: 'x' }, fields: [], description: '' }],
            locales: [],
        };
        const ct = expectOk(parseContentModel(raw)).contentTypes[0];
        expect(ct?.name).toBe('x');
        expect(ct?.description).toBeNull();
    });

    it('collects all structural errors with paths instead of stopping at the first', () => {
        const result = parseContentModel({
            contentTypes: ['nope', { sys: {}, fields: [] }, { sys: { id: 'b' } }],
        });
        expect(result.ok).toBe(false);

        if (result.ok) return;

        expect(result.errors.map((e) => [e.code, e.path])).toEqual([
            ['invalidContentType', 'contentTypes[0]'],
            ['missingContentTypeId', 'contentTypes[1].sys.id'],
            ['missingFields', 'contentTypes[2].fields'],
        ]);
    });

    it('rejects duplicate content type ids', () => {
        const result = parseContentModel(exportOf([contentType('a', []), contentType('a', [])]));
        expect(errorCodes(result)).toEqual(['duplicateContentTypeId']);
    });

    it('warns about a displayField that does not exist', () => {
        const result = parseContentModel(
            exportOf([contentType('a', [symbol('title')], { displayField: 'name' })]),
        );
        expect(result.warnings.map((w) => w.code)).toContain('displayFieldNotFound');
    });

    it('caps the number of reported errors', () => {
        const types = Array.from({ length: 80 }, () => 'bad');
        const result = parseContentModel({ contentTypes: types });
        expect(result.ok).toBe(false);

        if (result.ok) return;

        expect(result.errors).toHaveLength(51);
        expect(result.errors.at(-1)?.code).toBe('tooManyIssues');
    });
});

describe('parseContentModel: fields', () => {
    it('normalizes field flags with false defaults', () => {
        const model = expectOk(
            parseContentModel(
                exportOf([
                    contentType('a', [
                        symbol('plain'),
                        symbol('flags', {
                            required: true,
                            localized: true,
                            disabled: true,
                            omitted: true,
                        }),
                    ]),
                ]),
            ),
        );
        const [plain, flags] = model.contentTypes[0]?.fields ?? [];
        expect(plain).toMatchObject({
            required: false,
            localized: false,
            disabled: false,
            omitted: false,
        });
        expect(flags).toMatchObject({
            required: true,
            localized: true,
            disabled: true,
            omitted: true,
        });
        expect(plain?.reference).toBeNull();
    });

    it('errors on fields without id or type', () => {
        const result = parseContentModel({
            contentTypes: [
                { sys: { id: 'a' }, fields: [{ name: 'x', type: 'Symbol' }, { id: 'y' }, 3] },
            ],
        });
        expect(errorCodes(result)).toEqual(['missingFieldId', 'missingFieldType', 'invalidField']);
    });

    it('keeps unknown field types but warns', () => {
        const result = parseContentModel({
            contentTypes: [
                { sys: { id: 'a' }, fields: [{ id: 'x', name: 'X', type: 'Hologram' }] },
            ],
        });
        expect(expectOk(result).contentTypes[0]?.fields[0]?.type).toBe('Hologram');
        expect(result.warnings.map((w) => w.code)).toContain('unknownFieldType');
    });

    it('drops duplicate field ids with a warning', () => {
        const result = parseContentModel(exportOf([contentType('a', [symbol('x'), symbol('x')])]));
        expect(expectOk(result).contentTypes[0]?.fields).toHaveLength(1);
        expect(result.warnings.map((w) => w.code)).toContain('duplicateFieldId');
    });

    it('normalizes validations into kind/value/message', () => {
        const model = expectOk(
            parseContentModel(
                exportOf([
                    contentType('a', [
                        symbol('slug', {
                            validations: [
                                { unique: true },
                                { regexp: { pattern: '^[a-z-]+$' }, message: 'Lowercase only' },
                            ],
                        }),
                    ]),
                ]),
            ),
        );
        expect(model.contentTypes[0]?.fields[0]?.validations).toEqual([
            { kind: 'unique', value: true, message: null },
            { kind: 'regexp', value: { pattern: '^[a-z-]+$' }, message: 'Lowercase only' },
        ]);
    });

    it('ignores malformed validations with a warning', () => {
        const result = parseContentModel({
            contentTypes: [
                {
                    sys: { id: 'a' },
                    fields: [
                        { id: 'x', type: 'Symbol', validations: 'oops' },
                        { id: 'y', type: 'Symbol', validations: [null, { size: { max: 3 } }] },
                    ],
                },
            ],
        });
        const [x, y] = expectOk(result).contentTypes[0]?.fields ?? [];
        expect(x?.validations).toEqual([]);
        expect(y?.validations).toHaveLength(1);
        expect(result.warnings.filter((w) => w.code === 'invalidValidation')).toHaveLength(2);
    });
});

describe('parseContentModel: references', () => {
    const referenceOf = (field: RawField, others: RawContentType[] = []) =>
        expectOk(parseContentModel(exportOf([contentType('src', [field]), ...others])))
            .contentTypes[0]?.fields[0]?.reference;

    it('parses a single Entry link restricted by linkContentType', () => {
        const ref = referenceOf(
            {
                id: 'author',
                name: 'Author',
                type: 'Link',
                linkType: 'Entry',
                validations: [{ linkContentType: ['person'] }],
            },
            [contentType('person', [])],
        );
        expect(ref).toEqual({ linkType: 'Entry', source: 'link', targets: ['person'] });
    });

    it('treats a Link without linkContentType as unrestricted', () => {
        const ref = referenceOf({ id: 'any', name: 'Any', type: 'Link', linkType: 'Entry' });
        expect(ref).toEqual({ linkType: 'Entry', source: 'link', targets: null });
    });

    it('merges multiple linkContentType validations and dedupes', () => {
        const ref = referenceOf(
            {
                id: 'x',
                name: 'X',
                type: 'Link',
                linkType: 'Entry',
                validations: [{ linkContentType: ['a', 'b'] }, { linkContentType: ['b'] }],
            },
            [contentType('a', []), contentType('b', [])],
        );
        expect(ref?.targets).toEqual(['a', 'b']);
    });

    it('parses an Array of Entry links using item validations', () => {
        const ref = referenceOf(
            {
                id: 'sections',
                name: 'Sections',
                type: 'Array',
                items: {
                    type: 'Link',
                    linkType: 'Entry',
                    validations: [{ linkContentType: ['hero', 'faq'] }],
                },
            },
            [contentType('hero', []), contentType('faq', [])],
        );
        expect(ref).toEqual({ linkType: 'Entry', source: 'array', targets: ['hero', 'faq'] });
    });

    it('marks asset links without targets', () => {
        expect(referenceOf({ id: 'img', name: 'Image', type: 'Link', linkType: 'Asset' })).toEqual({
            linkType: 'Asset',
            source: 'link',
            targets: null,
        });
        expect(
            referenceOf({
                id: 'g',
                name: 'Gallery',
                type: 'Array',
                items: { type: 'Link', linkType: 'Asset' },
            }),
        ).toEqual({ linkType: 'Asset', source: 'array', targets: null });
    });

    it('does not treat Array of Symbol as a reference but records itemsType', () => {
        const model = expectOk(
            parseContentModel(
                exportOf([
                    contentType('a', [
                        {
                            id: 'tags',
                            name: 'Tags',
                            type: 'Array',
                            items: { type: 'Symbol', validations: [{ size: { max: 20 } }] },
                        },
                    ]),
                ]),
            ),
        );
        const field = model.contentTypes[0]?.fields[0];
        expect(field?.reference).toBeNull();
        expect(field?.itemsType).toBe('Symbol');
        expect(field?.itemValidations).toEqual([
            { kind: 'size', value: { max: 20 }, message: null },
        ]);
    });

    it('errors on invalid linkType or missing items', () => {
        const result = parseContentModel({
            contentTypes: [
                {
                    sys: { id: 'a' },
                    fields: [
                        { id: 'l', type: 'Link', linkType: 'Space' },
                        { id: 'arr', type: 'Array' },
                        { id: 'arr2', type: 'Array', items: { type: 'Link' } },
                    ],
                },
            ],
        });
        expect(errorCodes(result)).toEqual([
            'invalidLinkType',
            'missingArrayItems',
            'invalidLinkType',
        ]);
    });

    it('warns about targets that are not in the export', () => {
        const result = parseContentModel(
            exportOf([
                contentType('a', [
                    {
                        id: 'x',
                        name: 'X',
                        type: 'Link',
                        linkType: 'Entry',
                        validations: [{ linkContentType: ['ghost'] }],
                    },
                ]),
            ]),
        );
        expect(result.warnings.find((w) => w.code === 'unknownTargetContentType')?.params).toEqual({
            contentType: 'a',
            field: 'x',
            target: 'ghost',
        });
    });

    describe('rich text', () => {
        const rich = (validations: RawField['validations']): RawField => ({
            id: 'body',
            name: 'Body',
            type: 'RichText',
            ...(validations ? { validations } : {}),
        });
        const others = [contentType('quote', []), contentType('video', [])];

        it('is unrestricted when no validations exist (all nodes enabled)', () => {
            expect(referenceOf(rich(undefined))).toEqual({
                linkType: 'Entry',
                source: 'richText',
                targets: null,
            });
        });

        it('has no reference when entry nodes are disabled', () => {
            expect(
                referenceOf(rich([{ enabledNodeTypes: ['heading-1', 'hyperlink'] }])),
            ).toBeNull();
        });

        it('collects targets when every enabled entry node is restricted', () => {
            const ref = referenceOf(
                rich([
                    { enabledNodeTypes: ['embedded-entry-block', 'entry-hyperlink'] },
                    {
                        nodes: {
                            'embedded-entry-block': [{ linkContentType: ['quote'] }],
                            'entry-hyperlink': [{ linkContentType: ['video', 'quote'] }],
                        },
                    },
                ]),
                others,
            );
            expect(ref).toEqual({
                linkType: 'Entry',
                source: 'richText',
                targets: ['quote', 'video'],
            });
        });

        it('is unrestricted when one enabled entry node lacks a constraint', () => {
            const ref = referenceOf(
                rich([
                    { enabledNodeTypes: ['embedded-entry-block', 'embedded-entry-inline'] },
                    { nodes: { 'embedded-entry-block': [{ linkContentType: ['quote'] }] } },
                ]),
                others,
            );
            expect(ref?.targets).toBeNull();
        });
    });
});

describe('parseContentModel: editor interfaces and locales', () => {
    const editorInterface = (ctId: string, controls: unknown[]) => ({
        sys: {
            id: 'default',
            type: 'EditorInterface',
            contentType: { sys: { id: ctId, type: 'Link', linkType: 'ContentType' } },
        },
        controls,
    });

    it('merges help text and widget id into fields', () => {
        const model = expectOk(
            parseContentModel({
                contentTypes: [contentType('a', [symbol('title'), symbol('slug')])],
                editorInterfaces: [
                    editorInterface('a', [
                        {
                            fieldId: 'title',
                            widgetId: 'singleLine',
                            settings: { helpText: 'Shown in lists' },
                        },
                        { fieldId: 'slug', widgetId: 'slugEditor' },
                        { fieldId: 'ghost', widgetId: 'x' },
                        'junk',
                    ]),
                ],
                locales: [],
            }),
        );
        const [title, slug] = model.contentTypes[0]?.fields ?? [];
        expect(model.hasEditorInterfaces).toBe(true);
        expect(title).toMatchObject({ helpText: 'Shown in lists', widgetId: 'singleLine' });
        expect(slug).toMatchObject({ helpText: null, widgetId: 'slugEditor' });
    });

    it('accepts the singular "editorInterface" key', () => {
        const model = expectOk(
            parseContentModel({
                contentTypes: [contentType('a', [symbol('t')])],
                editorInterface: [
                    editorInterface('a', [{ fieldId: 't', settings: { helpText: 'h' } }]),
                ],
            }),
        );
        expect(model.contentTypes[0]?.fields[0]?.helpText).toBe('h');
    });

    it('warns on malformed or unknown editor interfaces', () => {
        const result = parseContentModel({
            contentTypes: [contentType('a', [])],
            editorInterfaces: [{ sys: {} }, editorInterface('missing', [])],
            locales: [],
        });
        expect(result.warnings.map((w) => w.code)).toEqual([
            'invalidEditorInterface',
            'editorInterfaceUnknownContentType',
        ]);
    });

    it('parses locales and skips invalid ones', () => {
        const result = parseContentModel({
            contentTypes: [],
            locales: [
                { code: 'en-US', name: 'English', default: true, fallbackCode: null },
                { code: 'de-DE', fallbackCode: 'en-US' },
                { name: 'No code' },
            ],
        });
        expect(expectOk(result).locales).toEqual([
            { code: 'en-US', name: 'English', isDefault: true, fallbackCode: null },
            { code: 'de-DE', name: 'de-DE', isDefault: false, fallbackCode: 'en-US' },
        ]);
        expect(result.warnings.map((w) => w.code)).toContain('invalidLocale');
    });
});
