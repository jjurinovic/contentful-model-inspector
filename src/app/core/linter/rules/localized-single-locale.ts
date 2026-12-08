import { defineRule, type LintFinding } from '../lint-rule';

export const localizedSingleLocale = defineRule({
    id: 'localized-single-locale',
    severity: 'info',
    title: 'Localized fields with a single locale',
    docs:
        'The space has only one locale, but some fields are marked as localized. This has ' +
        'no effect today and adds noise to API responses when using locale=*. It is fine if ' +
        'more locales are planned; otherwise disable localization on these fields.',
    check: ({ model }) => {
        if (!model.hasLocales || model.locales.length !== 1) return [];

        return model.contentTypes.flatMap((ct): LintFinding[] => {
            const localized = ct.fields.filter((f) => f.localized).map((f) => f.id);

            if (localized.length === 0) return [];

            const fields = localized.join(', ');

            return [
                {
                    contentTypeId: ct.id,
                    message: `${localized.length} localized field(s) in "${ct.id}" but only one locale exists: ${fields}.`,
                    params: { contentType: ct.id, count: localized.length, fields },
                },
            ];
        });
    },
});
