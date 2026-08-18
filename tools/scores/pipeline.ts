import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import publicCatalogData from "../../data/demeter-public-catalog.json";
import {
  analysisReportFileSchema,
  consolidateReports,
  deriveLocalFit,
  releaseFileSchema,
  type AnalysisReport,
  type AnalysisReportFile,
  type CatalogRestaurant,
  type ReleaseFile,
  type ReleaseRestaurant,
} from "../../lib/demeter/domain/score-reports";

type PublicCatalogFile = {
  schemaVersion: number;
  city: ReleaseFile["city"];
  generatedAt: string;
  restaurants: CatalogRestaurant[];
};

const catalog = publicCatalogData as PublicCatalogFile;
export const PUBLIC_CATALOG_COUNT = catalog.restaurants.length;

function stableId(prefix: string, value: string): string {
  let hash = 2166136261;
  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }
  return `${prefix}_${(hash >>> 0).toString(36)}`;
}

export function sourceHash(raw: string): string {
  return createHash("sha256").update(raw).digest("hex");
}

export function batchIdForHash(hash: string): string {
  return `batch_${hash.slice(0, 20)}`;
}

export function parseAnalysisReportFile(value: unknown): AnalysisReportFile {
  const parsed = analysisReportFileSchema.safeParse(value);
  if (!parsed.success) {
    throw new Error(`Analysis report validation failed: ${parsed.error.issues[0]?.message || "invalid report"}`);
  }
  validateReportCoverage(parsed.data);
  return parsed.data;
}

export function readAnalysisReportFile(path: string): { file: AnalysisReportFile; raw: string } {
  const raw = readFileSync(path, "utf8");
  if (Buffer.byteLength(raw, "utf8") > 25 * 1024 * 1024) throw new Error("Analysis report file exceeds 25 MB limit.");
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw) as unknown;
  } catch {
    throw new Error("Analysis report file is not valid JSON.");
  }
  return { file: parseAnalysisReportFile(parsed), raw };
}

export function validateReportCoverage(file: AnalysisReportFile): void {
  const reportIds = new Set<string>();
  const catalogIds = new Set(catalog.restaurants.map((restaurant) => restaurant.id));
  const mappedCatalogIds = new Set<string>();
  let databaseCount = 0;
  for (const report of file.reports) {
    if (reportIds.has(report.id)) throw new Error(`Duplicate report ID: ${report.id}`);
    reportIds.add(report.id);
    if (report.databaseRecord) databaseCount += 1;
    if (report.catalogId) {
      if (!catalogIds.has(report.catalogId)) throw new Error(`Unknown catalog ID: ${report.catalogId}`);
      mappedCatalogIds.add(report.catalogId);
    }
  }
  if (file.completed !== file.reports.length) throw new Error("Report completed count does not match report rows.");
  if (file.databaseCompleted !== databaseCount || file.sourceTotal !== databaseCount) throw new Error("Database report coverage is incomplete.");
  if (file.applicationCompleted !== mappedCatalogIds.size || file.applicationTotal !== PUBLIC_CATALOG_COUNT) {
    throw new Error("Public catalog report coverage is incomplete.");
  }
  if (mappedCatalogIds.size !== PUBLIC_CATALOG_COUNT) throw new Error("At least one public restaurant has no precomputed report.");
}

export function buildReleaseFile(reports: AnalysisReport[], analysisGeneratedAt: string): ReleaseFile {
  const reportGroups = new Map<string, AnalysisReport[]>();
  for (const report of reports) {
    if (!report.catalogId) continue;
    const group = reportGroups.get(report.catalogId) ?? [];
    group.push(report);
    reportGroups.set(report.catalogId, group);
  }
  const generatedAt = Date.parse(analysisGeneratedAt);
  if (!Number.isFinite(generatedAt)) throw new Error("Analysis report generatedAt is invalid.");
  const cityId = stableId("city", `${catalog.city.name}:${catalog.city.countryCode}`);
  const restaurants: ReleaseRestaurant[] = catalog.restaurants.map((restaurant) => {
    const rows = reportGroups.get(restaurant.id);
    if (!rows?.length) throw new Error(`Missing report for ${restaurant.id}`);
    const consolidated = consolidateReports(rows);
    return {
      ...restaurant,
      cityId,
      citySlug: catalog.city.slug,
      phone: null,
      imageUrl: null,
      source: "legacy",
      sourceUrl: null,
      score: 100 - consolidated.localFactor,
      localFactor: consolidated.localFactor,
      scoreConfidence: consolidated.confidence,
      signals: consolidated.signals,
      evidence: ["Available Nashville catalog details"],
      sourceCoverage: ["catalog", "demeter-precomputed"],
      localVotes: 0,
      visitorVotes: 0,
      lastAggregatedAt: Date.parse(catalog.generatedAt),
      lastAnalyzedAt: generatedAt,
      scoreVersion: "demeter-precomputed-v2",
      aiLocalFactor: consolidated.aiLocalFactor,
      analysisGoodSigns: consolidated.goodSigns,
      analysisWatchOuts: consolidated.watchOuts,
      analysisAudience: consolidated.audience,
      analysisSummary: consolidated.summary,
    };
  });
  return releaseFileSchema.parse({
    schemaVersion: 2,
    scoreContractVersion: "demeter-precomputed-v2",
    generatedAt: catalog.generatedAt,
    city: catalog.city,
    restaurants,
  });
}

export function validateReleaseFile(value: unknown): ReleaseFile {
  const parsed = releaseFileSchema.safeParse(value);
  if (!parsed.success) throw new Error(`Release validation failed: ${parsed.error.issues[0]?.message || "invalid release"}`);
  if (parsed.data.restaurants.length !== catalog.restaurants.length) throw new Error("Release restaurant count does not match public catalog.");
  for (const restaurant of parsed.data.restaurants) {
    if (restaurant.localFactor !== deriveLocalFit(restaurant.signals).score) {
      throw new Error(`Release score does not match the fixed local-fit rubric for ${restaurant.id}.`);
    }
  }
  return parsed.data;
}

export function readReleaseFile(path: string): ReleaseFile {
  let parsed: unknown;
  try {
    parsed = JSON.parse(readFileSync(path, "utf8")) as unknown;
  } catch {
    throw new Error("Release file is not valid JSON.");
  }
  return validateReleaseFile(parsed);
}
