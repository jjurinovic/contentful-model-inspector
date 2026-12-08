/**
 * Raw shape of the JSON produced by
 * `contentful space export --content-model-only`.
 *
 * These types describe what Contentful emits. They are intentionally loose
 * (most properties optional) because the parser receives `unknown` input and
 * must cope with partial or hand-edited files. The parser narrows this into the
 * normalized {@link ContentModel} in `content-model.ts`.
 */

export interface ContentfulLink<T extends string = string> {
    readonly sys: {
        readonly id: string;
        readonly type: 'Link';
        readonly linkType: T;
    };
}

export type RawFieldType =
    | 'Symbol'
    | 'Text'
    | 'RichText'
    | 'Integer'
    | 'Number'
    | 'Date'
    | 'Boolean'
    | 'Location'
    | 'Object'
    | 'Link'
    | 'Array'
    | 'ResourceLink';

export type RawLinkType = 'Entry' | 'Asset';

/**
 * A field validation object. Contentful puts exactly one "rule" key on each
 * object (e.g. `size`, `regexp`, `linkContentType`) plus an optional `message`.
 */
export interface RawFieldValidation {
    readonly linkContentType?: readonly string[];
    readonly linkMimetypeGroup?: readonly string[];
    readonly size?: { readonly min?: number; readonly max?: number };
    readonly range?: { readonly min?: number; readonly max?: number };
    readonly regexp?: { readonly pattern: string; readonly flags?: string | null };
    readonly prohibitRegexp?: { readonly pattern: string; readonly flags?: string | null };
    readonly in?: readonly (string | number)[];
    readonly unique?: boolean;
    readonly dateRange?: { readonly min?: string; readonly max?: string };
    readonly enabledNodeTypes?: readonly string[];
    readonly enabledMarks?: readonly string[];
    readonly nodes?: Readonly<Record<string, readonly RawFieldValidation[]>>;
    readonly message?: string | null;
}

export interface RawArrayItems {
    readonly type: 'Symbol' | 'Link' | 'ResourceLink';
    readonly linkType?: RawLinkType;
    readonly validations?: readonly RawFieldValidation[];
}

export interface RawField {
    readonly id: string;
    readonly name: string;
    readonly type: RawFieldType;
    readonly linkType?: RawLinkType;
    readonly items?: RawArrayItems;
    readonly localized?: boolean;
    readonly required?: boolean;
    readonly disabled?: boolean;
    readonly omitted?: boolean;
    readonly validations?: readonly RawFieldValidation[];
}

export interface RawContentType {
    readonly sys: { readonly id: string; readonly type?: 'ContentType' };
    readonly name: string;
    readonly description?: string | null;
    readonly displayField?: string | null;
    readonly fields: readonly RawField[];
}

export interface RawEditorControl {
    readonly fieldId: string;
    readonly widgetId?: string;
    readonly widgetNamespace?: string;
    readonly settings?: { readonly helpText?: string } & Readonly<Record<string, unknown>>;
}

export interface RawEditorInterface {
    readonly sys: {
        readonly id?: string;
        readonly type?: 'EditorInterface';
        readonly contentType: ContentfulLink<'ContentType'>;
    };
    readonly controls?: readonly RawEditorControl[];
}

export interface RawLocale {
    readonly code: string;
    readonly name: string;
    readonly default?: boolean;
    readonly fallbackCode?: string | null;
    readonly optional?: boolean;
}

export interface ContentfulExport {
    readonly contentTypes: readonly RawContentType[];
    readonly editorInterfaces?: readonly RawEditorInterface[];
    readonly locales?: readonly RawLocale[];
}
