const FALLBACK_SITE_ORIGIN = "https://dmeter.vercel.app";

function normalizeOrigin(value: string | undefined): string {
  if (!value) return FALLBACK_SITE_ORIGIN;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return FALLBACK_SITE_ORIGIN;
    return url.origin;
  } catch {
    return FALLBACK_SITE_ORIGIN;
  }
}

export const SITE_ORIGIN = normalizeOrigin(process.env.NEXT_PUBLIC_SITE_URL);

export function absoluteSiteUrl(pathname = "/"): string {
  return new URL(pathname, `${SITE_ORIGIN}/`).toString();
}
