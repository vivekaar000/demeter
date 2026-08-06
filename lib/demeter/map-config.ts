export const MAP_TILE_URL_LIGHT = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
export const MAP_TILE_URL_DARK = "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png";
export const MAP_TILE_ATTRIBUTION = "&copy; OpenStreetMap contributors &copy; CARTO";

// Keep the old export for operator scripts and downstream imports. New map pages
// choose the tile source explicitly so the public theme controls the basemap.
export const MAP_TILE_URL = MAP_TILE_URL_LIGHT;
