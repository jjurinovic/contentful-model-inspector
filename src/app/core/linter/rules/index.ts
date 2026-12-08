import type { LintRule } from '../lint-rule';
import { circularReference } from './circular-reference';
import { fieldIdNaming } from './field-id-naming';
import { largeContentType } from './large-content-type';
import { localizedSingleLocale } from './localized-single-locale';
import { missingDisplayField } from './missing-display-field';
import { orphanedContentType } from './orphaned-content-type';
import { referenceDepth } from './reference-depth';
import { requiredWithoutGuidance } from './required-without-guidance';
import { unrestrictedReference } from './unrestricted-reference';

/**
 * Every rule the linter runs, in display order.
 * To add a rule: create `rules/<id>.ts` exporting `defineRule({...})` and add it here.
 */
export const LINT_RULES: readonly LintRule[] = [
    unrestrictedReference,
    circularReference,
    referenceDepth,
    orphanedContentType,
    missingDisplayField,
    largeContentType,
    requiredWithoutGuidance,
    fieldIdNaming,
    localizedSingleLocale,
];
