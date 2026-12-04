const DEFAULT_IMAGE_FALLBACK = "/images/products/placeholder.svg";
const SAFE_RELATIVE_PATH_REGEX = /^\/(?!\/)[a-zA-Z0-9._~:/?#[\]@!$&'()*+,;=%-]+$/;
const SAFE_RASTER_DATA_URI_REGEX = /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,[A-Za-z0-9+/=]+$/;
const SAFE_EMAIL_REGEX = /^[^\s<>'"@]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;

/**
 * Validates external http/https URLs to prevent javascript:/data: injection in href attributes.
 */
export function toSafeHttpUrl(raw?: string | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.toString();
    }
  } catch {
    return undefined;
  }

  return undefined;
}

/**
 * Validates image src values, allowing only safe relative paths, http(s) URLs,
 * or base64 raster data URIs (never SVG data URIs or javascript:).
 */
export function toSafeImageSrc(
  raw?: string | null,
  fallback: string = DEFAULT_IMAGE_FALLBACK,
): string {
  if (!raw) return fallback;
  const trimmed = raw.trim();
  if (!trimmed) return fallback;

  if (SAFE_RELATIVE_PATH_REGEX.test(trimmed)) {
    return trimmed;
  }

  if (SAFE_RASTER_DATA_URI_REGEX.test(trimmed)) {
    return trimmed;
  }

  const httpUrl = toSafeHttpUrl(trimmed);
  if (httpUrl) {
    return httpUrl;
  }

  return fallback;
}

/**
 * Builds a safe tel: href containing only digits and an optional leading +.
 */
export function toSafeTelHref(raw?: string | null): string {
  if (!raw) return "#";
  const cleaned = raw.trim().replace(/(?!^\+)[^\d]/g, "");
  return cleaned ? `tel:${cleaned}` : "#";
}

/**
 * Builds a safe mailto: href after strict email format validation.
 */
export function toSafeMailtoHref(raw?: string | null): string {
  if (!raw) return "#";
  const trimmed = raw.trim();
  if (!SAFE_EMAIL_REGEX.test(trimmed)) return "#";
  return `mailto:${encodeURIComponent(trimmed)}`;
}

/**
 * Strips any character outside [a-zA-Z0-9_-] for safe internal route segments and query IDs.
 */
export function toSafeIdSegment(raw?: string | null): string {
  if (!raw) return "";
  return String(raw).replace(/[^a-zA-Z0-9_-]/g, "");
}
