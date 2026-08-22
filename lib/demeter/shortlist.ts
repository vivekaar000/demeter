export type ShortlistState = {
  version: 1;
  citySlug: string;
  restaurantSlugs: string[];
  updatedAt: number;
};

const SHORTLIST_KEY = "demeter-shortlist:v1";
const MAXIMUM_SHORTLIST_ITEMS = 4;

function emptyState(citySlug = "nashville"): ShortlistState {
  return { version: 1, citySlug, restaurantSlugs: [], updatedAt: Date.now() };
}

export function readShortlist(storage: Pick<Storage, "getItem"> | null): ShortlistState {
  if (!storage) return emptyState();
  try {
    const raw = storage.getItem(SHORTLIST_KEY);
    if (!raw) return emptyState();
    const parsed = JSON.parse(raw) as Partial<ShortlistState>;
    if (parsed?.version !== 1 || typeof parsed.citySlug !== "string" || !Array.isArray(parsed.restaurantSlugs) || parsed.restaurantSlugs.some((slug) => typeof slug !== "string")) {
      return emptyState();
    }
    return { version: 1, citySlug: parsed.citySlug, restaurantSlugs: [...new Set(parsed.restaurantSlugs)].slice(0, MAXIMUM_SHORTLIST_ITEMS), updatedAt: Date.now() };
  } catch {
    return emptyState();
  }
}

export function writeShortlist(storage: Pick<Storage, "setItem"> | null, state: ShortlistState): void {
  if (!storage) return;
  try {
    storage.setItem(SHORTLIST_KEY, JSON.stringify({ ...state, restaurantSlugs: [...new Set(state.restaurantSlugs)].slice(0, MAXIMUM_SHORTLIST_ITEMS), updatedAt: Date.now() }));
  } catch {
    // Storage can fail in private browsing. Browsing remains usable.
  }
}

export function addShortlistItem(state: ShortlistState, slug: string): ShortlistState {
  const next = new Set(state.restaurantSlugs);
  next.add(slug);
  return { ...state, restaurantSlugs: [...next].slice(0, MAXIMUM_SHORTLIST_ITEMS), updatedAt: Date.now() };
}

export function parseShortlistSlugs(value: string | null, restaurantsBySlug: Map<string, unknown>): string[] | null {
  if (!value) return null;
  const slugs = value.split(",").filter(Boolean);
  if (slugs.length < 2 || slugs.length > MAXIMUM_SHORTLIST_ITEMS) return null;
  const unique = [...new Set(slugs)];
  if (unique.length !== slugs.length || !slugs.every((slug) => restaurantsBySlug.has(slug))) return null;
  return slugs;
}
