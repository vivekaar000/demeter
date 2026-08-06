import type { MapRestaurant } from "./public-view";

export type RestaurantPrice = "all" | "1" | "2" | "3-plus" | "unlisted";
export type RestaurantVibe = "all" | "neighborhood-favorite" | "regular-favorite" | "outside-downtown";

export type MapIndexRestaurant = Pick<MapRestaurant, "address" | "cuisine" | "demeterScore" | "name" | "neighborhood" | "priceLevel">;

export type IndexedRestaurant<T extends MapIndexRestaurant = MapIndexRestaurant> = {
  restaurant: T;
  searchText: string;
  cuisines: string[];
};

export type RestaurantIndexFilters = {
  query: string;
  neighborhood: string;
  cuisine: string;
  price: RestaurantPrice;
  vibe?: RestaurantVibe;
};

function normalize(value: string): string {
  return value.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9$]+/g, " ").trim();
}

const CUISINE_ALIASES = new Map<string, string>([
  ["american", "American"], ["asian", "Asian"], ["asian fusion", "Asian Fusion"], ["oriental", "Asian"], ["barbecue", "Barbecue"], ["bbq", "Barbecue"], ["burger", "Burgers"], ["burgers", "Burgers"], ["cafe", "Café"], ["coffee", "Coffee"], ["coffee shop", "Coffee"], ["fast food", "Fast Food"], ["middle eastern", "Middle Eastern"], ["pizza", "Pizza"], ["seafood", "Seafood"], ["southern", "Southern"], ["tex mex", "Tex-Mex"],
]);

function cuisineFacet(value: string): string | null {
  const normalized = normalize(value);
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

export function indexRestaurants<T extends MapIndexRestaurant>(restaurants: T[]): IndexedRestaurant<T>[] {
  return restaurants.map((restaurant) => ({
    restaurant,
    cuisines: cuisines(restaurant.cuisine),
    searchText: normalize([restaurant.name, restaurant.cuisine, restaurant.neighborhood, restaurant.address].join(" ")),
  }));
}

function matchesPrice(restaurant: MapIndexRestaurant, price: RestaurantPrice): boolean {
  if (price === "all") return true;
  if (price === "unlisted") return restaurant.priceLevel == null;
  if (price === "3-plus") return restaurant.priceLevel != null && restaurant.priceLevel >= 3;
  return restaurant.priceLevel === Number(price);
}

function matchesVibe(restaurant: MapIndexRestaurant, vibe: RestaurantVibe = "all"): boolean {
  if (vibe === "all") return true;
  if (vibe === "neighborhood-favorite") return restaurant.demeterScore >= 70;
  if (vibe === "regular-favorite") return restaurant.demeterScore >= 60;
  return !normalize(restaurant.neighborhood).includes("downtown");
}

export function filterRestaurantIndex<T extends MapIndexRestaurant>(index: IndexedRestaurant<T>[], filters: RestaurantIndexFilters): T[] {
  const tokens = normalize(filters.query).split(" ").filter(Boolean);
  return index.flatMap((entry) => {
    const restaurant = entry.restaurant;
    if (tokens.some((token) => !entry.searchText.includes(token))) return [];
    if (filters.neighborhood !== "all" && restaurant.neighborhood !== filters.neighborhood) return [];
    if (filters.cuisine !== "all" && !entry.cuisines.includes(filters.cuisine)) return [];
    if (!matchesPrice(restaurant, filters.price)) return [];
    if (!matchesVibe(restaurant, filters.vibe)) return [];
    return [restaurant];
  });
}

export function cuisineFacets<T extends MapIndexRestaurant>(index: IndexedRestaurant<T>[]): string[] {
  return [...new Set(index.flatMap((entry) => entry.cuisines))].sort((a, b) => a.localeCompare(b));
}
