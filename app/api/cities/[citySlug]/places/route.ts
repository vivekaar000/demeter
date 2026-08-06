import { NextResponse } from "next/server";
import { getPublicCitySnapshot } from "@/lib/demeter/public-catalog";
import { mapSnapshot } from "@/lib/demeter/public-view";
import { jsonApiError } from "@/lib/demeter/api-response";

/** Returns the public city projection and contains provider or storage failures behind one stable error. */
export async function GET(_: Request, { params }: { params: Promise<{ citySlug: string }> }) {
  try {
    const { citySlug } = await params;
    const snapshot = await getPublicCitySnapshot(citySlug);
    if (!snapshot) return NextResponse.json({ error: "That city is not published." }, { status: 404 });
    return NextResponse.json(mapSnapshot(snapshot), { headers: { "Cache-Control": "public, max-age=60, stale-while-revalidate=300" } });
  } catch {
    return jsonApiError("The restaurant directory could not be loaded", 502);
  }
}
