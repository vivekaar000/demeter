import { z } from "zod";

export const SCORE_CONTRACT_VERSION = "demeter-precomputed-v2" as const;
export const ANALYSIS_REPORT_SCHEMA_VERSION = 2 as const;
export const RELEASE_SCHEMA_VERSION = 2 as const;

export const SIGNAL_KEYS = [
  "priceInflation",
  "reviewLinguistics",
  "crowdDensity",
  "menuEngineering",
  "repeatLocalLoyalty",
  "attractionProximity",
] as const;

const scoreSignalsSchema = z.object(Object.fromEntries(
  SIGNAL_KEYS.map((key) => [key, z.number().int().min(0).max(100)]),
) as Record<(typeof SIGNAL_KEYS)[number], z.ZodNumber>);

const evidenceThemeSchema = z.object({
  title: z.string().trim().min(1).max(200),
  detail: z.string().trim().max(1_000),
});

const safeWebsiteSchema = z.string().url().max(2_000).refine((value) => {
  try {
    const url = new URL(value);
    return (url.protocol === "http:" || url.protocol === "https:") && !url.username && !url.password;
  } catch {
    return false;
  }
}, "Website must be an HTTP(S) URL without embedded credentials.");

export const analysisReportSchema = z.object({
  id: z.string().trim().min(1).max(200),
  sourceId: z.string().trim().min(1).max(200).nullable(),
  databaseRecord: z.boolean(),
  catalogId: z.string().trim().min(1).max(200).nullable(),
  city: z.string().trim().min(1).max(120),
  name: z.string().trim().min(1).max(300),
  score: z.number().int().min(0).max(100),
  aiScore: z.number().int().min(0).max(100),
  confidence: z.number().int().min(0).max(100),
  audience: z.enum(["local", "mixed", "visitor"]),
  summary: z.string().max(2_000),
  signals: scoreSignalsSchema,
  goodSigns: z.array(evidenceThemeSchema).max(20),
  watchOuts: z.array(evidenceThemeSchema).max(20),
  evidenceLevel: z.enum(["strong", "moderate", "limited", "rich", "none"]),
  websiteStatus: z.enum(["used", "unavailable", "not_listed"]),
  website: safeWebsiteSchema.nullable(),
});

export const analysisReportFileSchema = z.object({
  schemaVersion: z.literal(ANALYSIS_REPORT_SCHEMA_VERSION),
  scoreContractVersion: z.literal(SCORE_CONTRACT_VERSION),
  generatedAt: z.string().datetime({ offset: true }),
  sourceGeneratedAt: z.string().datetime({ offset: true }).nullable(),
  sourceTotal: z.number().int().positive(),
  inputTotal: z.number().int().positive(),
  applicationTotal: z.number().int().positive(),
  completed: z.number().int().positive(),
  databaseCompleted: z.number().int().nonnegative(),
  applicationCompleted: z.number().int().nonnegative(),
  provenance: z.object({
    generatorLabel: z.string().trim().min(1).max(200),
    websiteEvidence: z.record(z.string(), z.number().int().nonnegative()).default({}),
  }),
  reports: z.array(analysisReportSchema).min(1),
});

export type ScoreSignals = z.infer<typeof scoreSignalsSchema>;
export type EvidenceTheme = z.infer<typeof evidenceThemeSchema>;
export type AnalysisReport = z.infer<typeof analysisReportSchema>;
export type AnalysisReportFile = z.infer<typeof analysisReportFileSchema>;

export type CatalogRestaurant = {
  id: string;
  slug: string;
  name: string;
  address: string;
  neighborhood: string;
  cuisine: string;
  latitude: number;
  longitude: number;
  priceLevel: number | null;
  rating: number | null;
  reviewCount: number;
  website: string | null;
};

export type ReleaseRestaurant = CatalogRestaurant & {
  cityId: string;
  citySlug: string;
  phone: null;
  imageUrl: null;
  source: "legacy";
  sourceUrl: null;
  score: number;
  localFactor: number;
  scoreConfidence: number;
  signals: ScoreSignals;
  evidence: string[];
  sourceCoverage: string[];
  localVotes: number;
  visitorVotes: number;
  lastAggregatedAt: number;
  lastAnalyzedAt: number;
  scoreVersion: typeof SCORE_CONTRACT_VERSION;
  aiLocalFactor: number;
  analysisGoodSigns: EvidenceTheme[];
  analysisWatchOuts: EvidenceTheme[];
  analysisAudience: AnalysisReport["audience"];
  analysisSummary: string;
};

export type ReleaseFile = {
  schemaVersion: typeof RELEASE_SCHEMA_VERSION;
  scoreContractVersion: typeof SCORE_CONTRACT_VERSION;
  generatedAt: string;
  city: {
    name: string;
    slug: string;
    country: string;
    countryCode: string;
    centerLat: number;
    centerLng: number;
  };
  restaurants: ReleaseRestaurant[];
};

export const releaseRestaurantSchema = z.object({
  id: z.string().min(1),
  slug: z.string().min(1),
  name: z.string().min(1),
  address: z.string(),
  neighborhood: z.string(),
  cuisine: z.string(),
  latitude: z.number().finite(),
  longitude: z.number().finite(),
  priceLevel: z.number().int().min(0).max(5).nullable(),
  rating: z.number().min(0).max(5).nullable(),
  reviewCount: z.number().int().nonnegative(),
  website: safeWebsiteSchema.nullable(),
  cityId: z.string().min(1),
  citySlug: z.string().min(1),
  phone: z.null(),
  imageUrl: z.null(),
  source: z.literal("legacy"),
  sourceUrl: z.null(),
  score: z.number().int().min(0).max(100),
  localFactor: z.number().int().min(0).max(100),
  scoreConfidence: z.number().int().min(0).max(100),
  signals: scoreSignalsSchema,
  evidence: z.array(z.string()),
  sourceCoverage: z.array(z.string()),
  localVotes: z.number().int().nonnegative(),
  visitorVotes: z.number().int().nonnegative(),
  lastAggregatedAt: z.number().int().positive(),
  lastAnalyzedAt: z.number().int().positive(),
  scoreVersion: z.literal(SCORE_CONTRACT_VERSION),
  aiLocalFactor: z.number().int().min(0).max(100),
  analysisGoodSigns: z.array(evidenceThemeSchema),
  analysisWatchOuts: z.array(evidenceThemeSchema),
  analysisAudience: z.enum(["local", "mixed", "visitor"]),
  analysisSummary: z.string(),
});

export const releaseFileSchema = z.object({
  schemaVersion: z.literal(RELEASE_SCHEMA_VERSION),
  scoreContractVersion: z.literal(SCORE_CONTRACT_VERSION),
  generatedAt: z.string().datetime({ offset: true }),
  city: z.object({
    name: z.string().min(1),
    slug: z.string().min(1),
    country: z.string().min(1),
    countryCode: z.string().length(2),
    centerLat: z.number().finite(),
    centerLng: z.number().finite(),
  }),
  restaurants: z.array(releaseRestaurantSchema).min(1),
});

export function clampScore(value: number): number {
  return Math.max(0, Math.min(100, Math.round(value)));
}

export function localFactorToTouristRisk(localFactor: number): number {
  return 100 - clampScore(localFactor);
}

/**
 * Public scoring contract: each clue contributes equally to the local-fit
 * reading. The stored clue values are visitor-pressure readings; inversion
 * turns each one into a 0–100 local-fit reading before averaging.
 */
export const LOCAL_FIT_KEYS = [
  "priceInflation",
  "reviewLinguistics",
  "crowdDensity",
  "menuEngineering",
  "repeatLocalLoyalty",
  "attractionProximity",
] as const;

export type LocalFitFactors = Record<(typeof LOCAL_FIT_KEYS)[number], number>;

export function deriveLocalFit(signals: ScoreSignals): { score: number; factors: LocalFitFactors } {
  const factors = Object.fromEntries(
    LOCAL_FIT_KEYS.map((key) => [key, clampScore(100 - signals[key])]),
  ) as LocalFitFactors;
  const score = clampScore(
    LOCAL_FIT_KEYS.reduce((total, key) => total + factors[key], 0) / LOCAL_FIT_KEYS.length,
  );
  return { score, factors };
}

function scorePriority(row: AnalysisReport): number {
  const websitePriority = row.websiteStatus === "used" ? 10_000 : row.websiteStatus === "unavailable" ? 5_000 : 0;
  return websitePriority + row.confidence;
}

function uniqueThemes(rows: AnalysisReport[], key: "goodSigns" | "watchOuts"): EvidenceTheme[] {
  const themes = new Map<string, EvidenceTheme>();
  for (const theme of rows.flatMap((row) => row[key])) {
    if (/\breviews?\b/i.test(`${theme.title} ${theme.detail}`)) continue;
    const identity = `${theme.title}\u0000${theme.detail}`.toLocaleLowerCase();
    if (!themes.has(identity)) themes.set(identity, theme);
  }
  return [...themes.values()].slice(0, 2);
}

export type ConsolidatedScore = {
  localFactor: number;
  aiLocalFactor: number;
  confidence: number;
  audience: AnalysisReport["audience"];
  summary: string;
  signals: ScoreSignals;
  goodSigns: EvidenceTheme[];
  watchOuts: EvidenceTheme[];
  websiteStatus: AnalysisReport["websiteStatus"];
  website: string | null;
};

/**
 * Multiple source records can map to one public restaurant. Confidence-weighted
 * consolidation makes that merge deterministic while retaining strongest report context.
 */
export function consolidateReports(rows: AnalysisReport[]): ConsolidatedScore {
  if (rows.length === 0) throw new Error("Cannot consolidate an empty report group.");
  const ordered = rows.toSorted((left, right) => scorePriority(right) - scorePriority(left) || left.id.localeCompare(right.id));
  const representative = ordered[0];
  const totalWeight = rows.reduce((total, row) => total + Math.max(1, row.confidence), 0);
  const weighted = (read: (row: AnalysisReport) => number) => Math.round(
    rows.reduce((total, row) => total + read(row) * Math.max(1, row.confidence), 0) / totalWeight,
  );
  const signals = Object.fromEntries(SIGNAL_KEYS.map((key) => [key, weighted((row) => row.signals[key])])) as ScoreSignals;
  const localFactor = deriveLocalFit(signals).score;
  const audience = localFactor >= 70 ? "local" : localFactor >= 40 ? "mixed" : "visitor";
  return {
    localFactor,
    aiLocalFactor: weighted((row) => row.aiScore),
    confidence: Math.max(...rows.map((row) => row.confidence)),
    audience,
    summary: audience === "local"
      ? "The available public details lean toward repeat, everyday local life."
      : audience === "mixed"
        ? "The available public details show a mixed local-and-visitor pattern."
        : "The available public details lean toward a more visitor-oriented setting.",
    signals,
    goodSigns: uniqueThemes(ordered, "goodSigns"),
    watchOuts: uniqueThemes(ordered, "watchOuts"),
    websiteStatus: representative.websiteStatus,
    website: ordered.find((row) => row.website)?.website ?? null,
  };
}
