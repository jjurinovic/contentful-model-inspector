import { computed, effect, inject, Injectable, signal } from '@angular/core';
import { buildReferenceGraph, type ReferenceEdge } from '../core/graph/reference-graph';
import {
  DEFAULT_LINT_SETTINGS,
  normalizeLintSettings,
  runLint,
  SEVERITY_ORDER,
  type LintIssue,
  type LintSettings,
  type LintSeverity,
} from '../core/linter';
import type { ContentModel, ContentType } from '../core/model/content-model';
import { parseContentModelJson, type ParseIssue, type ParseResult } from '../core/parser';
import { KEY_VALUE_STORAGE, readJson } from '../shared/storage/key-value-storage';

export const SETTINGS_STORAGE_KEY = 'cmi.lintSettings.v1';

export interface LoadedModel {
  readonly fileName: string;
  /** The exact text that was imported, kept for re-parsing and debugging. */
  readonly rawText: string;
  readonly model: ContentModel;
  readonly warnings: readonly ParseIssue[];
}

/** One row of the list view. */
export interface ContentTypeStats {
  readonly id: string;
  readonly name: string;
  readonly fieldCount: number;
  readonly incoming: number;
  readonly outgoing: number;
  readonly issueCount: number;
  readonly worstSeverity: LintSeverity | null;
}

export interface ContentTypeDetails {
  readonly contentType: ContentType;
  readonly referencesTo: readonly ReferenceEdge[];
  readonly referencedBy: readonly ReferenceEdge[];
  readonly issues: readonly LintIssue[];
}

/** Request for views to bring a node into view; `seq` changes on every request. */
export interface FocusRequest {
  readonly id: string;
  readonly seq: number;
}

/**
 * Single source of truth for the app. State lives in writable signals; every
 * derived value (graph, issues, stats) is a `computed`, so it is recalculated
 * only when its inputs change.
 */
@Injectable({ providedIn: 'root' })
export class ModelStore {
  private readonly storage = inject(KEY_VALUE_STORAGE);

  // ---- state ----
  private readonly _loaded = signal<LoadedModel | null>(null);
  private readonly _selectedId = signal<string | null>(null);
  private readonly _search = signal('');
  private readonly _settings = signal<LintSettings>(
    normalizeLintSettings(readJson(this.storage, SETTINGS_STORAGE_KEY)),
  );
  private readonly _focusRequest = signal<FocusRequest | null>(null);

  readonly loaded = this._loaded.asReadonly();
  readonly selectedId = this._selectedId.asReadonly();
  readonly search = this._search.asReadonly();
  readonly settings = this._settings.asReadonly();
  readonly focusRequest = this._focusRequest.asReadonly();

  // ---- derived ----
  readonly model = computed(() => this._loaded()?.model ?? null);
  readonly hasModel = computed(() => this.model() !== null);

  readonly graph = computed(() => {
    const model = this.model();
    return model ? buildReferenceGraph(model) : null;
  });

  readonly issues = computed<readonly LintIssue[]>(() => {
    const model = this.model();
    const graph = this.graph();
    if (!model || !graph) return [];
    return runLint(model, { settings: this._settings(), graph });
  });

  readonly issuesByType = computed<ReadonlyMap<string, readonly LintIssue[]>>(() => {
    const map = new Map<string, LintIssue[]>();
    for (const issue of this.issues()) {
      const list = map.get(issue.contentTypeId);
      if (list) list.push(issue);
      else map.set(issue.contentTypeId, [issue]);
    }
    return map;
  });

  readonly issueCounts = computed<Readonly<Record<LintSeverity, number>>>(() => {
    const counts: Record<LintSeverity, number> = { error: 0, warning: 0, info: 0 };
    for (const issue of this.issues()) counts[issue.severity]++;
    return counts;
  });

  readonly stats = computed<readonly ContentTypeStats[]>(() => {
    const model = this.model();
    const graph = this.graph();
    if (!model || !graph) return [];
    const byType = this.issuesByType();
    return model.contentTypes.map((ct) => {
      const issues = byType.get(ct.id) ?? [];
      return {
        id: ct.id,
        name: ct.name,
        fieldCount: ct.fields.length,
        incoming: graph.incoming.get(ct.id)?.length ?? 0,
        outgoing: graph.outgoing.get(ct.id)?.length ?? 0,
        issueCount: issues.length,
        worstSeverity: SEVERITY_ORDER.find((s) => issues.some((i) => i.severity === s)) ?? null,
      };
    });
  });

  /** Ids of content types matching the search term (by id or name), or `null` when not searching. */
  readonly searchMatches = computed<ReadonlySet<string> | null>(() => {
    const term = this._search().trim().toLowerCase();
    const model = this.model();
    if (!term || !model) return null;
    return new Set(
      model.contentTypes
        .filter((ct) => ct.id.toLowerCase().includes(term) || ct.name.toLowerCase().includes(term))
        .map((ct) => ct.id),
    );
  });

  readonly selectedDetails = computed<ContentTypeDetails | null>(() => {
    const id = this._selectedId();
    const graph = this.graph();
    const contentType = id && graph ? graph.contentTypeById.get(id) : undefined;
    if (!id || !graph || !contentType) return null;
    return {
      contentType,
      referencesTo: graph.outgoing.get(id) ?? [],
      referencedBy: graph.incoming.get(id) ?? [],
      issues: this.issuesByType().get(id) ?? [],
    };
  });

  constructor() {
    effect(() => {
      this.storage.set(SETTINGS_STORAGE_KEY, JSON.stringify(this._settings()));
    });
  }

  // ---- actions ----

  /**
   * Parses an export. On success the new model replaces the current one;
   * on failure the current model is kept and the errors are returned.
   */
  loadText(text: string, fileName: string): ParseResult {
    const result = parseContentModelJson(text);
    if (result.ok) {
      this._loaded.set({ fileName, rawText: text, model: result.model, warnings: result.warnings });
      this._selectedId.set(null);
      this._focusRequest.set(null);
      this._search.set('');
    }
    return result;
  }

  unload(): void {
    this._loaded.set(null);
    this._selectedId.set(null);
    this._focusRequest.set(null);
    this._search.set('');
  }

  /** Selects a content type; unknown ids clear the selection. */
  select(id: string | null, options: { focus?: boolean } = {}): void {
    const valid = id !== null && (this.graph()?.contentTypeById.has(id) ?? false);
    this._selectedId.set(valid ? id : null);
    if (valid && options.focus) {
      this._focusRequest.update((prev) => ({ id, seq: (prev?.seq ?? 0) + 1 }));
    }
  }

  setSearch(term: string): void {
    this._search.set(term);
  }

  updateSettings(patch: Partial<LintSettings>): void {
    this._settings.update((current) => normalizeLintSettings({ ...current, ...patch }));
  }

  resetSettings(): void {
    this._settings.set(DEFAULT_LINT_SETTINGS);
  }
}
