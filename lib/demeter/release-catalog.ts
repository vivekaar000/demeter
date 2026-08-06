import releaseData from "../../data/releases/nashville.json";
import { releaseFileSchema, type ReleaseFile } from "./domain/score-reports.ts";
import type { CitySnapshot, DemeterCity, DemeterRestaurant } from "./types.ts";

const parsedRelease = releaseFileSchema.parse(releaseData) as ReleaseFile;
const cityId = parsedRelease.restaurants[0]?.cityId ?? "";

const city: DemeterCity = Object.freeze({
  id: cityId,
  slug: parsedRelease.city.slug,
  name: parsedRelease.city.name,
  country: parsedRelease.city.country,
  countryCode: parsedRelease.city.countryCode,
  centerLat: parsedRelease.city.centerLat,
  centerLng: parsedRelease.city.centerLng,
  restaurantCount: parsedRelease.restaurants.length,
  lastAggregatedAt: Date.parse(parsedRelease.generatedAt),
});

function freezeRestaurant(restaurant: DemeterRestaurant): DemeterRestaurant {
  return Object.freeze({
    ...restaurant,
    signals: Object.freeze({ ...restaurant.signals }),
    evidence: Object.freeze([...restaurant.evidence]),
    sourceCoverage: Object.freeze([...restaurant.sourceCoverage]),
    analysisGoodSigns: Object.freeze(restaurant.analysisGoodSigns.map((theme) => Object.freeze({ ...theme }))),
    analysisWatchOuts: Object.freeze(restaurant.analysisWatchOuts.map((theme) => Object.freeze({ ...theme }))),
  }) as unknown as DemeterRestaurant;
}

const restaurants = Object.freeze(parsedRelease.restaurants.map((restaurant) => freezeRestaurant(restaurant as DemeterRestaurant))) as unknown as DemeterRestaurant[];
const restaurantsBySlug = new Map(restaurants.map((restaurant) => [restaurant.slug, restaurant]));
const restaurantsById = new Map(restaurants.map((restaurant) => [restaurant.id, restaurant]));

const releaseSnapshot: CitySnapshot = Object.freeze({
  city,
  restaurants,
  cached: true,
  generatedAt: Date.parse(parsedRelease.generatedAt),
});

export const releaseCoverage = Object.freeze({
  sourceRecords: 1_500,
  scoredInputs: 1_501,
  databaseRecordsScored: 1_500,
  applicationRestaurants: restaurants.length,
  generatedAt: releaseSnapshot.generatedAt,
});

/**
 * Public reads use one immutable release snapshot. Keeping this function pure
 * prevents request-time providers, databases, and model calls from changing pages.
 */
export function getReleaseCitySnapshot(citySlug: string): CitySnapshot | null {
  return citySlug === city.slug ? releaseSnapshot : null;
}

export function getReleaseRestaurant(citySlug: string, restaurantSlug: string): { snapshot: CitySnapshot; place: DemeterRestaurant } | null {
  if (citySlug !== city.slug) return null;
  const place = restaurantsBySlug.get(restaurantSlug);
  return place ? { snapshot: releaseSnapshot, place } : null;
}

export function getReleaseRestaurantById(citySlug: string, restaurantId: string): { snapshot: CitySnapshot; place: DemeterRestaurant } | null {
  if (citySlug !== city.slug) return null;
  const place = restaurantsById.get(restaurantId);
  return place ? { snapshot: releaseSnapshot, place } : null;
}

export function getReleaseCity(): DemeterCity {
  return city;
}
