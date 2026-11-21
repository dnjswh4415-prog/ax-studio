import type { StudioValues } from './interaction';
import { normalizeValues, projectValues } from './fields';

/**
 * Official DB values are the baseline. A saved draft is the user's latest
 * editable copy (including intentional empty strings), not a source for
 * passwords, tokens, or Figma examples.
 */
export function restoreWorkspaceValues(
  persisted: Readonly<StudioValues>,
  branding: Readonly<StudioValues>,
  draft: Readonly<StudioValues> | null | undefined,
): StudioValues {
  return {
    ...normalizeValues(persisted),
    ...normalizeValues(branding),
    ...projectValues(draft || {}),
  };
}
