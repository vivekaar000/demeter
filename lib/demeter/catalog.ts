export type CityConfig = {
  slug: string;
  name: string;
  region: string;
  country: string;
  countryCode: string;
  aliases: string[];
  center: { latitude: number; longitude: number; zoom: number };
  coverage: { minLatitude: number; maxLatitude: number; minLongitude: number; maxLongitude: number };
  catalogLimit: number;
  published: boolean;
};

export const CITY_REGISTRY: readonly CityConfig[] = [
  {
    slug: "nashville",
    name: "Nashville",
    region: "Tennessee",
    country: "United States",
    countryCode: "US",
    aliases: ["nashville", "nashville tn", "nashville tennessee"],
    center: { latitude: 36.1627, longitude: -86.7816, zoom: 11 },
    // A conservative Greater Nashville envelope. The publication pipeline can
    // replace this with the CBSA polygon without changing public routes.
    coverage: { minLatitude: 35.74, maxLatitude: 36.52, minLongitude: -87.24, maxLongitude: -86.38 },
    catalogLimit: 2_000,
    published: true,
  },
] as const;

function normalized(value: string): string {
  return value.trim().toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function publishedCities(): CityConfig[] {
  return CITY_REGISTRY.filter((city) => city.published);
}

export function defaultPublishedCity(): CityConfig {
  const city = publishedCities()[0];
  if (!city) throw new Error("Demeter has no published cities.");
  return city;
}

export function findCity(value: string): CityConfig | null {
  const query = normalized(value);
  return CITY_REGISTRY.find((city) => normalized(city.slug) === query || city.aliases.some((alias) => normalized(alias) === query)) ?? null;
}

export function getPublishedCity(value: string): CityConfig | null {
  const city = findCity(value);
  return city?.published ? city : null;
}
