"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import { PUBLIC_DARK_SCORE_COLORS, PUBLIC_SCORE_BANDS, PUBLIC_SCORE_COLORS, demeterScoreBandLabel } from "@/lib/demeter/public-view";
import type { MapFeature } from "@/lib/demeter/map-cluster";

type Theme = "light" | "dark";
type EvidenceLevel = "high" | "moderate" | "limited";
export type MapRestaurant = {
  id: string; citySlug: string; slug: string; name: string; address: string; cuisine: string; neighborhood: string;
  latitude: number; longitude: number; priceLevel: number | null; demeterScore: number; evidenceLevel: EvidenceLevel;
  scoreBand: "local" | "mixed" | "visitor"; website: string | null;
};
type CityBootstrap = {
  city: { centerLat: number; centerLng: number; name: string; slug: string };
  catalogCount: number;
  facets: { neighborhoods: string[]; cuisines: string[] };
  initialList: MapRestaurant[];
};
type MapProps = { bootstrap: CityBootstrap; tileUrlLight: string; tileUrlDark: string; attribution: string };
type Filters = { q: string; score: string; evidence: string; cuisine: string; neighborhood: string; price: string; area: string };
const DEFAULT_FILTERS: Filters = { q: "", score: "all", evidence: "all", cuisine: "all", neighborhood: "all", price: "all", area: "all" };

function readDocumentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function colorFor(band: MapRestaurant["scoreBand"], theme: Theme): string {
  return (theme === "dark" ? PUBLIC_DARK_SCORE_COLORS : PUBLIC_SCORE_COLORS)[band];
}

function queryFromParams(): { filters: Filters; selectedSlug: string } {
  if (typeof window === "undefined") return { filters: DEFAULT_FILTERS, selectedSlug: "" };
  const params = new URLSearchParams(window.location.search);
  const value = (key: string) => params.get(key) ?? "";
  return {
    filters: { q: value("q"), score: value("score") || "all", evidence: value("evidence") || "all", cuisine: value("cuisine") || "all", neighborhood: value("neighborhood") || "all", price: value("price") || "all", area: value("area") || "all" },
    selectedSlug: value("place"),
  };
}

function writeUrl(filters: Filters, selectedSlug: string, push = false) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  for (const [key, value] of Object.entries({ ...filters, place: selectedSlug })) {
    if (!value || value === "all") url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history[push ? "pushState" : "replaceState"]({}, "", url);
}

function mapQueryUrl(base: string, filters: Filters, bounds: [number, number, number, number], zoom: number): URL {
  const url = new URL(base, window.location.origin);
  for (const [key, value] of Object.entries(filters)) if (value && value !== "all") url.searchParams.set(key, value);
  url.searchParams.set("bbox", bounds.join(","));
  url.searchParams.set("zoom", String(Math.round(Math.max(4, Math.min(18, zoom)))));
  return url;
}

export function GlobalMap({ bootstrap, tileUrlLight, tileUrlDark, attribution }: MapProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const tileLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const zoomControlRef = useRef<import("leaflet").Control.Zoom | null>(null);
  const markerById = useRef(new Map<string, import("leaflet").CircleMarker>());
  const clusterMarkers = useRef<import("leaflet").CircleMarker[]>([]);
  const readingCardRef = useRef<HTMLElement>(null);
  const selectedTriggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldFocusCardRef = useRef(false);
  const hoveredIdRef = useRef("");
  const requestSequenceRef = useRef(0);
  const abortRef = useRef<AbortController | null>(null);
  const debounceRef = useRef<number | null>(null);
  const [filters, setFilters] = useState<Filters>(() => queryFromParams().filters);
  const [selectedSlug, setSelectedSlug] = useState(() => queryFromParams().selectedSlug);
  const [restaurants, setRestaurants] = useState<MapRestaurant[]>(bootstrap.initialList);
  const [features, setFeatures] = useState<MapFeature[]>([]);
  const [listTotal, setListTotal] = useState(bootstrap.initialList.length);
  const [visibleCount, setVisibleCount] = useState(40);
  const [visibleMatches, setVisibleMatches] = useState<number | null>(null);
  const [mapError, setMapError] = useState(false);
  const [tileError, setTileError] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [mapReady, setMapReady] = useState(false);
  const [mapMode, setMapMode] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const restaurantsBySlug = useMemo(() => new Map(restaurants.map((restaurant) => [restaurant.slug, restaurant])), [restaurants]);
  const selected = selectedSlug ? restaurantsBySlug.get(selectedSlug) : undefined;

  useEffect(() => {
    const sync = () => setTheme(readDocumentTheme());
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const fetchAll = useCallback(async (nextFilters: Filters, push = false) => {
    const sequence = ++requestSequenceRef.current;
    abortRef.current?.abort();
    abortRef.current = new AbortController();
    setUpdating(true);
    writeUrl(nextFilters, selectedSlug, push);
    try {
      let bounds: [number, number, number, number] | null = null;
      let zoom = 11;
      if (mapRef.current) {
        const b = mapRef.current.getBounds();
        bounds = [b.getWest(), b.getSouth(), b.getEast(), b.getNorth()];
        zoom = mapRef.current.getZoom();
      }
      const listUrl = new URL(`/api/cities/${bootstrap.city.slug}/directory`, window.location.origin);
      listUrl.searchParams.set("pageSize", "40");
      for (const [key, value] of Object.entries(nextFilters)) if (value && value !== "all") listUrl.searchParams.set(key, value);
      const requests: Array<Promise<void>> = [(async () => {
        const response = await fetch(listUrl, { signal: abortRef.current?.signal });
        if (!response.ok) throw new Error("list failed");
        const data = await response.json();
        if (sequence !== requestSequenceRef.current) return;
        setRestaurants(data.items);
        setListTotal(data.pagination.totalItems);
        setVisibleCount(40);
      })()];
      requests.push((async () => {
        let viewportBounds = bounds;
        let viewportZoom = zoom;
        if (!viewportBounds) {
          const center = bootstrap.city;
          viewportBounds = [center.centerLng - 0.5, center.centerLat - 0.35, center.centerLng + 0.5, center.centerLat + 0.35];
          viewportZoom = 11;
        }
        const response = await fetch(mapQueryUrl(`/api/cities/${bootstrap.city.slug}/map`, nextFilters, viewportBounds, viewportZoom), { signal: abortRef.current?.signal });
        if (!response.ok) throw new Error("map failed");
        const data = await response.json();
        if (sequence !== requestSequenceRef.current) return;
        setFeatures(data.features);
        setVisibleMatches(data.visibleMatches);
      })());
      await Promise.all(requests);
      if (sequence === requestSequenceRef.current) setMapError(false);
    } catch (error) {
      if ((error as Error).name !== "AbortError" && sequence === requestSequenceRef.current) setMapError(true);
    } finally {
      if (sequence === requestSequenceRef.current) setUpdating(false);
    }
  }, [bootstrap.city, selectedSlug]);

  useEffect(() => {
    const sync = () => {
      const next = queryFromParams();
      setFilters(next.filters);
      setSelectedSlug(next.selectedSlug);
    };
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    if (!mapReady || !layerRef.current) return;
    let active = true;
    async function renderFeatures() {
      const L = await import("leaflet");
      if (!active || !layerRef.current) return;
      layerRef.current.clearLayers();
      markerById.current.clear();
      clusterMarkers.current = [];
      for (const feature of features) {
        if (feature.kind === "cluster") {
          const marker = L.circleMarker([feature.latitude, feature.longitude], { radius: Math.min(22, 10 + feature.count / 20), weight: 2.5, color: "#F3EFE5", fillColor: "#716B61", fillOpacity: 0.95 }).bindTooltip(`${feature.count} restaurants`, { direction: "top", offset: [0, -10] });
          marker.on("click", () => {
            const [[west, south], [east, north]] = [[feature.bounds[0], feature.bounds[1]], [feature.bounds[2], feature.bounds[3]]];
            mapRef.current?.fitBounds([[south, west], [north, east]], { maxZoom: 18 });
          });
          marker.addTo(layerRef.current!);
          clusterMarkers.current.push(marker);
          continue;
        }
        const restaurant = restaurantsBySlug.get(feature.restaurant.slug);
        if (!restaurant) continue;
  const band = restaurant.scoreBand;
  const marker = L.circleMarker([feature.latitude, feature.longitude], { radius: 7, weight: 2.5, color: "#FFFCF7", fillColor: colorFor(band, readDocumentTheme()), fillOpacity: 1 }).bindTooltip(`${restaurant.name} · ${restaurant.demeterScore} pts`, { direction: "top", offset: [0, -10] });
        marker.on("click", () => selectRestaurant(restaurant));
        marker.on("mouseover", () => setHovered(restaurant.id));
        marker.on("mouseout", () => setHovered(""));
        marker.addTo(layerRef.current!);
        markerById.current.set(restaurant.id, marker);
      }
    }
    void renderFeatures();
    return () => { active = false; };
    // selectRestaurant and setHovered are stable enough for marker lifecycle and
    // intentionally omitted to avoid re-rendering every feature on state changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [features, mapReady, restaurantsBySlug]);

  useEffect(() => {
    let active = true;
    async function initializeMap() {
      if (!hostRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!active || !hostRef.current) return;
      const map = L.map(hostRef.current, { zoomControl: false, scrollWheelZoom: true, preferCanvas: true, minZoom: 9 });
      zoomControlRef.current = L.control.zoom({ position: window.matchMedia("(max-width: 800px)").matches ? "topleft" : "bottomright" }).addTo(map);
      const tile = L.tileLayer(readDocumentTheme() === "dark" ? tileUrlDark : tileUrlLight, { attribution, maxZoom: 19 });
      tile.on("tileerror", () => setTileError(true));
      tile.addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      map.setView([bootstrap.city.centerLat, bootstrap.city.centerLng], 11);
      map.on("moveend zoomend", () => {
        if (debounceRef.current) window.clearTimeout(debounceRef.current);
        debounceRef.current = window.setTimeout(() => {
          const bounds = map.getBounds();
          void fetchViewport(bounds.getWest(), bounds.getSouth(), bounds.getEast(), bounds.getNorth(), map.getZoom());
        }, 150);
      });
      mapRef.current = map;
      setMapReady(true);
    }
    void initializeMap();
    return () => { active = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attribution, bootstrap.city.centerLat, bootstrap.city.centerLng, tileUrlDark, tileUrlLight]);

  async function fetchViewport(west: number, south: number, east: number, north: number, zoom: number) {
    const sequence = ++requestSequenceRef.current;
    try {
      const response = await fetch(mapQueryUrl(`/api/cities/${bootstrap.city.slug}/map`, filters, [west, south, east, north], zoom), { signal: abortRef.current?.signal });
      if (!response.ok) throw new Error("viewport failed");
      const data = await response.json();
      if (sequence !== requestSequenceRef.current) return;
      setFeatures(data.features);
      setVisibleMatches(data.visibleMatches);
      setMapError(false);
    } catch (error) {
      if ((error as Error).name !== "AbortError" && sequence === requestSequenceRef.current) setMapError(true);
    }
  }

  function updateFilters(next: Partial<Filters>, push = false) {
    const merged = { ...filters, ...next };
    setFilters(merged);
    setVisibleCount(40);
    void fetchAll(merged, push);
  }

  function setHovered(id: string) {
    const previous = hoveredIdRef.current;
    hoveredIdRef.current = id;
    const previousMarker = markerById.current.get(previous);
    const nextMarker = markerById.current.get(id);
    if (previousMarker) previousMarker.setStyle({ fillColor: colorFor(markerBand(previousMarker), theme), weight: previous === selectedSlug ? 4 : 2.5 });
    if (nextMarker) nextMarker.setStyle({ fillColor: "#F3B08A", weight: 3.5 }).bringToFront();
  }

  function markerBand(marker: import("leaflet").CircleMarker): MapRestaurant["scoreBand"] {
    const id = [...markerById.current.entries()].find(([, value]) => value === marker)?.[0];
    const restaurant = restaurants.find((entry) => entry.id === id);
    return restaurant?.scoreBand ?? "mixed";
  }

  function selectRestaurant(restaurant: MapRestaurant, trigger: HTMLButtonElement | null = null) {
    selectedTriggerRef.current = trigger;
    shouldFocusCardRef.current = true;
    setSelectedSlug(restaurant.slug);
    writeUrl(filters, restaurant.slug, Boolean(trigger));
    if (mapRef.current) {
      const destination: [number, number] = [restaurant.latitude, restaurant.longitude];
      const zoom = Math.max(14, mapRef.current.getZoom());
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) mapRef.current.setView(destination, zoom);
      else mapRef.current.flyTo(destination, zoom, { duration: 0.45 });
    }
  }

  function closeSelectedRestaurant() {
    setSelectedSlug("");
    writeUrl(filters, "");
    window.requestAnimationFrame(() => selectedTriggerRef.current?.focus());
  }

  function showAllResults() {
    const points = restaurants.map((restaurant) => [restaurant.latitude, restaurant.longitude] as [number, number]);
    if (!points.length) return;
    void import("leaflet").then((L) => {
      if (points.length === 1) mapRef.current?.setView(points[0], 14);
      else mapRef.current?.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 13 });
    });
  }

  useEffect(() => {
    if (!shouldFocusCardRef.current || !selected) return;
    shouldFocusCardRef.current = false;
    readingCardRef.current?.focus();
  }, [selected]);

  useEffect(() => {
    if (!mapMode) return;
    const frame = window.requestAnimationFrame(() => mapRef.current?.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [mapMode]);

  useEffect(() => {
    for (const [id, marker] of markerById.current) {
      const restaurant = restaurants.find((entry) => entry.id === id);
      if (!restaurant) continue;
      const isHovered = hoveredIdRef.current === id;
      marker.setStyle({
        color: id === selectedSlug ? (theme === "dark" ? "#F3EFE5" : "#241C18") : "#FFFCF7",
        fillColor: isHovered ? "#F3B08A" : colorFor(restaurant.scoreBand, theme),
        opacity: 1,
        fillOpacity: 1,
        weight: id === selectedSlug ? 4 : isHovered ? 3.5 : 2.5,
      });
      if (id === selectedSlug || isHovered) marker.bringToFront();
    }
  }, [restaurants, selectedSlug, theme]);

  useEffect(() => () => {
    mapRef.current?.stop();
    mapRef.current?.off();
    mapRef.current?.remove();
    mapRef.current = null;
    layerRef.current = null;
    zoomControlRef.current = null;
    tileLayerRef.current = null;
    markerById.current.clear();
  }, []);

  const activeFilterCount = Object.entries(filters).filter(([key, value]) => key !== "sort" && value && value !== "all").length;
  const visibleResults = restaurants.slice(0, visibleCount);

  return (
    <section className={`field-map ${mapMode ? "map-mode" : ""}`} aria-labelledby="map-title">
      <aside className="field-sidebar" aria-label={`${bootstrap.city.name} restaurant finder`}>
        <div className="field-intro">
          <p className="field-kicker">Restaurant guide</p>
          <h1 id="map-title">{bootstrap.city.name}</h1>
          <p>{bootstrap.catalogCount.toLocaleString("en-US")} restaurants. The list below works even if the map cannot load.</p>
        </div>
        <div className="field-search" role="search">
          <label htmlFor="restaurant-search">Search restaurants<input id="restaurant-search" aria-controls="restaurant-results" type="search" defaultValue={filters.q} onChange={(event) => { const value = event.target.value; if (debounceRef.current) window.clearTimeout(debounceRef.current); debounceRef.current = window.setTimeout(() => updateFilters({ q: value }), 250); }} placeholder="Name, cuisine, neighborhood, or address" /></label>
        </div>
        <button className="filters-toggle" type="button" aria-controls="restaurant-filters" aria-expanded={filtersOpen} onClick={() => setFiltersOpen((open) => !open)}>
          Filters{activeFilterCount > 0 ? <span className="filters-count" aria-label={`${activeFilterCount} active filters`}>{activeFilterCount}</span> : null}
        </button>
        <fieldset id="restaurant-filters" className="index-filter-grid" hidden={!filtersOpen}>
          <legend className="sr-only">Filter restaurants</legend>
          <label><span>Score band</span><select value={filters.score} onChange={(event) => updateFilters({ score: event.target.value })}><option value="all">Any band</option>{PUBLIC_SCORE_BANDS.map((band) => <option key={band.value} value={band.value}>{band.label} · {band.min}–{band.max}</option>)}</select></label>
          <label><span>Evidence</span><select value={filters.evidence} onChange={(event) => updateFilters({ evidence: event.target.value })}><option value="all">All evidence</option><option value="high">High</option><option value="moderate">Moderate</option><option value="limited">Limited</option></select></label>
          <label><span>Cuisine</span><select value={filters.cuisine} onChange={(event) => updateFilters({ cuisine: event.target.value })}><option value="all">All cuisines</option>{bootstrap.facets.cuisines.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label><span>Neighborhood</span><select value={filters.neighborhood} onChange={(event) => updateFilters({ neighborhood: event.target.value })}><option value="all">All neighborhoods</option>{bootstrap.facets.neighborhoods.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          <label><span>Price</span><select value={filters.price} onChange={(event) => updateFilters({ price: event.target.value })}><option value="all">Any price</option><option value="1">$</option><option value="2">$$</option><option value="3-plus">$$$+</option><option value="unlisted">Not listed</option></select></label>
          <label><span>Area</span><select value={filters.area} onChange={(event) => updateFilters({ area: event.target.value })}><option value="all">All areas</option><option value="outside-downtown">Outside downtown</option></select></label>
        </fieldset>
        <div className="results-summary" aria-live="polite" aria-busy={updating}>
          <strong>{listTotal.toLocaleString("en-US")}</strong> matches
          {visibleMatches != null ? <> · <strong>{visibleMatches.toLocaleString("en-US")}</strong> in current map view</> : null}
          {activeFilterCount > 0 ? <button type="button" onClick={() => updateFilters(DEFAULT_FILTERS)}>Clear all</button> : null}
          {updating ? <small role="status">Updating results</small> : null}
          {mapError ? <small role="status">Map could not refresh. Retry.</small> : null}
          {tileError ? <small role="status">Map background unavailable. Restaurant results still work.</small> : null}
        </div>
        <div id="restaurant-results" className="field-results">
          {visibleResults.map((restaurant, index) => (
            <button key={restaurant.id} className={`field-result ${selected?.id === restaurant.id ? "active" : ""}`} aria-label={`Open ${restaurant.name}, ${restaurant.cuisine} in ${restaurant.neighborhood}, Demeter Score ${restaurant.demeterScore} points`} aria-expanded={selected?.id === restaurant.id} onClick={(event) => selectRestaurant(restaurant, event.currentTarget)} onFocus={() => setHovered(restaurant.id)} onBlur={() => setHovered("")} onPointerEnter={() => setHovered(restaurant.id)} onPointerLeave={() => setHovered("")} type="button">
              <span className="field-result-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="field-result-copy"><strong>{restaurant.name}</strong><small>{restaurant.cuisine} · {restaurant.neighborhood}</small></span>
              <span className="field-result-score" data-score-band={restaurant.scoreBand} aria-label={`Demeter Score ${restaurant.demeterScore} points, ${demeterScoreBandLabel(restaurant.scoreBand)}, ${restaurant.evidenceLevel} evidence`}><span>Demeter Score</span><strong>{restaurant.demeterScore} <small>pts</small></strong></span>
            </button>
          ))}
          {!restaurants.length ? <p className="field-empty" role="status">No restaurants match.<button className="text-link" type="button" onClick={() => updateFilters(DEFAULT_FILTERS)}>Clear filters</button></p> : null}
          {visibleCount < restaurants.length ? <button className="load-more" type="button" onClick={() => setVisibleCount((count) => count + 40)}>Show more restaurants</button> : null}
        </div>
      </aside>
      <div id="restaurant-map-stage" className="field-map-stage">
        {!mapReady ? <div className="map-loading" role="status"><span>Loading map</span></div> : null}
        <p id="map-access-note" className="sr-only">The full restaurant list is a keyboard equivalent for every map result.</p>
        <div ref={hostRef} className="leaflet-field" aria-describedby="map-access-note" aria-label={`Interactive map of restaurants in ${bootstrap.city.name}`} />
        <button className="map-show-all" type="button" onClick={showAllResults} disabled={!restaurants.length}>Show all results</button>
        <details className="mobile-score-legend"><summary>Score legend</summary><ScoreLegend /></details>
        {selected ? <RestaurantCard cardRef={readingCardRef} restaurant={selected} onClose={closeSelectedRestaurant} /> : null}
      </div>
      <button className="map-toggle" type="button" aria-controls="restaurant-results restaurant-map-stage" aria-pressed={mapMode} onClick={() => setMapMode((value) => !value)}>{mapMode ? "Back to list" : "View map"}</button>
    </section>
  );
}

function RestaurantCard({ cardRef, restaurant, onClose }: { cardRef: RefObject<HTMLElement | null>; restaurant: MapRestaurant; onClose: () => void }) {
  const website = restaurant.website && /^https?:\/\//i.test(restaurant.website) ? restaurant.website : null;
  const directions = `https://www.google.com/maps/dir/?api=1&destination=${restaurant.latitude},${restaurant.longitude}`;
  const price = restaurant.priceLevel == null ? "Not listed" : "$".repeat(Math.max(1, Math.min(4, restaurant.priceLevel)));
  return (
    <article ref={cardRef} id="selected-restaurant" className="map-reading-card" aria-labelledby="selected-restaurant-title" tabIndex={-1}>
      <div className="reading-card-head"><p className="field-kicker">Selected restaurant</p><button className="reading-card-close" type="button" onClick={onClose}>Close</button></div>
      <h2 id="selected-restaurant-title">{restaurant.name}</h2>
      <p className="reading-address">{restaurant.cuisine} · {restaurant.neighborhood}<br />{restaurant.address}</p>
      <div className="reading-score" data-score-band={restaurant.scoreBand}><span>Demeter Score</span><strong>{restaurant.demeterScore} <small>pts</small></strong><small>{demeterScoreBandLabel(restaurant.scoreBand)} · {restaurant.evidenceLevel} evidence</small></div>
      <dl className="reading-facts"><div><dt>Category</dt><dd>{restaurant.cuisine}</dd></div><div><dt>Price</dt><dd>{price}</dd></div></dl>
      <div className="reading-actions"><Link href={`/city/${restaurant.citySlug}/${restaurant.slug}`}>View details</Link><a href={directions} rel="noopener noreferrer" target="_blank">Directions<span className="sr-only"> opens in a new tab</span></a>{website ? <a href={website} rel="noopener noreferrer" target="_blank">Website<span className="sr-only"> opens in a new tab</span></a> : null}</div>
    </article>
  );
}

function ScoreLegend() {
  return (
    <div className="map-score-legend" aria-label="Demeter Score ranges">
      <strong>Demeter Score</strong>
      <div>{PUBLIC_SCORE_BANDS.map((band) => <span key={band.value}><i data-score-band={band.value} />{band.label} {band.min}-{band.max}</span>)}</div>
      <small>The score estimates audience fit from published clues. It is not a food rating.</small>
    </div>
  );
}
