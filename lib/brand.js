/** Canonical public brand spelling. */
export const BRAND_NAME = 'Serenitì';
export const BRAND_FULL = 'Serenitì by LuKaria';

/**
 * Replace the brand word "Serenity" with "Serenitì" in user-facing copy.
 * Leaves emails, domains, paths, and CSS identifiers alone (those are lowercase
 * or embedded in URLs / class names).
 */
export function ensureSerenitiSpelling(text) {
  if (text == null) return text;
  if (typeof text !== 'string') return text;
  return text
    .replace(/\bSerenity\b/g, BRAND_NAME)
    .replace(/\bSERENITY\b/g, 'SERENITÌ');
}

/** Deep-map string fields on plain objects/arrays. */
export function ensureSerenitiSpellingDeep(value) {
  if (typeof value === 'string') return ensureSerenitiSpelling(value);
  if (Array.isArray(value)) return value.map(ensureSerenitiSpellingDeep);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      out[k] = ensureSerenitiSpellingDeep(v);
    }
    return out;
  }
  return value;
}
