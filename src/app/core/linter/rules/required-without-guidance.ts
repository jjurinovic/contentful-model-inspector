import { defineRule } from '../lint-rule';

export const requiredWithoutGuidance = defineRule({
    id: 'required-without-guidance',
    severity: 'info',
    title: 'Required field without validation or help text',
    docs:
        'Required fields block publishing until filled in, so editors need to know what a ' +
        'good value looks like. Add a validation (length, pattern, accepted values, entry ' +
        'type) or help text in the editor appearance settings. If the export has no editor ' +
        'interfaces, help texts are unknown and only validations are considered.',
    check: ({ model }) =>
        model.contentTypes.flatMap((ct) =>
            ct.fields
                .filter(
                    (f) =>
                        f.required &&
                        f.validations.length === 0 &&
                        f.itemValidations.length === 0 &&
                        f.helpText === null,
                )
                .map((f) => ({
                    contentTypeId: ct.id,
                    fieldId: f.id,
                    message: `Required field "${f.id}" has no validation or help text.`,
                    params: { field: f.id },
                })),
        ),
});
