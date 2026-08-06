import type { EvidenceTheme, ScoreSignals } from "./domain/score-reports.ts";

export type { EvidenceTheme, ScoreSignals } from "./domain/score-reports.ts";

export type DemeterRestaurant = {
  id: string;
  cityId: string;
  citySlug: string;
  slug: string;
  name: string;
  latitude: number;
  longitude: number;
  address: string;
  neighborhood: string;
  cuisine: string;
  priceLevel: number | null;
  rating: number | null;
  reviewCount: number;
  website: string | null;
  phone: null;
  imageUrl: null;
  source: "legacy";
  sourceUrl: null;
  /** Tourist-orientation inverse kept for compatibility with older DTOs. */
  score: number;
  /** Neighborhood-fit score where 100 means strongly local. */
  localFactor: number;
  scoreConfidence: number;
  signals: ScoreSignals;
  evidence: string[];
  sourceCoverage: string[];
  localVotes: number;
  visitorVotes: number;
  lastAggregatedAt: number;
  lastAnalyzedAt: number;
  scoreVersion: "demeter-precomputed-v2";
  aiLocalFactor: number;
  analysisGoodSigns: EvidenceTheme[];
  analysisWatchOuts: EvidenceTheme[];
  analysisAudience: "local" | "mixed" | "visitor";
  analysisSummary: string;
};

export type DemeterCity = {
  id: string;
  slug: string;
  name: string;
  country: string;
  countryCode: string;
  centerLat: number;
  centerLng: number;
  restaurantCount: number;
  lastAggregatedAt: number;
};

export type CitySnapshot = {
  city: DemeterCity;
  restaurants: DemeterRestaurant[];
  cached: boolean;
  generatedAt: number;
};
