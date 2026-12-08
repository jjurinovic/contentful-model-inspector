/**
 * Normalized, framework-free representation of a Contentful content model.
 * Produced by the parser, consumed by the graph builder, linter and UI.
 */

export type FieldType =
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

export type LinkType = 'Entry' | 'Asset';

/**
 * A single validation, normalized from Contentful's
 * `{ <kind>: <value>, message?: string }` shape.
 */
export interface FieldValidation {
    readonly kind: string;
    readonly value: unknown;
    readonly message: string | null;
}

/**
 * Where a reference is declared:
 * - `link`: a single `Link` field
 * - `array`: an `Array` of `Link` items
 * - `richText`: embedded entries / entry hyperlinks inside a `RichText` field
 */
export type ReferenceSource = 'link' | 'array' | 'richText';

export interface FieldReference {
    readonly linkType: LinkType;
    readonly source: ReferenceSource;
    readonly targets: readonly string[] | null;
}

export interface Field {
    readonly id: string;
    readonly name: string;
    readonly type: FieldType | (string & {});
    readonly itemsType: string | null;
    readonly required: boolean;
    readonly localized: boolean;
    readonly disabled: boolean;
    readonly omitted: boolean;
    readonly validations: readonly FieldValidation[];
    readonly itemValidations: readonly FieldValidation[];
    readonly reference: FieldReference | null;
    readonly helpText: string | null;
    readonly widgetId: string | null;
}

export interface ContentType {
    readonly id: string;
    readonly name: string;
    readonly description: string | null;
    readonly displayField: string | null;
    readonly fields: readonly Field[];
}

export interface Locale {
    readonly code: string;
    readonly name: string;
    readonly isDefault: boolean;
    readonly fallbackCode: string | null;
}

export interface ContentModel {
    readonly contentTypes: readonly ContentType[];
    readonly locales: readonly Locale[];
    readonly hasEditorInterfaces: boolean;
    readonly hasLocales: boolean;
}
