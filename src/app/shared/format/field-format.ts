import type { Field, FieldValidation } from '../../core/model/content-model';

/** Compact type label, e.g. `Symbol`, `Link<Entry>`, `Array<Link<Asset>>`. */
export function describeFieldType(field: Field): string {
    const linkType = field.reference?.linkType;

    if (field.type === 'Link') return `Link<${linkType ?? '?'}>`;

    if (field.type === 'Array') {
        const item =
            field.itemsType === 'Link' ? `Link<${linkType ?? '?'}>` : (field.itemsType ?? '?');

        return `Array<${item}>`;
    }

    return field.type;
}

/** Short human-readable value for a validation, e.g. `max 80`, `page, article`. */
export function describeValidationValue(validation: FieldValidation): string {
    const { value } = validation;

    if (Array.isArray(value)) return value.map(String).join(', ');

    if (value !== null && typeof value === 'object') {
        const entries = Object.entries(value).filter(([, v]) => v !== null && v !== undefined);

        if (validation.kind === 'nodes') return entries.map(([node]) => node).join(', ');

        return entries
            .map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : String(v)}`)
            .join(', ');
    }

    return String(value);
}
