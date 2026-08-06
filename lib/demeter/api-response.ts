import { NextResponse } from "next/server";

export function jsonApiError(message: string, status = 503): NextResponse {
  return NextResponse.json(
    { error: message },
    { status, headers: { "Cache-Control": "no-store" } },
  );
}
