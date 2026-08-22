import { NextResponse } from "next/server";
import { directoryPage, normalizeDirectoryQuery } from "@/lib/demeter/discovery";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";

export const dynamic = "force-dynamic";

function errorResponse(message: string, status: number) {
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: Request, { params }: { params: Promise<{ citySlug: string }> }) {
  try {
    const { citySlug } = await params;
    const snapshot = await getPublicCitySnapshot(citySlug);
    if (!snapshot) return errorResponse("City not found", 404);
    const query = normalizeDirectoryQuery(new URL(request.url).searchParams);
    const page = directoryPage(snapshot.restaurants, query);
    return NextResponse.json({ ...page, city: { slug: snapshot.city.slug, name: snapshot.city.name } }, {
      headers: { "Cache-Control": "public, max-age=60, s-maxage=3600, stale-while-revalidate=86400" },
    });
  } catch {
    return errorResponse("Directory request failed", 502);
  }
}
