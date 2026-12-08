import { defineRule } from '../lint-rule';

export const missingDisplayField = defineRule({
    id: 'missing-display-field',
    severity: 'warning',
    title: 'No display field',
    docs:
        'Without a display field, entries of this type show up as "Untitled" in the entry ' +
        'list, reference pickers and search, which makes them hard to find. Set a short ' +
        'text field (usually a title or internal name) as the entry title.',
    check: ({ model }) =>
        model.contentTypes
            .filter((ct) => ct.displayField === null)
            .map((ct) => ({
                contentTypeId: ct.id,
                message: `"${ct.id}" has no display field.`,
                params: { contentType: ct.id },
            })),
});
