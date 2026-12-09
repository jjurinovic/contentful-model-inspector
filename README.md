# Contentful Model Inspector

Visualize and lint a [Contentful](https://www.contentful.com/) content model, entirely in your browser.

Drop in the JSON from `contentful space export --content-model-only` and get an interactive
graph of your content types and their references, a sortable table view, and a list of
modelling problems (unrestricted references, cycles, deep nesting, orphaned types, …) with
explanations of why they matter. The file never leaves your machine.

![Graph view with the issues panel and the details of a selected content type](docs/screenshots/graph.png)

**Live demo:** _coming soon_

<details>
<summary>More screenshots</summary>

![Import screen with drop zone and example models](docs/screenshots/import.png)
![List view in dark mode with a selected content type](docs/screenshots/list-dark.png)

</details>

## Features

- **Import** by drag and drop or file picker, with clear errors (including JSON paths) for
  malformed exports. Two bundled examples: a clean editorial model and a deliberately messy shop.
- **Graph view** (Cytoscape.js + dagre): content types as nodes, references as directed edges.
  Click or use the arrow keys to select a type. This highlights its neighbours and opens a details
  panel with fields, validations, help texts, outgoing and incoming references. The view also has
  search, zoom, fit, a left-to-right/top-to-bottom layout toggle, and PNG and SVG export.
- **List view**: a sortable, filterable table with field counts, incoming/outgoing references
  and issue counts. It gives you the same information as the graph without the canvas.
- **Linter** with nine rules, grouped by severity. Clicking an issue selects and centres the content
  type. Thresholds, top-level patterns and rule toggles live in a settings dialog and are saved in
  `localStorage`.
- **Reports**: download lint results as JSON (versioned schema) or Markdown.
- **English and German**, **light/dark theme** (follows the system by default).
- **PWA**: installable, and fully usable offline after the first visit, examples included.
- **Accessible**: keyboard operable throughout, visible focus, WAI-ARIA tabs/menu/dialog
  patterns, live announcements. axe scans in CI cover WCAG 2.2 AA in both themes.

### Lint rules

| Rule                        | Default | What it finds                                                                    |
| --------------------------- | ------- | -------------------------------------------------------------------------------- |
| `unrestricted-reference`    | warning | Entry references without a `linkContentType` validation (rich text embeds: info) |
| `circular-reference`        | warning | Reference cycles, e.g. `article → teaser → article` (self references: info)      |
| `reference-depth`           | warning | Reference chains longer than the configured depth (default 4)                    |
| `orphaned-content-type`     | warning | Types nothing references that don't look like entry points                       |
| `missing-display-field`     | warning | Content types without an entry title field                                       |
| `large-content-type`        | warning | More fields than the threshold (default 25)                                      |
| `required-without-guidance` | info    | Required fields with neither validation nor help text                            |
| `field-id-naming`           | info    | Field IDs that are not camelCase                                                 |
| `localized-single-locale`   | info    | Localized fields in a space with a single locale                                 |

Each rule comes with documentation in the app (ⓘ next to an issue, or in the settings dialog).

## Exporting your content model

```sh
npm install -g contentful-cli
contentful login
contentful space export --space-id <SPACE_ID> --environment-id master --content-model-only
```

This writes a `contentful-export-<space>-<env>-<date>.json` file. Open it in the inspector. The
parser uses `contentTypes`, `editorInterfaces` (for help texts) and `locales`. Everything else in
the file is ignored.

## Getting started

Requires Node 22.22+, 24.15+ or 26+ (same as Angular 22).

```sh
npm install
npm start            # dev server on http://localhost:4200
npm run build        # production build in dist/contentful-model-inspector/browser
```

### Quality checks

```sh
npm run lint         # ESLint (angular-eslint, typescript-eslint strict)
npm run format:check # Prettier
npm run typecheck    # app, unit tests and e2e
npm test             # unit and component tests (Vitest)
npm run e2e          # Playwright e2e and axe accessibility scans (builds and serves the app)
```

CI (GitHub Actions) runs all of these on every push.

## Architecture

```
src/app/
├─ core/                 Framework-free TypeScript, no Angular imports
│  ├─ model/             Types for the raw export and the normalized model
│  ├─ parser/            unknown JSON → ContentModel, with errors/warnings and JSON paths
│  ├─ graph/             Reference graph, Tarjan SCC, cycles, longest chains
│  ├─ linter/            Engine, settings, rules/*.ts (one rule per file) and registry
│  └─ report/            Lint report as JSON and Markdown
├─ state/model.store.ts  The single signal-based store
├─ features/
│  ├─ import/            Drop zone, file picker, example loading (ImportService)
│  ├─ graph/             Cytoscape wrapper, graph view, styles, SVG serializer
│  ├─ list/              Table view and sorting
│  ├─ issues/            Issues panel
│  ├─ details/           Side panel for the selected content type
│  ├─ settings/          Lint settings dialog
│  ├─ report/            Report export menu
│  └─ shell/             Header, workspace layout, tabs, search, language, update banner
└─ shared/               i18n, theme, storage, formatting, icons and badges
```

Data flows in one direction:

```
File / example ─▶ ImportService ─▶ ModelStore.loadText()
                                      │  parse (core/parser)
                                      ▼
            signals: loaded · selectedId · search · settings · focusRequest
                                      │  computed
                                      ▼
            graph (core/graph) · issues (core/linter) · stats · selectedDetails
                                      │
                       graph view · list view · issues · details
```

- **`core/` is plain TypeScript.** Parser, graph algorithms, linter and report builder are pure
  functions with no Angular dependencies. That makes them easy to test, and you can reuse them as is
  in a CLI or a CI check.
- **One store, no NgRx.** `ModelStore` holds a few writable signals. Graph, issues, per-type stats,
  search matches and the details of the selection are `computed`, so changing a lint threshold
  re-runs only the linter and the views that read it.
- **Components are standalone and `OnPush`**, use the built-in control flow, signal inputs and
  outputs, and the app runs zoneless. The graph view (Cytoscape is the largest dependency) sits
  behind `@defer` in its own lazy chunk. The initial bundle is about 85 kB gzipped; the graph chunk (about 140 kB) loads only once a model is open.

## Technical decisions

**Signals for state, RxJS where it fits.** Application state is synchronous and derived: once a
model is loaded, everything else is a function of a handful of values. Signals and `computed`
express that directly and work without zone.js. RxJS is used where streams or cancellation
matter: reading a file (a cancellable `Observable` around `FileReader`), loading examples through
`HttpClient`, debouncing the search input, and service worker update events.

**Cytoscape.js with dagre.** Cytoscape renders to canvas, so it handles large models smoothly. It has
a mature API for selection, classes, animation and image export, and ships TypeScript types.
The dagre layout produces layered, left-to-right diagrams that match how references flow
(page → section → card). The Angular wrapper (`cytoscape-graph.ts`) is deliberately thin. It maps
signal inputs (elements, stylesheet, selection, highlight, focus requests) to imperative
Cytoscape calls and knows nothing about Contentful. Colors come from the same CSS custom properties
as the rest of the UI, so the graph follows the theme.

**Own SVG export.** The common `cytoscape-svg` plugin is GPLv3. Instead of relicensing the
project, `graph-svg.util.ts` serialises nodes, labels and Bézier edges from Cytoscape's computed layout
into clean, standalone SVG (about 100 lines, unit tested).

**A small runtime i18n over Angular's built-in i18n.** `@angular/localize` produces one build per
locale, and switching language means navigating to another deployment path. That complicates
static hosting and the service worker, and needs a reload. This app uses a tiny signal-based
`I18n` service instead:

- flat, typed dictionaries (`translations/en.ts` is the source of truth)
- a missing German key is a compile error
- the language switches instantly and is persisted

The framework-free core keeps emitting English messages plus a code and parameters. The UI
translates them using German templates, and tests check that every placeholder is covered. Exported
reports stay in English on purpose, so they read the same for everyone who receives them.

**Accessibility first, canvas second.** A canvas can't be fully accessible, so the list view and
details panel provide all of the graph's information. The graph itself is keyboard operable and
announces selections. Native `<dialog>`, WAI-ARIA tabs and menu button patterns, `aria-sort` on
table headers, and severity shown as icon + text (never color alone) cover the rest. Playwright
runs axe on every screen in both themes.

## Adding a lint rule

1. Create `src/app/core/linter/rules/my-rule.ts`:

    ```ts
    import { defineRule } from '../lint-rule';

    export const myRule = defineRule({
        id: 'my-rule',
        severity: 'warning',
        title: 'Short title',
        docs: 'Why this matters and how to fix it.',
        check: ({ model, graph, settings }) =>
            model.contentTypes
                .filter((ct) => ct.description === null)
                .map((ct) => ({
                    contentTypeId: ct.id,
                    message: `"${ct.id}" has no description.`,
                    params: { contentType: ct.id },
                })),
    });
    ```

2. Add it to the `LINT_RULES` array in `rules/index.ts`.
3. Write `rules/my-rule.spec.ts`. The helpers in `core/testing/` (`model`, `contentType`, `field`,
   `ref`, `check`) keep tests short.
4. Add the German title, docs and message template to `shared/i18n/translations/domain-de.ts`.
   A test fails if it's missing.
5. If the rule needs a threshold, add it to `LintSettings` (with a default and normalisation) and
   list it under `settings` in the rule.

That's all. The engine, issues panel, settings dialog and reports pick it up automatically.

## Privacy

There is no backend and no analytics. Files are read with `FileReader`, and reports and images are
created as in-memory blobs. Only your settings, theme and language are stored, in `localStorage`.
The example models are fictional.
