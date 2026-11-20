import { isRecord } from '../parser/guards';

export interface LintSettings {
  /** Rule ids that should not run. */
  readonly disabledRules: readonly string[];
  /** `reference-depth`: maximum allowed length of a reference chain. */
  readonly maxReferenceDepth: number;
  /** `large-content-type`: maximum number of fields per content type. */
  readonly maxFieldCount: number;
  /**
   * `orphaned-content-type`: content types whose id contains one of these
   * (case-insensitive) are considered top-level entry points.
   */
  readonly topLevelPatterns: readonly string[];
}

export const LINT_SETTINGS_LIMITS = {
  maxReferenceDepth: { min: 1, max: 20 },
  // Contentful allows at most 50 fields per content type.
  maxFieldCount: { min: 1, max: 50 },
} as const;

export const DEFAULT_LINT_SETTINGS: LintSettings = {
  disabledRules: [],
  maxReferenceDepth: 4,
  maxFieldCount: 25,
  topLevelPatterns: [
    'page',
    'landing',
    'article',
    'post',
    'home',
    'settings',
    'config',
    'navigation',
    'menu',
    'site',
    'layout',
    'redirect',
  ],
};

function clampInt(value: unknown, limits: { min: number; max: number }, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback;
  return Math.min(limits.max, Math.max(limits.min, Math.round(value)));
}

function cleanStrings(value: unknown, fallback: readonly string[]): readonly string[] {
  if (!Array.isArray(value)) return fallback;
  const cleaned = value
    .filter((v): v is string => typeof v === 'string')
    .map((v) => v.trim())
    .filter((v) => v.length > 0);
  return [...new Set(cleaned)];
}

/**
 * Turns untrusted input (e.g. from localStorage) into valid settings,
 * falling back to defaults per property.
 */
export function normalizeLintSettings(input: unknown): LintSettings {
  const raw = isRecord(input) ? input : {};
  const d = DEFAULT_LINT_SETTINGS;
  return {
    disabledRules: cleanStrings(raw['disabledRules'], d.disabledRules),
    maxReferenceDepth: clampInt(
      raw['maxReferenceDepth'],
      LINT_SETTINGS_LIMITS.maxReferenceDepth,
      d.maxReferenceDepth,
    ),
    maxFieldCount: clampInt(
      raw['maxFieldCount'],
      LINT_SETTINGS_LIMITS.maxFieldCount,
      d.maxFieldCount,
    ),
    topLevelPatterns: cleanStrings(raw['topLevelPatterns'], d.topLevelPatterns),
  };
}
