"use client";

import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { PUBLIC_EVIDENCE_LEVELS, PUBLIC_SCORE_BANDS, demeterScoreBandLabel, type DirectoryRestaurantResult } from "@/lib/demeter/public-view";

type Labels = Partial<{
  directory: string;
  search: string;
  searchPlaceholder: string;
  neighborhood: string;
  allNeighborhoods: string;
  cuisine: string;
  allCuisines: string;
  price: string;
  scoreBand: string;
  anyScore: string;
  evidence: string;
  allEvidence: string;
  area: string;
  outsideDowntown: string;
  sort: string;
  recommended: string;
  scoreDescending: string;
  nameAscending: string;
  results: string;
  empty: string;
  clearFilters: string;
  previousPage: string;
  nextPage: string;
}>;

type DirectoryProps = {
  citySlug: string;
  restaurants: DirectoryRestaurantResult[];
  facets: { neighborhoods: string[]; cuisines: string[] };
  query: {
    q: string; neighborhood: string; cuisine: string; price: string; score: string; evidence: string; area: string; sort: string; page: number;
  };
  pagination: { page: number; totalItems: number; totalPages: number };
  labels?: Labels;
};

export function CityDirectory({ citySlug, restaurants, facets, query, pagination, labels = {} }: DirectoryProps) {
  const router = useRouter();
  const pathname = usePathname();
  const currentParams = useSearchParams();
  const [searchInput, setSearchInput] = useState(query.q);
  const summaryRef = useRef<HTMLDivElement>(null);
  const shouldFocusRef = useRef(false);
  const debounceRef = useRef<number | null>(null);
  const activeFilterCount = [
    query.q,
    query.neighborhood !== "all",
    query.cuisine !== "all",
    query.price !== "all",
    query.score !== "all",
    query.evidence !== "all",
    query.area !== "outside-downtown",
  ].filter(Boolean).length;

  const navigate = useCallback((nextQuery: Record<string, string>, focusSummary = false) => {
    const nextParams = new URLSearchParams(currentParams.toString());
    for (const [key, value] of Object.entries(nextQuery)) {
      if (!value || value === "all") nextParams.delete(key);
      else nextParams.set(key, value);
    }
    if (focusSummary) shouldFocusRef.current = true;
    router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
  }, [currentParams, pathname, router]);

  useEffect(() => {
    if (!shouldFocusRef.current) return;
    shouldFocusRef.current = false;
    summaryRef.current?.focus();
  }, [pagination.page]);

  function handleSearchChange(value: string) {
    setSearchInput(value);
    if (debounceRef.current) window.clearTimeout(debounceRef.current);
    debounceRef.current = window.setTimeout(() => navigate({ q: value }), 250);
  }

  function pageHref(page: number) {
    return `${pathname}?${new URLSearchParams(Object.fromEntries([...currentParams.entries(), ["page", String(page)]])).toString()}`;
  }

  return (
    <section className="city-directory" aria-label={labels.directory ?? "Restaurant directory"}>
      <form className="directory-controls" action={pathname} method="get">
        <input type="hidden" name="neighborhood" value={query.neighborhood !== "all" ? query.neighborhood : ""} />
        <input type="hidden" name="cuisine" value={query.cuisine !== "all" ? query.cuisine : ""} />
        <input type="hidden" name="price" value={query.price !== "all" ? query.price : ""} />
        <input type="hidden" name="score" value={query.score !== "all" ? query.score : ""} />
        <input type="hidden" name="evidence" value={query.evidence !== "all" ? query.evidence : ""} />
        <input type="hidden" name="area" value={query.area !== "all" ? query.area : ""} />
        <input type="hidden" name="sort" value={query.sort !== "recommended" ? query.sort : ""} />
        <label htmlFor="directory-search">{labels.search ?? "Search restaurants"}<input id="directory-search" name="q" aria-controls="city-directory-results" type="search" defaultValue={searchInput} onChange={(event) => handleSearchChange(event.target.value)} placeholder={labels.searchPlaceholder ?? "Name, cuisine, neighborhood, or address"} /></label>
        <label htmlFor="directory-score">{labels.scoreBand ?? "Score band"}<select id="directory-score" aria-controls="city-directory-results" value={query.score} onChange={(event) => navigate({ score: event.target.value })}><option value="all">{labels.anyScore ?? "All scores"}</option>{PUBLIC_SCORE_BANDS.map((band) => <option key={band.value} value={band.value}>{band.label} · {band.min}–{band.max}</option>)}</select></label>
        <label htmlFor="directory-evidence">{labels.evidence ?? "Evidence level"}<select id="directory-evidence" aria-controls="city-directory-results" value={query.evidence} onChange={(event) => navigate({ evidence: event.target.value })}><option value="all">{labels.allEvidence ?? "All evidence"}</option>{PUBLIC_EVIDENCE_LEVELS.map((level) => <option key={level.value} value={level.value}>{level.label}</option>)}</select></label>
        <label htmlFor="directory-cuisine">{labels.cuisine ?? "Cuisine"}<select id="directory-cuisine" aria-controls="city-directory-results" value={query.cuisine} onChange={(event) => navigate({ cuisine: event.target.value })}><option value="all">{labels.allCuisines ?? "All cuisines"}</option>{facets.cuisines.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <label htmlFor="directory-neighborhood">{labels.neighborhood ?? "Neighborhood"}<select id="directory-neighborhood" aria-controls="city-directory-results" value={query.neighborhood} onChange={(event) => navigate({ neighborhood: event.target.value })}><option value="all">{labels.allNeighborhoods ?? "All neighborhoods"}</option>{facets.neighborhoods.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
        <label htmlFor="directory-price">{labels.price ?? "Price"}<select id="directory-price" aria-controls="city-directory-results" value={query.price} onChange={(event) => navigate({ price: event.target.value })}><option value="all">Any price</option><option value="1">$</option><option value="2">$$</option><option value="3-plus">$$$+</option><option value="unlisted">Not listed</option></select></label>
        <label htmlFor="directory-area">{labels.area ?? "Area"}<select id="directory-area" aria-controls="city-directory-results" value={query.area} onChange={(event) => navigate({ area: event.target.value })}><option value="all">All areas</option><option value="outside-downtown">{labels.outsideDowntown ?? "Outside downtown"}</option></select></label>
        <label htmlFor="directory-sort">{labels.sort ?? "Sort by"}<select id="directory-sort" aria-controls="city-directory-results" value={query.sort} onChange={(event) => navigate({ sort: event.target.value })}><option value="recommended">{labels.recommended ?? "Recommended"}</option><option value="score-desc">{labels.scoreDescending ?? "Score high to low"}</option><option value="name-asc">{labels.nameAscending ?? "Name A to Z"}</option></select></label>
      </form>
      <div className="directory-summary-row">
        <div className="directory-summary" ref={summaryRef} tabIndex={-1} aria-live="polite" aria-atomic="true"><strong>{pagination.totalItems.toLocaleString("en-US")}</strong> {labels.results ?? "restaurants found"} · Page {pagination.page} of {pagination.totalPages}</div>
        {activeFilterCount > 0 ? <button className="text-link directory-clear" type="button" onClick={() => navigate({ q: "", neighborhood: "", cuisine: "", price: "", score: "", evidence: "", area: "", page: "" }, true)}>{labels.clearFilters ?? "Clear filters"}</button> : null}
      </div>
      <div className="directory-score-key" aria-label="Demeter Score key">
        {PUBLIC_SCORE_BANDS.map((band) => (<span key={band.value}><i data-score-band={band.value} aria-hidden="true" />{band.label} {band.min}–{band.max}</span>))}
      </div>
      <div className="city-list">
        <div id="city-directory-results" className="city-results">
          {restaurants.map((place) => (
            <Link key={place.id} href={`/city/${citySlug}/${place.slug}`} className="city-row" aria-label={`${place.name}, ${place.cuisine}, ${place.neighborhood}, Demeter Score ${place.demeterScore} points`}>
              <span><strong>{place.name}</strong><small>{place.cuisine} · {place.neighborhood}</small><em>{place.address}</em></span>
              <span className="city-local-factor" data-score-band={place.scoreBand} aria-label={`Demeter Score ${place.demeterScore} points, ${demeterScoreBandLabel(place.scoreBand)}, ${place.evidenceLevel} evidence`}>{place.demeterScore}<small>{demeterScoreBandLabel(place.scoreBand)} · {place.evidenceLevel} evidence</small></span>
            </Link>
          ))}
          {!restaurants.length && <p className="directory-empty">{labels.empty ?? "No restaurants match those filters."}<Link className="text-link" href={pathname}>{labels.clearFilters ?? "Clear filters"}</Link></p>}
        </div>
      </div>
      {pagination.totalPages > 1 ? (
        <nav className="directory-pagination" aria-label="Directory pages">
          {pagination.page > 1 ? <Link href={pageHref(pagination.page - 1)} onClick={(event) => { event.preventDefault(); navigate({ page: String(pagination.page - 1) }, true); }}>{labels.previousPage ?? "Previous"}</Link> : null}
          <span>Page {pagination.page} of {pagination.totalPages}</span>
          {pagination.page < pagination.totalPages ? <Link href={pageHref(pagination.page + 1)} onClick={(event) => { event.preventDefault(); navigate({ page: String(pagination.page + 1) }, true); }}>{labels.nextPage ?? "Next"}</Link> : null}
        </nav>
      ) : null}
    </section>
  );
}
