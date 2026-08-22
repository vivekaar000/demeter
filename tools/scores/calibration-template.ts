import { writeFileSync, mkdirSync } from "node:fs";
import { resolve } from "node:path";
import { readFileSync } from "node:fs";
import { demeterScoreBand, scoreEvidenceLevel } from "../../lib/demeter/public-view";
import { releaseFileSchema } from "../../lib/demeter/domain/score-reports";

const RELEASE_PATH = resolve("data/releases/nashville.json");
const OUTPUT_PATH = resolve("docs/calibration/score-review-template.csv");

type Restaurant = {
  id: string; slug: string; name: string; neighborhood: string; localFactor: number; scoreConfidence: number;
};

function normalizeName(name: string): string {
  return name.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLocaleLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
}

export function buildCalibrationTemplate(rawJson = readFileSync(RELEASE_PATH, "utf8")) {
  const release = releaseFileSchema.parse(JSON.parse(rawJson));
  const restaurants: Restaurant[] = release.restaurants;
  const nameCounts = new Map<string, number>();
  for (const place of restaurants) {
    const key = normalizeName(place.name);
    nameCounts.set(key, (nameCounts.get(key) ?? 0) + 1);
  }
  const neighborhoods = new Map<string, number>();
  for (const place of restaurants) {
    neighborhoods.set(place.neighborhood, (neighborhoods.get(place.neighborhood) ?? 0) + 1);
  }
  const buckets = new Map<string, Restaurant[]>();
  const keyFor = (place: Restaurant) => `${demeterScoreBand(place.localFactor)}:${scoreEvidenceLevel(place.scoreConfidence)}`;
  for (const place of restaurants) {
    const key = keyFor(place);
    buckets.set(key, [...(buckets.get(key) ?? []), place]);
  }
  const selected: Restaurant[] = [];
  const keys = [...buckets.keys()].sort();
  const perKey = Math.ceil(120 / Math.max(1, keys.length));
  for (const key of keys) {
    const pool = buckets.get(key) ?? [];
    const repeatedFirst = [...pool].sort((a, b) => {
      const repeatedA = (nameCounts.get(normalizeName(a.name)) ?? 0) > 1 ? 1 : 0;
      const repeatedB = (nameCounts.get(normalizeName(b.name)) ?? 0) > 1 ? 1 : 0;
      return repeatedB - repeatedA || a.name.localeCompare(b.name);
    });
    selected.push(...repeatedFirst.slice(0, perKey));
  }
  selected.sort((a, b) => b.localFactor - a.localFactor || a.name.localeCompare(b.name));
  const rows = [
    "id,slug,name,neighborhood,score,scoreBand,evidenceLevel,neighborhoodCount,repeatedName,reviewer1Band,reviewer2Band,consensusBand,reviewNotes",
    ...selected.map((place) => [
      place.id, place.slug, JSON.stringify(place.name), JSON.stringify(place.neighborhood), place.localFactor, demeterScoreBand(place.localFactor), scoreEvidenceLevel(place.scoreConfidence), neighborhoods.get(place.neighborhood) ?? 0, (nameCounts.get(normalizeName(place.name)) ?? 0) > 1 ? "yes" : "no", "", "", "", "",
    ].join(",")),
  ];
  return rows.join("\n");
}

if (import.meta.url === `file://${process.argv[1]}`) {
  mkdirSync(resolve("docs/calibration"), { recursive: true });
  writeFileSync(OUTPUT_PATH, `${buildCalibrationTemplate()}\n`, "utf8");
  console.log(JSON.stringify({ output: OUTPUT_PATH }));
}
