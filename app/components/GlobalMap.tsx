"use client";

import "leaflet/dist/leaflet.css";
import Link from "next/link";
import { useCallback, useDeferredValue, useEffect, useMemo, useRef, useState, type RefObject } from "react";
import {
  cuisineFacets,
  filterRestaurantIndex,
  indexRestaurants,
  type RestaurantPrice,
  type RestaurantVibe,
} from "@/lib/demeter/map-index";
import { demeterScoreTier, demeterScoreTierLabel, PUBLIC_SCORE_COLORS, type MapRestaurant, type MapSnapshot } from "@/lib/demeter/public-view";

type Theme = "light" | "dark";

type MapProps = {
  initialSnapshot: MapSnapshot;
  tileUrlLight: string;
  tileUrlDark: string;
  attribution: string;
};

type ExplorerState = {
  query: string;
  vibe: RestaurantVibe;
  cuisine: string;
  neighborhood: string;
  price: RestaurantPrice;
  selectedSlug: string;
};

const DEFAULT_STATE: ExplorerState = {
  query: "",
  vibe: "all",
  cuisine: "all",
  neighborhood: "all",
  price: "all",
  selectedSlug: "",
};

const VIBES = new Set<RestaurantVibe>(["all", "neighborhood-favorite", "regular-favorite", "outside-downtown"]);
const PRICES = new Set<RestaurantPrice>(["all", "1", "2", "3-plus", "unlisted"]);

function readUrlState(): ExplorerState {
  if (typeof window === "undefined") return DEFAULT_STATE;
  const params = new URLSearchParams(window.location.search);
  const vibe = params.get("vibe") as RestaurantVibe | null;
  const price = params.get("price") as RestaurantPrice | null;
  return {
    query: params.get("q") ?? "",
    vibe: vibe && VIBES.has(vibe) ? vibe : "all",
    cuisine: params.get("cuisine") ?? "all",
    neighborhood: params.get("neighborhood") ?? "all",
    price: price && PRICES.has(price) ? price : "all",
    selectedSlug: params.get("place") ?? "",
  };
}

function writeUrlState(state: ExplorerState, push = false) {
  if (typeof window === "undefined") return;
  const url = new URL(window.location.href);
  const values: Record<string, string> = {
    q: state.query,
    vibe: state.vibe,
    cuisine: state.cuisine,
    neighborhood: state.neighborhood,
    price: state.price,
    place: state.selectedSlug,
  };
  for (const [key, value] of Object.entries(values)) {
    if (!value || value === "all") url.searchParams.delete(key);
    else url.searchParams.set(key, value);
  }
  window.history[push ? "pushState" : "replaceState"]({}, "", url);
}

const DARK_SCORE_COLORS: Record<keyof typeof PUBLIC_SCORE_COLORS, string> = {
  high: "#70d89e",
  strong: "#78c4d1",
  medium: "#edbd67",
  low: "#ff8067",
};

function readDocumentTheme(): Theme {
  if (typeof document === "undefined") return "light";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function scoreColor(score: number, theme: Theme): string {
  const tier = demeterScoreTier(score);
  return theme === "dark" ? DARK_SCORE_COLORS[tier] : PUBLIC_SCORE_COLORS[tier];
}

function applyMarkerAppearance(
  marker: import("leaflet").CircleMarker,
  restaurant: MapRestaurant,
  selected: boolean,
  hovered: boolean,
  theme: Theme,
) {
  marker.setRadius(selected ? 12 : hovered ? 10 : 7);
  marker.setStyle({
    color: selected ? (theme === "dark" ? "#F3EFE5" : "#241C18") : theme === "dark" ? "#F3EFE5" : "#FFFCF7",
    fillColor: hovered ? (theme === "dark" ? "#F3B08A" : "#253B38") : scoreColor(restaurant.demeterScore, theme),
    fillOpacity: 1,
    opacity: 1,
    weight: selected ? 4 : hovered ? 3.5 : 2.5,
  });
  if (selected || hovered) marker.bringToFront();
}

export function GlobalMap({ initialSnapshot, tileUrlLight, tileUrlDark, attribution }: MapProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("leaflet").Map | null>(null);
  const tileLayerRef = useRef<import("leaflet").TileLayer | null>(null);
  const layerRef = useRef<import("leaflet").LayerGroup | null>(null);
  const zoomControlRef = useRef<import("leaflet").Control.Zoom | null>(null);
  const markerRef = useRef(new Map<string, import("leaflet").CircleMarker>());
  const readingCardRef = useRef<HTMLElement>(null);
  const selectedTriggerRef = useRef<HTMLButtonElement | null>(null);
  const shouldFocusCardRef = useRef(false);
  const hoveredIdRef = useRef("");
  const selectedIdRef = useRef("");
  const previousSelectedIdRef = useRef("");
  const historyModeRef = useRef<"push" | "replace">("replace");
  const skipNextUrlWriteRef = useRef(true);
  const [state, setState] = useState<ExplorerState>(DEFAULT_STATE);
  const [visibleCount, setVisibleCount] = useState(40);
  const [mapReady, setMapReady] = useState(false);
  const [markersReady, setMarkersReady] = useState(false);
  const [mapMode, setMapMode] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [theme, setTheme] = useState<Theme>("light");
  const deferredQuery = useDeferredValue(state.query);

  useEffect(() => {
    const syncTheme = () => setTheme(readDocumentTheme());
    syncTheme();
    const observer = new MutationObserver(syncTheme);
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    return () => observer.disconnect();
  }, []);

  const neighborhoods = useMemo(
    () => [...new Set(initialSnapshot.restaurants.map((restaurant) => restaurant.neighborhood).filter((value) => value && value !== "Citywide"))].sort(),
    [initialSnapshot.restaurants],
  );
  const restaurantIndex = useMemo(() => indexRestaurants(initialSnapshot.restaurants), [initialSnapshot.restaurants]);
  const restaurantsById = useMemo(() => new Map(initialSnapshot.restaurants.map((restaurant) => [restaurant.id, restaurant])), [initialSnapshot.restaurants]);
  const restaurantsBySlug = useMemo(() => new Map(initialSnapshot.restaurants.map((restaurant) => [restaurant.slug, restaurant])), [initialSnapshot.restaurants]);
  const cuisines = useMemo(() => cuisineFacets(restaurantIndex), [restaurantIndex]);
  const restaurants = useMemo(
    () => filterRestaurantIndex(restaurantIndex, {
      query: deferredQuery,
      vibe: state.vibe,
      cuisine: state.cuisine,
      neighborhood: state.neighborhood,
      price: state.price,
    }).toSorted((a, b) => b.demeterScore - a.demeterScore || a.name.localeCompare(b.name)),
    [deferredQuery, restaurantIndex, state.cuisine, state.neighborhood, state.price, state.vibe],
  );
  const selected = state.selectedSlug ? restaurantsBySlug.get(state.selectedSlug) : undefined;
  const selectedId = selected?.id ?? "";
  const visibleResults = restaurants.slice(0, visibleCount);
  const activeFilterCount = [
    state.query.trim(),
    state.vibe !== "all",
    state.cuisine !== "all",
    state.neighborhood !== "all",
    state.price !== "all",
  ].filter(Boolean).length;
  const formattedCatalogCount = initialSnapshot.catalog.count.toLocaleString("en-US");

  const updateState = useCallback((next: Partial<ExplorerState>, push = false) => {
    skipNextUrlWriteRef.current = false;
    historyModeRef.current = push ? "push" : "replace";
    setState((current) => ({ ...current, ...next }));
  }, []);

  const updateMarkerForId = useCallback((id: string) => {
    if (!id) return;
    const marker = markerRef.current.get(id);
    const restaurant = restaurantsById.get(id);
    if (!marker || !restaurant) return;
    applyMarkerAppearance(marker, restaurant, selectedIdRef.current === id, hoveredIdRef.current === id, theme);
  }, [restaurantsById, theme]);

  const setHoveredRestaurant = useCallback((nextId: string) => {
    const previousId = hoveredIdRef.current;
    if (previousId === nextId) return;
    hoveredIdRef.current = nextId;
    updateMarkerForId(previousId);
    updateMarkerForId(nextId);
  }, [updateMarkerForId]);

  const selectRestaurant = useCallback((restaurant: MapRestaurant, push = false, trigger: HTMLButtonElement | null = null) => {
    selectedTriggerRef.current = trigger;
    shouldFocusCardRef.current = true;
    updateState({ selectedSlug: restaurant.slug }, push);
    if (mapRef.current) {
      const destination: [number, number] = [restaurant.latitude, restaurant.longitude];
      const zoom = Math.max(14, mapRef.current.getZoom());
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) mapRef.current.setView(destination, zoom);
      else mapRef.current.flyTo(destination, zoom, { duration: 0.45 });
    }
  }, [updateState]);

  useEffect(() => {
    if (!selected || !shouldFocusCardRef.current) return;
    readingCardRef.current?.focus();
    shouldFocusCardRef.current = false;
  }, [selected]);

  useEffect(() => {
    const sync = () => {
      skipNextUrlWriteRef.current = true;
      historyModeRef.current = "replace";
      setState(readUrlState());
    };
    sync();
    window.addEventListener("popstate", sync);
    return () => window.removeEventListener("popstate", sync);
  }, []);

  useEffect(() => {
    if (skipNextUrlWriteRef.current) {
      skipNextUrlWriteRef.current = false;
      return;
    }
    writeUrlState(state, historyModeRef.current === "push");
    historyModeRef.current = "replace";
  }, [state]);

  useEffect(() => {
    let active = true;
    async function initializeMap() {
      if (!hostRef.current || mapRef.current) return;
      const L = await import("leaflet");
      if (!active || !hostRef.current) return;
      const map = L.map(hostRef.current, { zoomControl: false, scrollWheelZoom: true, preferCanvas: true, minZoom: 9 });
      zoomControlRef.current = L.control.zoom({
        position: window.matchMedia("(max-width: 800px)").matches ? "topleft" : "bottomright",
      }).addTo(map);
      const initialTileUrl = readDocumentTheme() === "dark" ? tileUrlDark : tileUrlLight;
      tileLayerRef.current = L.tileLayer(initialTileUrl, { attribution, maxZoom: 19 }).addTo(map);
      layerRef.current = L.layerGroup().addTo(map);
      map.setView([initialSnapshot.city.centerLat, initialSnapshot.city.centerLng], 11);
      mapRef.current = map;
      setMapReady(true);
    }
    void initializeMap();
    return () => { active = false; };
  }, [attribution, initialSnapshot.city.centerLat, initialSnapshot.city.centerLng, tileUrlDark, tileUrlLight]);

  useEffect(() => {
    if (!tileLayerRef.current) return;
    tileLayerRef.current.setUrl(theme === "dark" ? tileUrlDark : tileUrlLight);
  }, [theme, tileUrlDark, tileUrlLight]);

  useEffect(() => {
    if (!mapReady || !zoomControlRef.current) return;
    const mobileViewport = window.matchMedia("(max-width: 800px)");
    const placeZoomControl = () => {
      const position = mobileViewport.matches ? "topleft" : "bottomright";
      if (zoomControlRef.current?.getPosition() !== position) zoomControlRef.current?.setPosition(position);
    };
    placeZoomControl();
    mobileViewport.addEventListener("change", placeZoomControl);
    return () => mobileViewport.removeEventListener("change", placeZoomControl);
  }, [mapReady]);

  useEffect(() => {
    if (!mapReady || !layerRef.current || markersReady) return;
    let active = true;
    async function renderMarkers() {
      const L = await import("leaflet");
      if (!active || !layerRef.current) return;
      layerRef.current.clearLayers();
      markerRef.current.clear();
      for (const restaurant of initialSnapshot.restaurants) {
        const marker = L.circleMarker([restaurant.latitude, restaurant.longitude], {
          radius: 7,
          weight: 2.5,
          color: "#FFFCF7",
          fillColor: scoreColor(restaurant.demeterScore, theme),
          fillOpacity: 1,
        }).bindTooltip(`${restaurant.name} · ${restaurant.demeterScore} pts`, { direction: "top", offset: [0, -10] });
        marker.on("click", () => selectRestaurant(restaurant, true));
        marker.on("mouseover", () => setHoveredRestaurant(restaurant.id));
        marker.on("mouseout", () => setHoveredRestaurant(""));
        marker.addTo(layerRef.current);
        markerRef.current.set(restaurant.id, marker);
        applyMarkerAppearance(marker, restaurant, selectedIdRef.current === restaurant.id, hoveredIdRef.current === restaurant.id, theme);
      }
      setMarkersReady(true);
    }
    void renderMarkers();
    return () => { active = false; };
  }, [initialSnapshot.restaurants, mapReady, markersReady, selectRestaurant, setHoveredRestaurant, theme]);

  useEffect(() => {
    if (!markersReady) return;
    for (const id of markerRef.current.keys()) updateMarkerForId(id);
  }, [markersReady, theme, updateMarkerForId]);

  useEffect(() => {
    if (!markersReady || !layerRef.current) return;
    const visibleIds = new Set(restaurants.map((restaurant) => restaurant.id));
    for (const [id, marker] of markerRef.current) {
      const isVisible = visibleIds.has(id);
      const isOnMap = layerRef.current.hasLayer(marker);
      if (isVisible && !isOnMap) marker.addTo(layerRef.current);
      if (!isVisible && isOnMap) layerRef.current.removeLayer(marker);
    }
  }, [markersReady, restaurants]);

  useEffect(() => {
    const previousId = previousSelectedIdRef.current;
    selectedIdRef.current = selectedId;
    previousSelectedIdRef.current = selectedId;
    updateMarkerForId(previousId);
    updateMarkerForId(selectedId);
  }, [selectedId, updateMarkerForId]);

  useEffect(() => {
    if (!mapMode) return;
    const frame = window.requestAnimationFrame(() => mapRef.current?.invalidateSize());
    return () => window.cancelAnimationFrame(frame);
  }, [mapMode]);

  useEffect(() => () => {
    mapRef.current?.stop();
    mapRef.current?.off();
    mapRef.current?.remove();
    mapRef.current = null;
    layerRef.current = null;
    zoomControlRef.current = null;
    tileLayerRef.current = null;
    markerRef.current.clear();
  }, []);

  function clearAll() {
    setVisibleCount(40);
    setHoveredRestaurant("");
    updateState(DEFAULT_STATE);
  }

  function closeSelectedRestaurant() {
    updateState({ selectedSlug: "" }, true);
    window.requestAnimationFrame(() => selectedTriggerRef.current?.focus());
  }

  function showAllResults() {
    if (!mapRef.current || !restaurants.length) return;
    void import("leaflet").then((L) => {
      const points = restaurants.map((place) => L.latLng(place.latitude, place.longitude));
      if (points.length === 1) mapRef.current?.setView(points[0], 14);
      else mapRef.current?.fitBounds(L.latLngBounds(points), { padding: [48, 48], maxZoom: 13 });
    });
  }

  return (
    <section className={`field-map ${mapMode ? "map-mode" : ""}`} aria-labelledby="map-title">
      <aside className="field-sidebar" aria-label={`${initialSnapshot.city.name} restaurant finder`}>
        <div className="field-intro">
          <p className="field-kicker">Restaurant guide</p>
          <h1 id="map-title">{initialSnapshot.city.name}</h1>
          <p>Explore {formattedCatalogCount} restaurants, each with a Demeter Score for local-vs-visitor fit.</p>
        </div>

        <div className="field-search" role="search">
          <label htmlFor="restaurant-search">Search restaurants</label>
          <div className="field-search-shell">
            <SearchIcon />
            <input
              id="restaurant-search"
              aria-controls="restaurant-results"
              type="search"
              value={state.query}
              onChange={(event) => { setVisibleCount(40); updateState({ query: event.target.value }); }}
              placeholder="Name, cuisine, neighborhood, or address"
              autoComplete="off"
            />
          </div>
        </div>

        <button
          className="filters-toggle"
          type="button"
          aria-controls="restaurant-filters"
          aria-expanded={filtersOpen}
          onClick={() => setFiltersOpen((open) => !open)}
        >
          <FilterIcon />
          <span>Filters</span>
          {activeFilterCount > 0 ? <span className="filters-count" aria-label={`${activeFilterCount} active filters`}>{activeFilterCount}</span> : null}
          <ChevronIcon expanded={filtersOpen} />
        </button>

        <fieldset id="restaurant-filters" className="index-filter-grid" hidden={!filtersOpen}>
          <legend className="sr-only">Filter restaurants</legend>
          <label><span>Score</span><select value={state.vibe} onChange={(event) => { setVisibleCount(40); updateState({ vibe: event.target.value as RestaurantVibe }); }}><option value="all">Any score</option><option value="neighborhood-favorite">Strong local fit · 70+</option><option value="regular-favorite">Local leaning · 60+</option><option value="outside-downtown">Outside downtown</option></select></label>
          <label><span>Cuisine</span><select value={state.cuisine} onChange={(event) => { setVisibleCount(40); updateState({ cuisine: event.target.value }); }}><option value="all">All cuisines</option>{cuisines.map((name) => <option key={name} value={name}>{name}</option>)}</select></label>
          {neighborhoods.length > 1 ? <label><span>Neighborhood</span><select value={state.neighborhood} onChange={(event) => { setVisibleCount(40); updateState({ neighborhood: event.target.value }); }}><option value="all">All neighborhoods</option>{neighborhoods.map((name) => <option key={name} value={name}>{name}</option>)}</select></label> : null}
          <label><span>Price</span><select value={state.price} onChange={(event) => { setVisibleCount(40); updateState({ price: event.target.value as RestaurantPrice }); }}><option value="all">Any price</option><option value="1">$ · Everyday</option><option value="2">$$ · Moderate</option><option value="3-plus">$$$+ · Occasion</option><option value="unlisted">Price not listed</option></select></label>
        </fieldset>

        <div className="results-summary" aria-atomic="true" aria-live="polite">
          <span><strong>{restaurants.length.toLocaleString("en-US")}</strong> restaurant{restaurants.length === 1 ? "" : "s"}</span>
          {activeFilterCount > 0 ? <button type="button" onClick={clearAll}>Clear all</button> : null}
        </div>

        <div id="restaurant-results" className="field-results" aria-busy={state.query !== deferredQuery}>
          {visibleResults.map((restaurant, index) => (
            <button
              key={restaurant.id}
              className={`field-result ${selected?.id === restaurant.id ? "active" : ""}`}
              aria-label={`Open ${restaurant.name}, ${restaurant.cuisine} in ${restaurant.neighborhood}, Demeter Score ${restaurant.demeterScore} points`}
              aria-controls="selected-restaurant"
              aria-expanded={selected?.id === restaurant.id}
              onClick={(event) => selectRestaurant(restaurant, true, event.currentTarget)}
              onFocus={() => setHoveredRestaurant(restaurant.id)}
              onBlur={() => setHoveredRestaurant("")}
              onPointerEnter={() => setHoveredRestaurant(restaurant.id)}
              onPointerLeave={() => setHoveredRestaurant("")}
              type="button"
            >
              <span className="field-result-index" aria-hidden="true">{String(index + 1).padStart(2, "0")}</span>
              <span className="field-result-copy"><strong>{restaurant.name}</strong><small>{restaurant.cuisine} · {restaurant.neighborhood}</small></span>
              <span className="field-result-score" data-score-tier={demeterScoreTier(restaurant.demeterScore)} aria-label={`Demeter Score ${restaurant.demeterScore} points, ${demeterScoreTierLabel(restaurant.demeterScore)}`}><span>Demeter Score</span><strong>{restaurant.demeterScore} <small>pts</small></strong></span>
              <ChevronIcon />
            </button>
          ))}
          {!restaurants.length ? <p className="field-empty" role="status">No restaurants match. Try a shorter search or clear your filters.</p> : null}
          {visibleCount < restaurants.length ? <button className="load-more" type="button" onClick={() => setVisibleCount((count) => count + 40)}>Show more restaurants</button> : null}
        </div>
      </aside>

      <div id="restaurant-map-stage" className="field-map-stage">
        {!mapReady ? <div className="map-loading" role="status"><span>Loading map</span></div> : null}
        <p id="map-access-note" className="sr-only">Map markers mirror the filtered restaurant list. Use the list to open every restaurant with a keyboard.</p>
        <div ref={hostRef} className="leaflet-field" aria-describedby="map-access-note" aria-label={`Interactive map of restaurants in ${initialSnapshot.city.name}`} />
        <button className="map-show-all" type="button" onClick={showAllResults} disabled={!restaurants.length}>Show all results</button>
        <ScoreLegend />
        {selected ? <RestaurantCard cardRef={readingCardRef} restaurant={selected} onClose={closeSelectedRestaurant} /> : null}
      </div>
      <button className="map-toggle" type="button" aria-controls="restaurant-results restaurant-map-stage" aria-pressed={mapMode} onClick={() => setMapMode((value) => !value)}><MapIcon />{mapMode ? "Back to list" : "View map"}</button>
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
      <div className="reading-score" data-score-tier={demeterScoreTier(restaurant.demeterScore)}><span>Demeter Score</span><strong>{restaurant.demeterScore} <small>pts</small></strong></div>
      <dl className="reading-facts"><div><dt>Category</dt><dd>{restaurant.cuisine}</dd></div><div><dt>Price</dt><dd>{price}</dd></div></dl>
      <div className="reading-actions"><Link href={`/city/${restaurant.citySlug}/${restaurant.slug}`}>View details</Link><a href={directions} rel="noreferrer" target="_blank">Directions</a>{website ? <a href={website} rel="noreferrer" target="_blank">Website</a> : null}</div>
    </article>
  );
}

function ScoreLegend() {
  return (
    <div className="map-score-legend" aria-label="Demeter Score ranges">
      <strong>Demeter Score</strong>
      <div><span><i data-range="high" />90-100</span><span><i data-range="strong" />75-89</span><span><i data-range="medium" />50-74</span><span><i data-range="low" />0-49</span></div>
      <small>Higher scores mean the available clues lean more toward repeat local life. The score is not a food rating.</small>
    </div>
  );
}

function SearchIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5" /><path d="m16 16 4.2 4.2" /></svg>;
}

function FilterIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10M9 4v6M8 14v6M4 12h4M12 12h8M15 9v6" /></svg>;
}

function ChevronIcon({ expanded = false }: { expanded?: boolean }) {
  return <svg className={`ui-icon chevron-icon ${expanded ? "expanded" : ""}`} viewBox="0 0 24 24" aria-hidden="true"><path d="m8 10 4 4 4-4" /></svg>;
}

function MapIcon() {
  return <svg className="ui-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="m3.5 6 5-2.5 7 3 5-2.5v14l-5 2.5-7-3-5 2.5zM8.5 3.5v14M15.5 6.5v14" /></svg>;
}
