/**
 * Validates and normalizes external HTTP/HTTPS URLs so javascript:, data:, or
 * vbscript: schemes can never be injected into <a href> or media attributes.
 */
export function sanitizeHttpUrl(
  rawUrl: string | undefined | null,
  options: { allowRelative?: boolean; defaultHttps?: boolean } = {}
): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  // Allow safe internal relative paths when requested (e.g. /assets/...)
  if (options.allowRelative && trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return trimmed;
  }

  // Reject explicit non-http(s) schemes early (e.g. javascript:, data:, vbscript:, file:)
  const schemeMatch = trimmed.match(/^([a-zA-Z][a-zA-Z0-9+.-]*):/);
  if (schemeMatch) {
    const scheme = schemeMatch[1].toLowerCase();
    if (scheme !== 'http' && scheme !== 'https') {
      return null;
    }
  }

  const candidate =
    !schemeMatch && options.defaultHttps ? `https://${trimmed}` : trimmed;

  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.toString();
  } catch {
    return null;
  }
}
