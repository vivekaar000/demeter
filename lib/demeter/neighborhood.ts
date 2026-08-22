type NeighborhoodSource = {
  neighborhood: string;
};

export type NeighborhoodSummary = {
  slug: string;
  name: string;
  count: number;
};

export function neighborhoodSlug(name: string): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

export function neighborhoodCatalog(restaurants: readonly NeighborhoodSource[], minimum = 10): NeighborhoodSummary[] {
  const counts = new Map<string, number>();
  for (const place of restaurants) {
    if (!place.neighborhood || place.neighborhood === "Citywide") continue;
    counts.set(place.neighborhood, (counts.get(place.neighborhood) ?? 0) + 1);
  }
  return [...counts.entries()]
    .filter(([, count]) => count >= minimum)
    .map(([name, count]) => ({ slug: neighborhoodSlug(name), name, count }))
    .sort((left, right) => left.name.localeCompare(right.name));
}

export function findNeighborhood(restaurants: readonly NeighborhoodSource[], slug: string): NeighborhoodSummary | null {
  return neighborhoodCatalog(restaurants).find((entry) => entry.slug === slug) ?? null;
}
