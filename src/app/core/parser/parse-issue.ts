export type ParseIssueCode =
    // fatal
    | 'invalidJson'
    | 'notAnObject'
    | 'missingContentTypes'
    | 'invalidContentType'
    | 'missingContentTypeId'
    | 'duplicateContentTypeId'
    | 'missingFields'
    | 'invalidField'
    | 'missingFieldId'
    | 'missingFieldType'
    | 'invalidLinkType'
    | 'missingArrayItems'
    // non-fatal
    | 'emptyContentTypes'
    | 'duplicateFieldId'
    | 'unknownFieldType'
    | 'invalidValidation'
    | 'missingLocales'
    | 'invalidLocale'
    | 'invalidEditorInterface'
    | 'editorInterfaceUnknownContentType'
    | 'displayFieldNotFound'
    | 'unknownTargetContentType'
    | 'tooManyIssues';

export type ParseIssueSeverity = 'error' | 'warning';

export interface ParseIssue {
    readonly code: ParseIssueCode;
    readonly severity: ParseIssueSeverity;
    readonly path: string;
    readonly message: string;
    readonly params: Readonly<Record<string, string | number>>;
}
