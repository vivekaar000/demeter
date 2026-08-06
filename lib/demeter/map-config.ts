export const MAP_TILE_URL_LIGHT = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
// Both themes use the same geographic source. Dark mode shades these tiles in CSS,
// preserving real streets, labels, and water instead of substituting a black basemap.
export const MAP_TILE_URL_DARK = MAP_TILE_URL_LIGHT;
export const MAP_TILE_ATTRIBUTION = "&copy; OpenStreetMap contributors";

// Keep the old export for operator scripts and downstream imports. New map pages
// choose the tile source explicitly so the public theme controls the basemap.
export const MAP_TILE_URL = MAP_TILE_URL_LIGHT;
