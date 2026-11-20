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
  /**
   * Allowed target content type IDs from `linkContentType` validations.
   * `null` means unrestricted: the field may point to any content type.
   * Always `null` for asset links.
   */
  readonly targets: readonly string[] | null;
}

export interface Field {
  readonly id: string;
  readonly name: string;
  readonly type: FieldType | (string & {});
  /** For `Array` fields: the item type (`Symbol`, `Link`, ...). */
  readonly itemsType: string | null;
  readonly required: boolean;
  readonly localized: boolean;
  readonly disabled: boolean;
  readonly omitted: boolean;
  readonly validations: readonly FieldValidation[];
  /** Validations on array items (e.g. `size` of each Symbol). */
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
  /** False when the export had no editor interfaces (help texts unknown). */
  readonly hasEditorInterfaces: boolean;
  /** False when the export had no locales section (locale count unknown). */
  readonly hasLocales: boolean;
}
