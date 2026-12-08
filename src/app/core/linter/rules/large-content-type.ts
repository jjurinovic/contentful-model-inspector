import { defineRule } from '../lint-rule';

export const largeContentType = defineRule({
    id: 'large-content-type',
    severity: 'warning',
    title: 'Very large content type',
    docs:
        'Content types with many fields are hard to edit and usually mix several concerns ' +
        '(e.g. SEO, layout and copy). Split them into smaller, referenced types. Contentful ' +
        'allows at most 50 fields per content type.',
    settings: ['maxFieldCount'],
    check: ({ model, settings }) =>
        model.contentTypes
            .filter((ct) => ct.fields.length > settings.maxFieldCount)
            .map((ct) => ({
                contentTypeId: ct.id,
                message: `"${ct.id}" has ${ct.fields.length} fields (threshold ${settings.maxFieldCount}).`,
                params: {
                    contentType: ct.id,
                    count: ct.fields.length,
                    max: settings.maxFieldCount,
                },
            })),
});
