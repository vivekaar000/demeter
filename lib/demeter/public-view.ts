import type { CitySnapshot, DemeterCity, DemeterRestaurant } from "./types";

export type DirectoryRestaurant = Pick<DemeterRestaurant, "address" | "cuisine" | "id" | "name" | "neighborhood" | "priceLevel" | "slug"> & {
  demeterScore: number;
};

export type MapRestaurant = Pick<DemeterRestaurant, "address" | "citySlug" | "cuisine" | "id" | "latitude" | "longitude" | "name" | "neighborhood" | "priceLevel" | "slug" | "website"> & {
  demeterScore: number;
};

type MapCity = Pick<DemeterCity, "centerLat" | "centerLng" | "country" | "countryCode" | "name" | "restaurantCount" | "slug">;

export type MapSnapshot = {
  city: MapCity;
  generatedAt: number;
  catalog: { count: number; status: "scored"; updatedAt: number };
  restaurants: MapRestaurant[];
};

export type PublicScoreInsight = {
  value: number;
  band: "local" | "mixed" | "visitor";
  confidence: "High" | "Moderate" | "Limited";
  heading: string;
  summary: string;
  goodSigns: Array<{ title: string; detail: string }>;
  watchOuts: Array<{ title: string; detail: string }>;
};

export type PublicScoreTier = "high" | "strong" | "medium" | "low";

export const PUBLIC_SCORE_COLORS: Record<PublicScoreTier, string> = {
  high: "#17613c",
  strong: "#2f6572",
  medium: "#805b15",
  low: "#b72f16",
};

function scoreValue(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

export function demeterScoreTier(value: number): PublicScoreTier {
  const score = scoreValue(value);
  return score >= 90 ? "high" : score >= 75 ? "strong" : score >= 50 ? "medium" : "low";
}

export function demeterScoreTierLabel(value: number): string {
  const tier = demeterScoreTier(value);
  return tier === "high" ? "High score" : tier === "strong" ? "Strong score" : tier === "medium" ? "Mid-range score" : "Lower score";
}

export function demeterScoreBand(value: number): PublicScoreInsight["band"] {
  const score = scoreValue(value);
  return score >= 70 ? "local" : score >= 40 ? "mixed" : "visitor";
}

export function scoreConfidenceLabel(value: number): PublicScoreInsight["confidence"] {
  return value >= 75 ? "High" : value >= 50 ? "Moderate" : "Limited";
}

export function publicScoreInsight(place: DemeterRestaurant): PublicScoreInsight {
  const value = scoreValue(place.localFactor);
  const band = demeterScoreBand(value);
  const heading = value >= 80
    ? "Strong neighborhood fit."
    : value >= 65
      ? "Local-leaning signals."
      : value >= 40
        ? "A mixed audience profile."
        : "More visitor-oriented signals.";
  return {
    value,
    band,
    confidence: scoreConfidenceLabel(place.scoreConfidence),
    heading,
    summary: place.analysisSummary || `${place.name} has a Demeter Score based on the restaurant details currently available.`,
    goodSigns: (place.analysisGoodSigns ?? []).map(({ title, detail }) => ({ title, detail })).slice(0, 2),
    watchOuts: (place.analysisWatchOuts ?? []).map(({ title, detail }) => ({ title, detail })).slice(0, 2),
  };
}

export function publicWebsiteUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.username = "";
    url.password = "";
    return url.toString();
  } catch {
    return null;
  }
}

const NON_SPECIFIC_CUISINES = new Set(["food", "local", "regional", "restaurant", "yes", "no", "unknown"]);

export function publicCuisineLabel(value: string): string {
  const candidate = value
    .split(/[,/;]/)
    .map((item) => item.trim().replace(/[_-]+/g, " "))
    .find((item) => item && !NON_SPECIFIC_CUISINES.has(item.toLocaleLowerCase())) ?? "Restaurant";
  return candidate.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

export function directoryRestaurants(restaurants: DemeterRestaurant[]): DirectoryRestaurant[] {
  return restaurants.map(({ address, cuisine, id, localFactor, name, neighborhood, priceLevel, slug }) => ({
    address,
    cuisine: publicCuisineLabel(cuisine),
    demeterScore: scoreValue(localFactor),
    id,
    name,
    neighborhood,
    priceLevel,
    slug,
  }));
}

export function mapSnapshot(snapshot: CitySnapshot): MapSnapshot {
  return {
    city: {
      centerLat: snapshot.city.centerLat,
      centerLng: snapshot.city.centerLng,
      country: snapshot.city.country,
      countryCode: snapshot.city.countryCode,
      name: snapshot.city.name,
      restaurantCount: snapshot.restaurants.length,
      slug: snapshot.city.slug,
    },
    generatedAt: snapshot.generatedAt,
    catalog: { count: snapshot.restaurants.length, status: "scored", updatedAt: snapshot.generatedAt },
    restaurants: snapshot.restaurants.map((restaurant) => ({
      address: restaurant.address,
      citySlug: restaurant.citySlug,
      cuisine: publicCuisineLabel(restaurant.cuisine),
      demeterScore: scoreValue(restaurant.localFactor),
      id: restaurant.id,
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
      name: restaurant.name,
      neighborhood: restaurant.neighborhood,
      priceLevel: restaurant.priceLevel,
      slug: restaurant.slug,
      website: publicWebsiteUrl(restaurant.website),
    })),
  };
}
