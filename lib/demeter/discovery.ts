import { demeterScoreBand, directoryRestaurants, type DirectoryRestaurant, type DirectoryRestaurantResult, type PriceFilter, type PublicEvidenceLevel, type PublicScoreBand, scoreEvidenceLevel } from "./public-view.ts";
import type { DemeterRestaurant } from "./types.ts";

export type AreaFilter = "all" | "outside-downtown";

const PRICE_FILTERS = new Set<PriceFilter>(["all", "1", "2", "3-plus", "unlisted"]);
const SCORE_FILTERS = new Set<PublicScoreBand>(["local", "mixed", "visitor"]);
const EVIDENCE_FILTERS = new Set<PublicEvidenceLevel>(["high", "moderate", "limited"]);
const SORTS = new Set(["recommended", "score-desc", "name-asc"]);

function normalizeText(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();
}

type IndexedPlace = {
  place: DemeterRestaurant;
  projected: DirectoryRestaurant;
  cuisines: string[];
  searchText: string;
};

const CUISINE_ALIASES = new Map<string, string>([
  ["american", "American"], ["asian", "Asian"], ["asian fusion", "Asian Fusion"], ["oriental", "Asian"], ["barbecue", "Barbecue"], ["bbq", "Barbecue"], ["burger", "Burgers"], ["burgers", "Burgers"], ["cafe", "Café"], ["coffee", "Coffee"], ["coffee shop", "Coffee"], ["fast food", "Fast Food"], ["middle eastern", "Middle Eastern"], ["pizza", "Pizza"], ["seafood", "Seafood"], ["southern", "Southern"], ["tex mex", "Tex-Mex"],
]);

function cuisineFacet(value: string): string | null {
  const normalized = normalizeText(value);
  if (!normalized || ["restaurant", "food", "regional", "yes", "no", "unknown"].includes(normalized)) return null;
  const alias = CUISINE_ALIASES.get(normalized);
  if (alias) return alias;
  const words = normalized.split(" ");
  if (normalized.length > 32 || words.length > 4 || words.some((word) => word.length > 18)) return null;
  return words.map((word) => word[0]?.toUpperCase() + word.slice(1)).join(" ");
}

function cuisines(value: string): string[] {
  const entries = value.split(/[,;/]+/).map(cuisineFacet).filter((entry): entry is string => Boolean(entry));
  return [...new Set(entries.length ? entries : ["Other"])];
}

function matchesPrice(place: DemeterRestaurant, price: PriceFilter): boolean {
  if (price === "all") return true;
  if (price === "unlisted") return place.priceLevel == null;
  if (price === "3-plus") return place.priceLevel != null && place.priceLevel >= 3;
  return place.priceLevel === Number(price);
}

function matchesFilters(entry: IndexedPlace, filters: ReturnType<typeof normalizeDirectoryQuery>): boolean {
  const tokens = normalizeText(filters.q).split(" ").filter(Boolean);
  const place = entry.place;
  if (tokens.some((token) => !entry.searchText.includes(token))) return false;
  if (filters.neighborhood !== "all" && place.neighborhood !== filters.neighborhood) return false;
  if (filters.cuisine !== "all" && !entry.cuisines.includes(filters.cuisine)) return false;
  if (!matchesPrice(place, filters.price)) return false;
  if (filters.score !== "all" && demeterScoreBand(place.localFactor) !== filters.score) return false;
  if (filters.evidence !== "all" && scoreEvidenceLevel(place.scoreConfidence) !== filters.evidence) return false;
  if (filters.area === "outside-downtown" && normalizeText(place.neighborhood).includes("downtown")) return false;
  return true;
}

function sortPlaces(entries: IndexedPlace[], sort: ReturnType<typeof normalizeDirectoryQuery>["sort"]): void {
  entries.sort((left, right) => {
    if (sort === "name-asc") return left.place.name.localeCompare(right.place.name);
    if (sort === "score-desc") return right.projected.demeterScore - left.projected.demeterScore || left.place.name.localeCompare(right.place.name) || left.place.address.localeCompare(right.place.address);
    const evidenceRank = { high: 0, moderate: 1, limited: 2 } as const;
    return evidenceRank[left.projected.evidenceLevel] - evidenceRank[right.projected.evidenceLevel]
      || right.projected.demeterScore - left.projected.demeterScore
      || left.place.name.localeCompare(right.place.name)
      || left.place.address.localeCompare(right.place.address);
  });
}

export function indexDirectoryRestaurants(restaurants: DemeterRestaurant[]): IndexedPlace[] {
  return restaurants.map((place) => ({
    place,
    projected: directoryRestaurants([place])[0],
    cuisines: cuisines(place.cuisine),
    searchText: normalizeText([place.name, place.cuisine, place.neighborhood, place.address].join(" ")),
  }));
}

export function cuisineFacets(index: IndexedPlace[]): string[] {
  return [...new Set(index.flatMap((entry) => entry.cuisines))].sort((a, b) => a.localeCompare(b));
}

export function neighborhoodFacets(index: IndexedPlace[]): string[] {
  return [...new Set(index.map((entry) => entry.place.neighborhood).filter((value) => value && value !== "Citywide"))].sort((a, b) => a.localeCompare(b));
}

export function normalizeDirectoryQuery(params: URLSearchParams | Record<string, string | undefined>) {
  const search = params instanceof URLSearchParams ? params : new URLSearchParams(Object.entries(params).filter((entry): entry is [string, string] => entry[1] != null));
  const rawQuery = (search.get("q") ?? "").trim().slice(0, 100);
  const priceValue = search.get("price") as PriceFilter | null;
  const scoreValue = search.get("score") as PublicScoreBand | null;
  const evidenceValue = search.get("evidence") as PublicEvidenceLevel | null;
  const sortValue = search.get("sort");
  const page = Number(search.get("page"));
  return {
    q: normalizeText(rawQuery),
    neighborhood: search.get("neighborhood") || "all",
    cuisine: search.get("cuisine") || "all",
    price: priceValue && PRICE_FILTERS.has(priceValue) ? priceValue : "all",
    score: scoreValue && SCORE_FILTERS.has(scoreValue) ? scoreValue : "all",
    evidence: evidenceValue && EVIDENCE_FILTERS.has(evidenceValue) ? evidenceValue : "all",
    area: search.get("area") === "outside-downtown" ? "outside-downtown" as const : "all" as const,
    sort: sortValue && SORTS.has(sortValue) ? sortValue as "recommended" | "score-desc" | "name-asc" : "recommended" as const,
    page: Number.isFinite(page) && page > 0 ? Math.floor(page) : 1,
    pageSize: 24 as const,
  };
}

export function directoryPage(restaurants: DemeterRestaurant[], queryInput: ReturnType<typeof normalizeDirectoryQuery>) {
  const index = indexDirectoryRestaurants(restaurants);
  const filtered = index.filter((entry) => matchesFilters(entry, queryInput));
  sortPlaces(filtered, queryInput.sort);
  const totalPages = Math.max(1, Math.ceil(filtered.length / queryInput.pageSize));
  const page = Math.min(queryInput.page, totalPages);
  const items: DirectoryRestaurantResult[] = filtered.slice((page - 1) * queryInput.pageSize, page * queryInput.pageSize).map((entry) => ({
    id: entry.projected.id,
    citySlug: entry.place.citySlug,
    slug: entry.place.slug,
    name: entry.projected.name,
    address: entry.projected.address,
    cuisine: entry.projected.cuisine,
    neighborhood: entry.projected.neighborhood,
    priceLevel: entry.projected.priceLevel,
    demeterScore: entry.projected.demeterScore,
    scoreBand: demeterScoreBand(entry.place.localFactor),
    evidenceLevel: scoreEvidenceLevel(entry.place.scoreConfidence),
    lastAnalyzedAt: entry.place.lastAnalyzedAt,
  }));
  return {
    items,
    facets: { neighborhoods: neighborhoodFacets(index), cuisines: cuisineFacets(index) },
    query: { ...queryInput, page },
    pagination: { page, pageSize: queryInput.pageSize, totalItems: filtered.length, totalPages },
    generatedAt: Date.now(),
  };
}
