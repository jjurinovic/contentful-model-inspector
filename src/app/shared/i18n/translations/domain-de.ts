import type { ParseIssueCode } from '../../../core/parser';

/**
 * German texts for messages produced by the framework-free core. English
 * lives next to the code that produces it (rules and parser), so the core
 * stays usable without the UI. Placeholders match each finding's `params`.
 */

export interface RuleTexts {
    readonly title: string;
    readonly docs: string;
    readonly messages: Readonly<Record<string, string>>;
}

export const RULES_DE: Readonly<Record<string, RuleTexts>> = {
    'unrestricted-reference': {
        title: 'Referenz ohne Content-Typ-Validierung',
        docs:
            'Eine Eintragsreferenz ohne „linkContentType“-Validierung akzeptiert Einträge jedes Content-Typs. ' +
            'Redakteure können Falsches verlinken, das Frontend muss jeden möglichen Typ behandeln und der Graph ' +
            'kann nicht zeigen, wohin die Referenz wirklich zeigt. Füge die Validierung „Nur bestimmten Eintragstyp ' +
            'akzeptieren“ hinzu. Rich-Text-Felder mit eingebetteten Einträgen werden als Hinweis gemeldet, da ' +
            'uneingeschränkte Einbettungen manchmal gewollt sind.',
        messages: {
            default: 'Referenzfeld „{field}“ kann auf Einträge jedes Content-Typs zeigen.',
            richText: 'Rich-Text-Feld „{field}“ kann Einträge jedes Content-Typs einbetten.',
        },
    },
    'circular-reference': {
        title: 'Zirkuläre Referenzkette',
        docs:
            'Content-Typen verweisen in einer Schleife aufeinander. Beim Auflösen von Links (z. B. mit „include“ ' +
            'oder GraphQL) werden dieselben Einträge mehrfach geladen, und naive rekursive Renderer terminieren nie. ' +
            'Unterbrich die Schleife oder begrenze die Tiefe im Client. Ein Typ, der auf sich selbst verweist ' +
            '(z. B. eine Kategorie mit Elternkategorie), ist ein übliches Baummuster und wird als Hinweis gemeldet.',
        messages: {
            default: 'Zirkuläre Referenz: {chain}.',
            self: '„{contentType}“ verweist auf sich selbst.',
        },
    },
    'reference-depth': {
        title: 'Tiefe Referenzkette',
        docs:
            'Die längste Referenzkette ab diesem Content-Typ ist länger als der eingestellte Schwellenwert. ' +
            'Tief verschachtelte Inhalte sind für Redakteure schwer zu überblicken, und die Delivery API löst ' +
            'höchstens 10 Ebenen von Links pro Anfrage auf. Erwäge eine flachere Struktur. Gemeldet wird nur der ' +
            'Anfang jeder zu tiefen Kette; Zyklen werden zusammengefasst und von „circular-reference“ gemeldet.',
        messages: {
            default: 'Referenzkette der Tiefe {depth} überschreitet {max}: {chain}.',
        },
    },
    'orphaned-content-type': {
        title: 'Verwaister Content-Typ',
        docs:
            'Kein anderer Content-Typ verweist auf diesen, und er sieht nicht wie ein Einstiegspunkt aus (kein ' +
            'Slug-/URL-Feld, ID passt zu keinem Top-Level-Muster aus den Einstellungen). Er ist vielleicht ' +
            'ungenutzt, oder den Referenzen fehlen Validierungen. Gibt es uneingeschränkte Referenzen, wird die ' +
            'Meldung zum Hinweis herabgestuft. Füge die ID zu den Top-Level-Mustern hinzu, um sie auszublenden.',
        messages: {
            default: '„{contentType}“ wird von keinem anderen Content-Typ referenziert.',
            uncertain:
                '„{contentType}“ wird von keiner validierten Referenz verwendet (uneingeschränkte Referenzen könnten trotzdem darauf zeigen).',
        },
    },
    'missing-display-field': {
        title: 'Kein Anzeigefeld',
        docs:
            'Ohne Anzeigefeld erscheinen Einträge dieses Typs als „Untitled“ in der Eintragsliste, in ' +
            'Referenzauswahlen und in der Suche und sind schwer zu finden. Lege ein kurzes Textfeld (meist Titel ' +
            'oder interner Name) als Eintragstitel fest.',
        messages: {
            default: '„{contentType}“ hat kein Anzeigefeld.',
        },
    },
    'large-content-type': {
        title: 'Sehr großer Content-Typ',
        docs:
            'Content-Typen mit vielen Feldern sind schwer zu bearbeiten und vermischen meist mehrere Belange ' +
            '(z. B. SEO, Layout und Text). Teile sie in kleinere, referenzierte Typen auf. Contentful erlaubt ' +
            'höchstens 50 Felder pro Content-Typ.',
        messages: {
            default: '„{contentType}“ hat {count} Felder (Schwellenwert {max}).',
        },
    },
    'required-without-guidance': {
        title: 'Pflichtfeld ohne Validierung oder Hilfetext',
        docs:
            'Pflichtfelder blockieren das Veröffentlichen, bis sie ausgefüllt sind, daher sollten Redakteure ' +
            'wissen, was ein guter Wert ist. Füge eine Validierung (Länge, Muster, erlaubte Werte, Eintragstyp) ' +
            'oder einen Hilfetext in den Editor-Einstellungen hinzu. Enthält der Export keine Editor-Interfaces, ' +
            'sind Hilfetexte unbekannt und nur Validierungen werden berücksichtigt.',
        messages: {
            default: 'Pflichtfeld „{field}“ hat weder Validierung noch Hilfetext.',
        },
    },
    'field-id-naming': {
        title: 'Uneinheitliche Feld-IDs',
        docs:
            'Feld-IDs werden zu Eigenschaftsnamen in API-Antworten und generierten Typen. Contentful erzeugt ' +
            'standardmäßig camelCase-IDs; gemischte Stile (snake_case, PascalCase, …) führen zu uneinheitlichem ' +
            'Frontend-Code. Feld-IDs lassen sich nicht direkt umbenennen, also behebe das früh oder per Migrationsskript.',
        messages: {
            default: 'Feld-ID „{field}“ ist {style}, erwartet wird camelCase.',
        },
    },
    'localized-single-locale': {
        title: 'Lokalisierte Felder bei nur einer Sprache',
        docs:
            'Der Space hat nur eine Sprache, aber einige Felder sind als lokalisiert markiert. Das hat derzeit ' +
            'keine Wirkung und bläht API-Antworten mit locale=* auf. Das ist in Ordnung, wenn weitere Sprachen ' +
            'geplant sind; andernfalls deaktiviere die Lokalisierung dieser Felder.',
        messages: {
            default:
                '{count} lokalisierte(s) Feld(er) in „{contentType}“, aber es gibt nur eine Sprache: {fields}.',
        },
    },
};

export const PARSE_ISSUES_DE: Readonly<Record<ParseIssueCode, string>> = {
    invalidJson: 'Die Datei ist kein gültiges JSON: {detail}',
    notAnObject: 'Auf oberster Ebene wird ein JSON-Objekt erwartet.',
    missingContentTypes:
        'Das Array „contentTypes“ fehlt. Exportiere mit `contentful space export --content-model-only`.',
    invalidContentType: 'Ein Content-Typ muss ein Objekt sein.',
    missingContentTypeId: 'Einem Content-Typ fehlt „sys.id“.',
    duplicateContentTypeId: 'Doppelte Content-Typ-ID „{id}“.',
    missingFields: 'Content-Typ „{contentType}“ hat kein Array „fields“.',
    invalidField: 'Ein Feld von „{contentType}“ ist kein Objekt.',
    missingFieldId: 'Einem Feld von „{contentType}“ fehlt die „id“.',
    missingFieldType: 'Feld „{contentType}.{field}“ hat keinen „type“.',
    invalidLinkType: 'Link-Feld „{contentType}.{field}“ braucht linkType „Entry“ oder „Asset“.',
    missingArrayItems: 'Array-Feld „{contentType}.{field}“ hat keine gültige „items“-Definition.',
    emptyContentTypes: 'Der Export enthält keine Content-Typen.',
    duplicateFieldId: 'Content-Typ „{contentType}“ hat die Feld-ID „{field}“ doppelt.',
    unknownFieldType: 'Feld „{contentType}.{field}“ hat den unbekannten Typ „{type}“.',
    invalidValidation: 'Ungültige Validierung in „{contentType}.{field}“ wird ignoriert.',
    missingLocales:
        'Kein Abschnitt „locales“ gefunden; sprachbezogene Prüfungen werden übersprungen.',
    invalidLocale: 'Sprache ohne „code“ wird ignoriert.',
    invalidEditorInterface: 'Editor-Interface ohne „sys.contentType.sys.id“ wird ignoriert.',
    editorInterfaceUnknownContentType:
        'Editor-Interface verweist auf den unbekannten Content-Typ „{contentType}“.',
    displayFieldNotFound: 'Anzeigefeld „{field}“ von „{contentType}“ existiert nicht.',
    unknownTargetContentType:
        'Feld „{contentType}.{field}“ verweist auf den unbekannten Content-Typ „{target}“.',
    tooManyIssues: 'Mehr als {max} Meldungen; der Rest wurde ausgelassen.',
};
