"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { readShortlist } from "@/lib/demeter/shortlist";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  return () => window.removeEventListener("storage", onChange);
}

function getSnapshot(): number {
  return readShortlist(window.localStorage).restaurantSlugs.length;
}

export function ShortlistTray() {
  const count = useSyncExternalStore(subscribe, getSnapshot, () => 0);
  if (count < 2) return null;
  const slugs = readShortlist(window.localStorage).restaurantSlugs;
  return (
    <aside className="shortlist-tray" aria-label="Local shortlist">
      {count} saved · <Link href={`/city/nashville/compare?places=${encodeURIComponent(slugs.join(","))}`}>Compare restaurants</Link>
    </aside>
  );
}
