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
} as const;
