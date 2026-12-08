import { defineRule, type LintFinding } from '../lint-rule';

export const unrestrictedReference = defineRule({
    id: 'unrestricted-reference',
    severity: 'warning',
    title: 'Reference without content type validation',
    docs:
        'An entry reference without a "linkContentType" validation accepts entries of any ' +
        'content type. Editors can link the wrong thing, front-end code has to handle every ' +
        'possible type, and the model graph cannot show where the reference really points. ' +
        'Add an "Accept only specified entry type" validation. Rich text fields that allow ' +
        'embedded entries or entry hyperlinks are reported as info, because unrestricted ' +
        'embeds are sometimes intentional.',
    check: ({ model }) =>
        model.contentTypes.flatMap((ct) =>
            ct.fields.flatMap((field): LintFinding[] => {
                const ref = field.reference;

                if (ref?.linkType !== 'Entry' || ref.targets !== null) return [];

                const richText = ref.source === 'richText';

                return [
                    {
                        contentTypeId: ct.id,
                        fieldId: field.id,
                        ...(richText ? { severity: 'info' as const, messageId: 'richText' } : {}),
                        message: richText
                            ? `Rich text field "${field.id}" can embed entries of any content type.`
                            : `Reference field "${field.id}" can point to entries of any content type.`,
                        params: { field: field.id },
                    },
                ];
            }),
        ),
});
