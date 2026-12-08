import { defineRule } from '../lint-rule';

export type IdCase = 'camelCase' | 'PascalCase' | 'snake_case' | 'kebab-case' | 'other';

export function detectIdCase(id: string): IdCase {
    if (/^[a-z][a-zA-Z0-9]*$/.test(id)) return 'camelCase';

    if (/^[A-Z][a-zA-Z0-9]*$/.test(id)) return 'PascalCase';

    if (/^[a-z][a-z0-9]*(_[a-z0-9]+)+$/.test(id)) return 'snake_case';

    if (/^[a-z][a-z0-9]*(-[a-z0-9]+)+$/.test(id)) return 'kebab-case';

    return 'other';
}

export const fieldIdNaming = defineRule({
    id: 'field-id-naming',
    severity: 'info',
    title: 'Inconsistent field ID naming',
    docs:
        'Field IDs become property names in API responses and generated types. Contentful ' +
        'generates camelCase IDs by default; mixing styles (snake_case, PascalCase, ...) ' +
        'leads to inconsistent front-end code. Field IDs cannot be renamed in place, so fix ' +
        'this early or with a migration script.',
    check: ({ model }) =>
        model.contentTypes.flatMap((ct) =>
            ct.fields
                .map((f) => ({ field: f, style: detectIdCase(f.id) }))
                .filter(({ style }) => style !== 'camelCase')
                .map(({ field, style }) => ({
                    contentTypeId: ct.id,
                    fieldId: field.id,
                    message: `Field ID "${field.id}" is ${style}, expected camelCase.`,
                    params: { field: field.id, style },
                })),
        ),
});
