import { NextResponse } from "next/server";
import { publishedCities } from "@/lib/demeter/catalog";

/** Publishes only the allow-listed city metadata; provider internals never cross this boundary. */
export function GET() {
  return NextResponse.json({
    cities: publishedCities().map((city) => ({ name: city.name, slug: city.slug, countryCode: city.countryCode })),
  }, { headers: { "Cache-Control": "public, max-age=300, stale-while-revalidate=3600" } });
}
