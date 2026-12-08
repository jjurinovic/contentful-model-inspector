/**
 * Concise builders for normalized models, used by unit tests only.
 */
import type {
    ContentModel,
    ContentType,
    Field,
    FieldReference,
    Locale,
} from '../model/content-model';

export function field(id: string, overrides: Partial<Field> = {}): Field {
    return {
        id,
        name: id,
        type: 'Symbol',
        itemsType: null,
        required: false,
        localized: false,
        disabled: false,
        omitted: false,
        validations: [],
        itemValidations: [],
        reference: null,
        helpText: null,
        widgetId: null,
        ...overrides,
    };
}

/** An Entry reference field. `targets: null` means unrestricted. */
export function ref(
    id: string,
    targets: readonly string[] | null,
    source: FieldReference['source'] = 'link',
    overrides: Partial<Field> = {},
): Field {
    const type = source === 'link' ? 'Link' : source === 'array' ? 'Array' : 'RichText';

    return field(id, {
        type,
        itemsType: source === 'array' ? 'Link' : null,
        reference: { linkType: 'Entry', source, targets },
        ...overrides,
    });
}

export function contentType(
    id: string,
    fields: Field[] = [field('title')],
    overrides: Partial<ContentType> = {},
): ContentType {
    return {
        id,
        name: id,
        description: null,
        displayField: fields[0]?.id ?? null,
        fields,
        ...overrides,
    };
}

export const EN: Locale = { code: 'en-US', name: 'English', isDefault: true, fallbackCode: null };
export const DE: Locale = {
    code: 'de-DE',
    name: 'German',
    isDefault: false,
    fallbackCode: 'en-US',
};

export function model(
    contentTypes: ContentType[],
    overrides: Partial<ContentModel> = {},
): ContentModel {
    return {
        contentTypes,
        locales: [EN, DE],
        hasEditorInterfaces: true,
        hasLocales: true,
        ...overrides,
    };
}
