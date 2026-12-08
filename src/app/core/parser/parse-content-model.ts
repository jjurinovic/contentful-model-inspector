import type {
    ContentModel,
    ContentType,
    Field,
    FieldReference,
    FieldType,
    FieldValidation,
    LinkType,
    Locale,
} from '../model/content-model';
import {
    bool,
    isNonEmptyString,
    isRecord,
    optionalString,
    stringArray,
    type UnknownRecord,
} from './guards';
import type { ParseIssue, ParseIssueCode, ParseIssueSeverity } from './parse-issue';

export type ParseResult =
    | {
          readonly ok: true;
          readonly model: ContentModel;
          readonly warnings: readonly ParseIssue[];
      }
    | {
          readonly ok: false;
          readonly errors: readonly ParseIssue[];
          readonly warnings: readonly ParseIssue[];
      };

const KNOWN_FIELD_TYPES: ReadonlySet<string> = new Set<FieldType>([
    'Symbol',
    'Text',
    'RichText',
    'Integer',
    'Number',
    'Date',
    'Boolean',
    'Location',
    'Object',
    'Link',
    'Array',
    'ResourceLink',
]);

/** Rich text node types that can reference entries. */
const RICH_TEXT_ENTRY_NODES = [
    'embedded-entry-block',
    'embedded-entry-inline',
    'entry-hyperlink',
] as const;

/** Stop collecting after this many issues of one severity to keep the UI usable. */
const MAX_ISSUES = 50;

class IssueCollector {
    readonly errors: ParseIssue[] = [];
    readonly warnings: ParseIssue[] = [];

    error(code: ParseIssueCode, path: string, message: string, params: ParseIssue['params'] = {}) {
        this.push('error', code, path, message, params);
    }

    warn(code: ParseIssueCode, path: string, message: string, params: ParseIssue['params'] = {}) {
        this.push('warning', code, path, message, params);
    }

    private push(
        severity: ParseIssueSeverity,
        code: ParseIssueCode,
        path: string,
        message: string,
        params: ParseIssue['params'],
    ) {
        const list = severity === 'error' ? this.errors : this.warnings;

        if (list.length < MAX_ISSUES) {
            list.push({ code, severity, path, message, params });
        } else if (list.length === MAX_ISSUES) {
            list.push({
                code: 'tooManyIssues',
                severity,
                path: '',
                message: `More than ${MAX_ISSUES} ${severity}s; the rest were omitted.`,
                params: { max: MAX_ISSUES },
            });
        }
    }
}

/**
 * Parses the text of a Contentful export file. Never throws.
 */
export function parseContentModelJson(text: string): ParseResult {
    let data: unknown;

    try {
        data = JSON.parse(text);
    } catch (e) {
        const detail = e instanceof Error ? e.message : String(e);

        return {
            ok: false,
            errors: [
                {
                    code: 'invalidJson',
                    severity: 'error',
                    path: '',
                    message: `The file is not valid JSON: ${detail}`,
                    params: { detail },
                },
            ],
            warnings: [],
        };
    }

    return parseContentModel(data);
}

/**
 * Validates and normalizes a parsed Contentful export. Pure and never throws:
 * structural problems are reported as `errors`, recoverable ones as `warnings`.
 */
export function parseContentModel(input: unknown): ParseResult {
    const issues = new IssueCollector();

    if (!isRecord(input)) {
        issues.error('notAnObject', '', 'Expected a JSON object at the top level.');

        return { ok: false, errors: issues.errors, warnings: issues.warnings };
    }

    const rawTypes = input['contentTypes'];

    if (!Array.isArray(rawTypes)) {
        issues.error(
            'missingContentTypes',
            'contentTypes',
            'Missing "contentTypes" array. Export with `contentful space export --content-model-only`.',
        );

        return { ok: false, errors: issues.errors, warnings: issues.warnings };
    }

    if (rawTypes.length === 0) {
        issues.warn('emptyContentTypes', 'contentTypes', 'The export contains no content types.');
    }

    const contentTypes: ContentType[] = [];
    const seenIds = new Set<string>();
    rawTypes.forEach((raw, i) => {
        const ct = parseContentType(raw, `contentTypes[${i}]`, issues);

        if (!ct) return;

        if (seenIds.has(ct.id)) {
            issues.error(
                'duplicateContentTypeId',
                `contentTypes[${i}].sys.id`,
                `Duplicate content type ID "${ct.id}".`,
                { id: ct.id },
            );

            return;
        }

        seenIds.add(ct.id);
        contentTypes.push(ct);
    });

    // The CLI writes `editorInterfaces`; accept the singular key from older tooling too.
    const editorKey =
        (['editorInterfaces', 'editorInterface'] as const).find((k) => Array.isArray(input[k])) ??
        null;
    const rawEditors = editorKey ? input[editorKey] : undefined;
    const withEditor =
        editorKey && Array.isArray(rawEditors)
            ? applyEditorInterfaces(contentTypes, rawEditors, editorKey, issues)
            : contentTypes;

    const rawLocales = input['locales'];
    const hasLocales = Array.isArray(rawLocales);
    const locales = Array.isArray(rawLocales) ? parseLocales(rawLocales, issues) : [];

    if (!hasLocales) {
        issues.warn(
            'missingLocales',
            'locales',
            'No "locales" section found; locale-related checks are skipped.',
        );
    }

    reportUnknownTargets(withEditor, issues);

    if (issues.errors.length > 0) {
        return { ok: false, errors: issues.errors, warnings: issues.warnings };
    }

    return {
        ok: true,
        model: {
            contentTypes: withEditor,
            locales,
            hasEditorInterfaces: editorKey !== null,
            hasLocales,
        },
        warnings: issues.warnings,
    };
}

function parseContentType(raw: unknown, path: string, issues: IssueCollector): ContentType | null {
    if (!isRecord(raw)) {
        issues.error('invalidContentType', path, 'Content type must be an object.');

        return null;
    }

    const sys = raw['sys'];
    const id = isRecord(sys) ? sys['id'] : undefined;

    if (!isNonEmptyString(id)) {
        issues.error('missingContentTypeId', `${path}.sys.id`, 'Content type is missing "sys.id".');

        return null;
    }

    const rawFields = raw['fields'];

    if (!Array.isArray(rawFields)) {
        issues.error(
            'missingFields',
            `${path}.fields`,
            `Content type "${id}" has no "fields" array.`,
            {
                contentType: id,
            },
        );

        return null;
    }

    const fields: Field[] = [];
    const seenFieldIds = new Set<string>();
    rawFields.forEach((rf, j) => {
        const field = parseField(rf, `${path}.fields[${j}]`, id, issues);

        if (!field) return;

        if (seenFieldIds.has(field.id)) {
            issues.warn(
                'duplicateFieldId',
                `${path}.fields[${j}].id`,
                `Content type "${id}" has duplicate field ID "${field.id}".`,
                { contentType: id, field: field.id },
            );

            return;
        }

        seenFieldIds.add(field.id);
        fields.push(field);
    });

    const displayField = optionalString(raw['displayField']);

    if (displayField !== null && !seenFieldIds.has(displayField)) {
        issues.warn(
            'displayFieldNotFound',
            `${path}.displayField`,
            `Display field "${displayField}" of "${id}" does not exist.`,
            { contentType: id, field: displayField },
        );
    }

    return {
        id,
        name: isNonEmptyString(raw['name']) ? raw['name'] : id,
        description: optionalString(raw['description']),
        displayField,
        fields,
    };
}

function parseField(
    raw: unknown,
    path: string,
    contentTypeId: string,
    issues: IssueCollector,
): Field | null {
    if (!isRecord(raw)) {
        issues.error('invalidField', path, `A field of "${contentTypeId}" is not an object.`, {
            contentType: contentTypeId,
        });

        return null;
    }

    const id = raw['id'];

    if (!isNonEmptyString(id)) {
        issues.error('missingFieldId', `${path}.id`, `A field of "${contentTypeId}" has no "id".`, {
            contentType: contentTypeId,
        });

        return null;
    }

    const type = raw['type'];

    if (!isNonEmptyString(type)) {
        issues.error(
            'missingFieldType',
            `${path}.type`,
            `Field "${contentTypeId}.${id}" has no "type".`,
            { contentType: contentTypeId, field: id },
        );

        return null;
    }

    if (!KNOWN_FIELD_TYPES.has(type)) {
        issues.warn(
            'unknownFieldType',
            `${path}.type`,
            `Field "${contentTypeId}.${id}" has unknown type "${type}".`,
            { contentType: contentTypeId, field: id, type },
        );
    }

    const ctx = { contentType: contentTypeId, field: id };
    const validations = parseValidations(raw['validations'], `${path}.validations`, ctx, issues);
    let itemsType: string | null = null;
    let itemValidations: FieldValidation[] = [];
    let reference: FieldReference | null = null;

    if (type === 'Link') {
        const linkType = parseLinkType(raw['linkType'], `${path}.linkType`, ctx, issues);

        if (!linkType) return null;

        reference = linkReference(linkType, 'link', raw['validations']);
    } else if (type === 'Array') {
        const items = raw['items'];

        if (!isRecord(items) || !isNonEmptyString(items['type'])) {
            issues.error(
                'missingArrayItems',
                `${path}.items`,
                `Array field "${contentTypeId}.${id}" has no valid "items" definition.`,
                ctx,
            );

            return null;
        }

        itemsType = items['type'];
        itemValidations = parseValidations(
            items['validations'],
            `${path}.items.validations`,
            ctx,
            issues,
        );

        if (itemsType === 'Link') {
            const linkType = parseLinkType(
                items['linkType'],
                `${path}.items.linkType`,
                ctx,
                issues,
            );

            if (!linkType) return null;

            reference = linkReference(linkType, 'array', items['validations']);
        }
    } else if (type === 'RichText') {
        reference = richTextReference(raw['validations']);
    }

    return {
        id,
        name: isNonEmptyString(raw['name']) ? raw['name'] : id,
        type,
        itemsType,
        required: bool(raw['required']),
        localized: bool(raw['localized']),
        disabled: bool(raw['disabled']),
        omitted: bool(raw['omitted']),
        validations,
        itemValidations,
        reference,
        helpText: null,
        widgetId: null,
    };
}

function parseLinkType(
    value: unknown,
    path: string,
    ctx: { contentType: string; field: string },
    issues: IssueCollector,
): LinkType | null {
    if (value === 'Entry' || value === 'Asset') return value;

    issues.error(
        'invalidLinkType',
        path,
        `Link field "${ctx.contentType}.${ctx.field}" must have linkType "Entry" or "Asset".`,
        ctx,
    );

    return null;
}

function parseValidations(
    value: unknown,
    path: string,
    ctx: { contentType: string; field: string },
    issues: IssueCollector,
): FieldValidation[] {
    if (value === undefined || value === null) return [];

    if (!Array.isArray(value)) {
        issues.warn('invalidValidation', path, 'Validations must be an array; ignored.', ctx);

        return [];
    }

    const result: FieldValidation[] = [];
    value.forEach((v, k) => {
        if (!isRecord(v)) {
            issues.warn('invalidValidation', `${path}[${k}]`, 'Validation must be an object.', ctx);

            return;
        }

        const message = optionalString(v['message']);

        for (const [kind, val] of Object.entries(v)) {
            if (kind !== 'message') result.push({ kind, value: val, message });
        }
    });

    return result;
}

/** Collects `linkContentType` across all validation objects; `null` if none restrict targets. */
function collectLinkTargets(validations: unknown): string[] | null {
    if (!Array.isArray(validations)) return null;

    let targets: string[] | null = null;

    for (const v of validations) {
        if (isRecord(v) && Array.isArray(v['linkContentType'])) {
            targets = [...(targets ?? []), ...stringArray(v['linkContentType'])];
        }
    }

    return targets ? [...new Set(targets)] : null;
}

function linkReference(
    linkType: LinkType,
    source: 'link' | 'array',
    validations: unknown,
): FieldReference {
    return {
        linkType,
        source,
        targets: linkType === 'Entry' ? collectLinkTargets(validations) : null,
    };
}

/**
 * Rich text can reference entries through embedded entry nodes and entry
 * hyperlinks. If `enabledNodeTypes` is absent, all node types are allowed.
 * Targets are restricted only if every enabled entry node has a
 * `linkContentType` constraint under `nodes`.
 */
function richTextReference(validations: unknown): FieldReference | null {
    const list: UnknownRecord[] = Array.isArray(validations) ? validations.filter(isRecord) : [];
    const enabledRule = list.find((v) => Array.isArray(v['enabledNodeTypes']));
    const enabled = enabledRule ? new Set(stringArray(enabledRule['enabledNodeTypes'])) : null;
    const entryNodes = RICH_TEXT_ENTRY_NODES.filter((n) => enabled === null || enabled.has(n));

    if (entryNodes.length === 0) return null;

    const nodesRule = list.find((v) => isRecord(v['nodes']));
    const nodes = nodesRule && isRecord(nodesRule['nodes']) ? nodesRule['nodes'] : {};

    const targets = new Set<string>();

    for (const node of entryNodes) {
        const nodeTargets = collectLinkTargets(nodes[node]);

        if (nodeTargets === null) {
            return { linkType: 'Entry', source: 'richText', targets: null };
        }

        nodeTargets.forEach((t) => targets.add(t));
    }

    return { linkType: 'Entry', source: 'richText', targets: [...targets] };
}

function applyEditorInterfaces(
    contentTypes: ContentType[],
    rawList: unknown[],
    key: string,
    issues: IssueCollector,
): ContentType[] {
    const byType = new Map<
        string,
        Map<string, { helpText: string | null; widgetId: string | null }>
    >();
    const knownIds = new Set(contentTypes.map((ct) => ct.id));

    rawList.forEach((raw, i) => {
        const path = `${key}[${i}]`;
        const sys = isRecord(raw) ? raw['sys'] : undefined;
        const ctLink = isRecord(sys) ? sys['contentType'] : undefined;
        const ctSys = isRecord(ctLink) ? ctLink['sys'] : undefined;
        const ctId = isRecord(ctSys) ? ctSys['id'] : undefined;

        if (!isRecord(raw) || !isNonEmptyString(ctId)) {
            issues.warn(
                'invalidEditorInterface',
                path,
                'Editor interface without "sys.contentType.sys.id"; ignored.',
            );

            return;
        }

        if (!knownIds.has(ctId)) {
            issues.warn(
                'editorInterfaceUnknownContentType',
                `${path}.sys.contentType`,
                `Editor interface refers to unknown content type "${ctId}".`,
                { contentType: ctId },
            );

            return;
        }

        const controls = new Map<string, { helpText: string | null; widgetId: string | null }>();
        const rawControls = raw['controls'];

        if (Array.isArray(rawControls)) {
            for (const c of rawControls) {
                if (!isRecord(c) || !isNonEmptyString(c['fieldId'])) continue;

                const settings = c['settings'];
                controls.set(c['fieldId'], {
                    helpText: isRecord(settings) ? optionalString(settings['helpText']) : null,
                    widgetId: optionalString(c['widgetId']),
                });
            }
        }

        byType.set(ctId, controls);
    });

    return contentTypes.map((ct) => {
        const controls = byType.get(ct.id);

        if (!controls) return ct;

        return {
            ...ct,
            fields: ct.fields.map((f) => {
                const control = controls.get(f.id);

                return control ? { ...f, ...control } : f;
            }),
        };
    });
}

function parseLocales(rawList: unknown[], issues: IssueCollector): Locale[] {
    const locales: Locale[] = [];
    rawList.forEach((raw, i) => {
        if (!isRecord(raw) || !isNonEmptyString(raw['code'])) {
            issues.warn('invalidLocale', `locales[${i}]`, 'Locale without "code"; ignored.');

            return;
        }

        locales.push({
            code: raw['code'],
            name: isNonEmptyString(raw['name']) ? raw['name'] : raw['code'],
            isDefault: bool(raw['default']),
            fallbackCode: optionalString(raw['fallbackCode']),
        });
    });

    return locales;
}

function reportUnknownTargets(contentTypes: readonly ContentType[], issues: IssueCollector) {
    const known = new Set(contentTypes.map((ct) => ct.id));

    for (const ct of contentTypes) {
        for (const field of ct.fields) {
            for (const target of field.reference?.targets ?? []) {
                if (!known.has(target)) {
                    issues.warn(
                        'unknownTargetContentType',
                        `${ct.id}.${field.id}`,
                        `Field "${ct.id}.${field.id}" references unknown content type "${target}".`,
                        { contentType: ct.id, field: field.id, target },
                    );
                }
            }
        }
    }
}
