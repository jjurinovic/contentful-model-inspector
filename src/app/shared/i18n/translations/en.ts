/**
 * English UI strings (source of truth for keys).
 * Flat keys keep lookups and completeness checks trivial.
 */
export const en = {
  'app.title': 'Contentful Model Inspector',
  'app.tagline':
    'Visualize and lint your Contentful content model. Everything runs in your browser.',
  'app.skipToContent': 'Skip to main content',

  'import.heading': 'Inspect a content model',
  'import.dropzone.title': 'Drop your export JSON here',
  'import.dropzone.or': 'or',
  'import.choose': 'Choose file',
  'import.privacy': 'Your file is processed locally and never leaves your browser.',
  'import.loading': 'Loading…',
  'import.examples.heading': 'No export at hand? Try an example',
  'import.example.clean': 'Clean model',
  'import.example.clean.desc': 'A tidy editorial model that passes every rule.',
  'import.example.messy': 'Messy model',
  'import.example.messy.desc': 'An online shop model that triggers every rule.',
  'import.howto.heading': 'How do I export my content model?',
  'import.howto.install': 'Install the Contentful CLI:',
  'import.howto.login': 'Log in:',
  'import.howto.export': 'Export the content model and import the resulting JSON file here:',
  'import.errors.heading': 'Could not import {file}',
  'import.errors.dismiss': 'Dismiss errors',
  'import.error.notJson':
    'This is not a JSON file. Choose the .json file created by the Contentful CLI.',
  'import.error.tooLarge':
    'The file is larger than 20 MB, which is far too large for a content model export.',
  'import.error.readFailed': 'The file could not be read.',
  'import.error.exampleFailed':
    'The example could not be loaded. Check your connection and try again.',

  'header.openFile': 'Open file',
  'header.theme': 'Theme: {theme}. Click to change.',
  'header.theme.system': 'system',
  'header.theme.light': 'light',
  'header.theme.dark': 'dark',

  'severity.error': 'Error',
  'severity.warning': 'Warning',
  'severity.info': 'Info',

  'workspace.label': 'Content model',
  'search.label': 'Filter content types',
  'search.placeholder': 'Filter by name or ID…',
  'search.results': '{count} matching content types',

  'list.caption': 'Content types with field counts, references and lint issues',
  'list.summary': 'Showing {shown} of {total} content types',
  'list.onlyIssues': 'Only with issues',
  'list.col.name': 'Content type',
  'list.col.fields': 'Fields',
  'list.col.incoming': 'Incoming',
  'list.col.outgoing': 'Outgoing',
  'list.col.targets': 'References to',
  'list.col.issues': 'Issues',
  'list.noTargets': 'No references',
  'list.noIssues': 'No issues',
  'list.empty': 'No content types match the current filter.',

  'details.label': 'Content type details',
  'details.close': 'Close details',
  'details.displayField': 'Display field',
  'details.fieldCount': 'Fields',
  'details.none': 'None',
  'details.issues': 'Issues',
  'details.referencesTo': 'References to',
  'details.referencedBy': 'Referenced by',
  'details.noReferencesTo': 'This content type does not reference others.',
  'details.noReferencedBy': 'No content type references this one.',
  'details.fields': 'Fields',
  'details.validations': 'Validations',
  'details.tag.title': 'Entry title',
  'details.tag.required': 'Required',
  'details.tag.localized': 'Localized',
  'details.tag.disabled': 'Disabled in editor',
  'details.tag.omitted': 'Omitted from API',
  'details.tag.anyType': 'Any entry type',
} as const;
