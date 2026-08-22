export type MapPoint = {
  id: string;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  demeterScore: number;
  evidenceLevel: "high" | "moderate" | "limited";
};

export type MapBounds = [west: number, south: number, east: number, north: number];

export type MapFeature =
  | { kind: "restaurant"; id: string; latitude: number; longitude: number; restaurant: MapPoint }
  | {
      kind: "cluster";
      id: string;
      latitude: number;
      longitude: number;
      count: number;
      bounds: MapBounds;
    };

type SortableMapFeature = MapFeature & { sortId: string };

const EARTH_RADIUS = 6378137;
const ORIGIN_SHIFT = Math.PI * EARTH_RADIUS;

function projectX(longitude: number): number {
  return longitude * ORIGIN_SHIFT / 180;
}

function projectY(latitude: number): number {
  const radians = Math.max(-85.05112878, Math.min(85.05112878, latitude)) * Math.PI / 180;
  return Math.log(Math.tan(Math.PI / 4 + radians / 2)) * EARTH_RADIUS;
}

function cellSize(zoom: number): number {
  if (zoom <= 10) return 96;
  if (zoom <= 13) return 72;
  return 48;
}

function pixelScale(zoom: number): number {
  return 2 ** zoom;
}

function clusterAt(points: MapPoint[], bounds: MapBounds, zoom: number, size: number): MapFeature[] {
  const scale = pixelScale(zoom);
  const projected = points.map((point, index) => ({
    point,
    index,
    x: projectX(point.longitude) / ORIGIN_SHIFT * scale,
    y: projectY(point.latitude) / ORIGIN_SHIFT * scale,
  }));
  const cells = new Map<string, typeof projected>();
  for (const item of projected) {
    const cellX = Math.floor(item.x / size);
    const cellY = Math.floor(item.y / size);
    const key = `${cellX}:${cellY}`;
    cells.set(key, [...(cells.get(key) ?? []), item]);
  }
  const features: SortableMapFeature[] = [];
  for (const [key, members] of cells) {
    const [cellX, cellY] = key.split(":").map(Number);
    if (members.length === 1) {
      const point = members[0].point;
      features.push({
        kind: "restaurant",
        id: `restaurant:${point.id}`,
        latitude: point.latitude,
        longitude: point.longitude,
        restaurant: point,
        sortId: `restaurant:${point.id}`,
      });
      continue;
    }
    const latitudes = members.map((member) => member.point.latitude);
    const longitudes = members.map((member) => member.point.longitude);
    const west = Math.min(...longitudes);
    const south = Math.min(...latitudes);
    const east = Math.max(...longitudes);
    const north = Math.max(...latitudes);
    features.push({
      kind: "cluster",
      count: members.length,
      id: `cluster:${zoom}:${size}:${cellX}:${cellY}`,
      latitude: latitudes.reduce((sum, value) => sum + value, 0) / members.length,
      longitude: longitudes.reduce((sum, value) => sum + value, 0) / members.length,
      bounds: [west, south, east, north],
      sortId: `cluster:${zoom}:${size}:${cellX}:${cellY}`,
    });
  }
  return features.sort((left, right) => left.kind.localeCompare(right.kind) || left.sortId.localeCompare(right.sortId));
}

export function clusterMapPoints(points: readonly MapPoint[], boundsInput: MapBounds | { west: number; south: number; east: number; north: number }, rawZoom: number) {
  const [west, south, east, north] = Array.isArray(boundsInput) ? boundsInput : [boundsInput.west, boundsInput.south, boundsInput.east, boundsInput.north];
  if (![west, south, east, north, rawZoom].every(Number.isFinite)) return [];
  if (west >= east || south >= north || west < -180 || east > 180 || south < -90 || north > 90) return [];
  const zoom = Math.round(Math.max(4, Math.min(18, rawZoom)));
  const padLat = (north - south) * 0.1;
  const padLng = (east - west) * 0.1;
  const padded = {
    west: west - padLng,
    south: south - padLat,
    east: east + padLng,
    north: north + padLat,
  };
  const visible = points.filter((point) =>
    point.longitude >= padded.west && point.longitude <= padded.east &&
    point.latitude >= padded.south && point.latitude <= padded.north
  );
  let size = cellSize(zoom);
  let features = clusterAt(visible, [west, south, east, north], zoom, size) as unknown as SortableMapFeature[];
  while (features.length > 250 && size < 100000) {
    size *= 2;
    features = clusterAt(visible, [west, south, east, north], zoom, size) as unknown as SortableMapFeature[];
  }
  return features.map((feature) => {
    const { sortId: _sortId, ...rest } = feature;
    void _sortId;
    return rest;
  }) as MapFeature[];
}
