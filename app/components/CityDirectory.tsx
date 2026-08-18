"use client";

import Link from "next/link";
import { useDeferredValue, useMemo, useState } from "react";
import { demeterScoreTier, demeterScoreTierLabel, type DirectoryRestaurant } from "@/lib/demeter/public-view";

type Labels = Partial<{
  directory: string;
  search: string;
  searchPlaceholder: string;
  neighborhood: string;
  allNeighborhoods: string;
  results: string;
  empty: string;
  more: string;
}>;

export function CityDirectory({ citySlug, restaurants, labels = {} }: { citySlug: string; restaurants: DirectoryRestaurant[]; labels?: Labels }) {
  const [search, setSearch] = useState("");
  const [neighborhood, setNeighborhood] = useState("all");
  const [visible, setVisible] = useState(24);
  const deferredSearch = useDeferredValue(search);
  const neighborhoods = useMemo(() => [...new Set(restaurants.map((place) => place.neighborhood).filter((name) => name && name !== "Citywide"))].sort(), [restaurants]);
  const filtered = useMemo(() => {
    const needle = deferredSearch.trim().toLocaleLowerCase();
    return restaurants
      .filter((place) => !needle || `${place.name} ${place.cuisine} ${place.neighborhood} ${place.address}`.toLocaleLowerCase().includes(needle))
      .filter((place) => neighborhood === "all" || place.neighborhood === neighborhood)
      .toSorted((a, b) => a.name.localeCompare(b.name) || a.address.localeCompare(b.address));
  }, [deferredSearch, neighborhood, restaurants]);

  return (
    <section className="city-directory" aria-label={labels.directory ?? "Restaurant directory"}>
      <div className="directory-controls">
        <label htmlFor="directory-search">{labels.search ?? "Search restaurants"}<input id="directory-search" aria-controls="city-directory-results" type="search" value={search} onChange={(event) => { setSearch(event.target.value); setVisible(24); }} placeholder={labels.searchPlaceholder ?? "Name, cuisine, neighborhood, or address"} /></label>
        {neighborhoods.length > 1 && <label htmlFor="directory-neighborhood">{labels.neighborhood ?? "Neighborhood"}<select id="directory-neighborhood" aria-controls="city-directory-results" value={neighborhood} onChange={(event) => { setNeighborhood(event.target.value); setVisible(24); }}><option value="all">{labels.allNeighborhoods ?? "All neighborhoods"}</option>{neighborhoods.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>}
      </div>
      <div className="directory-summary" aria-atomic="true" aria-live="polite"><strong>{filtered.length}</strong> {labels.results ?? "restaurants"}</div>
      <div className="directory-score-key" aria-label="Demeter Score key">
        <span><i aria-hidden="true" />Local-leaning 70–100</span>
        <span><i aria-hidden="true" />Mixed 40–69</span>
        <span><i aria-hidden="true" />Visitor-leaning 0–39</span>
      </div>
      <div className="city-list">
        <div id="city-directory-results" className="city-results" aria-busy={search !== deferredSearch}>
          {filtered.slice(0, visible).map((place) => (
            <Link
              key={place.id}
              href={`/city/${citySlug}/${place.slug}`}
              className="city-row"
              aria-label={`${place.name}, ${place.cuisine}, ${place.neighborhood}, Demeter Score ${place.demeterScore} points`}
            >
              <span><strong>{place.name}</strong><small>{place.cuisine} · {place.neighborhood}</small><em>{place.address}</em></span>
              <span className="city-local-factor" data-score-tier={demeterScoreTier(place.demeterScore)} aria-label={`Demeter Score ${place.demeterScore} points, ${demeterScoreTierLabel(place.demeterScore)}`}>{place.demeterScore}</span>
            </Link>
          ))}
          {!filtered.length && <p className="directory-empty">{labels.empty ?? "No restaurants match those filters."}</p>}
          {visible < filtered.length && <button className="directory-more" type="button" onClick={() => setVisible((count) => count + 24)}>{labels.more ?? "Show more restaurants"}</button>}
        </div>
      </div>
    </section>
  );
}
