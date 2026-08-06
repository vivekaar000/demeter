import { getPublishedCity, type CityConfig } from "./catalog.ts";
import { getReleaseCitySnapshot, getReleaseRestaurant, getReleaseRestaurantById } from "./release-catalog.ts";
import type { CitySnapshot, DemeterRestaurant } from "./types.ts";

function isWithinCoverage(place: DemeterRestaurant, city: CityConfig): boolean {
  const { coverage } = city;
  return place.latitude >= coverage.minLatitude
    && place.latitude <= coverage.maxLatitude
    && place.longitude >= coverage.minLongitude
    && place.longitude <= coverage.maxLongitude;
}

function hasUsableIdentity(place: DemeterRestaurant, city: CityConfig): boolean {
  return Boolean(
    place.name.trim()
    && place.address.trim()
    && Number.isFinite(place.latitude)
    && Number.isFinite(place.longitude)
    && isWithinCoverage(place, city)
    && place.scoreVersion === "demeter-precomputed-v2",
  );
}

/**
 * Release data is already validated and scored. This final projection applies
 * city coverage and stable ordering without contacting providers or databases.
 */
export function selectCuratedRestaurants(restaurants: DemeterRestaurant[], city: CityConfig): DemeterRestaurant[] {
  return restaurants
    .filter((place) => hasUsableIdentity(place, city))
    .slice(0, city.catalogLimit)
    .toSorted((left, right) => left.name.localeCompare(right.name) || left.address.localeCompare(right.address));
}

export async function getPublicCitySnapshot(citySlug: string): Promise<CitySnapshot | null> {
  const city = getPublishedCity(citySlug);
  if (!city) return null;
  const snapshot = getReleaseCitySnapshot(city.slug);
  if (!snapshot) return null;
  // Keep each request pointed at the same immutable release objects. A frozen
  // projection prevents route code from accidentally mutating shared catalog
  // state while preserving the existing public response shape.
  const restaurants = Object.freeze(selectCuratedRestaurants(snapshot.restaurants, city)) as unknown as DemeterRestaurant[];
  return {
    ...snapshot,
    city: Object.freeze({
      ...snapshot.city,
      centerLat: city.center.latitude,
      centerLng: city.center.longitude,
      restaurantCount: restaurants.length,
      slug: city.slug,
      name: city.name,
      country: city.country,
      countryCode: city.countryCode,
    }),
    restaurants,
  };
}

export async function getPublicRestaurant(citySlug: string, restaurantSlug: string): Promise<{ snapshot: CitySnapshot; place: DemeterRestaurant } | null> {
  const city = getPublishedCity(citySlug);
  if (!city) return null;
  const result = getReleaseRestaurant(city.slug, restaurantSlug);
  if (!result) return null;
  const snapshot = await getPublicCitySnapshot(city.slug);
  const place = snapshot?.restaurants.find((restaurant) => restaurant.id === result.place.id);
  return snapshot && place ? { snapshot, place } : null;
}

export async function getPublicRestaurantById(citySlug: string, restaurantId: string): Promise<{ snapshot: CitySnapshot; place: DemeterRestaurant } | null> {
  const city = getPublishedCity(citySlug);
  if (!city) return null;
  const result = getReleaseRestaurantById(city.slug, restaurantId);
  if (!result) return null;
  const snapshot = await getPublicCitySnapshot(city.slug);
  const place = snapshot?.restaurants.find((restaurant) => restaurant.id === result.place.id);
  return snapshot && place ? { snapshot, place } : null;
}
