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
  /** JSON-path-like location, e.g. `contentTypes[2].fields[0].type`. */
  readonly path: string;
  /** English fallback message; the UI may translate based on `code` + `params`. */
  readonly message: string;
  readonly params: Readonly<Record<string, string | number>>;
}
