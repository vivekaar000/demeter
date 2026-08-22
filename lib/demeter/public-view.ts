import { deriveLocalFit, LOCAL_FIT_KEYS, type ScoreSignals } from "./domain/score-reports";
import type { CitySnapshot, DemeterCity, DemeterRestaurant } from "./types";

export type DirectoryRestaurant = Pick<DemeterRestaurant, "address" | "cuisine" | "id" | "name" | "neighborhood" | "priceLevel" | "slug"> & {
  demeterScore: number;
  evidenceLevel: PublicEvidenceLevel;
  lastAnalyzedAt: number;
  scoreBand: PublicScoreBand;
};

export type MapRestaurant = Pick<DemeterRestaurant, "address" | "citySlug" | "cuisine" | "id" | "latitude" | "longitude" | "name" | "neighborhood" | "priceLevel" | "slug" | "website"> & {
  demeterScore: number;
  evidenceLevel: PublicEvidenceLevel;
  scoreBand: PublicScoreBand;
};

type MapCity = Pick<DemeterCity, "centerLat" | "centerLng" | "country" | "countryCode" | "name" | "restaurantCount" | "slug">;

export type MapSnapshot = {
  city: MapCity;
  generatedAt: number;
  catalog: { count: number; status: "scored"; updatedAt: number };
  restaurants: MapRestaurant[];
};

export type PublicScoreInsight = {
  value: number;
  band: PublicScoreBand;
  evidenceLevel: PublicEvidenceLevel;
  heading: string;
  summary: string;
  goodSigns: Array<{ title: string; detail: string }>;
  watchOuts: Array<{ title: string; detail: string }>;
};

export type PublicLocalCue = {
  title: string;
  detail: string;
  status: "available" | "limited";
};

export type PublicScoreFactor = {
  label: string;
  value: number;
  weight: "Equal 1/6";
  detail: string;
};

export type PublicScoreBand = "local" | "mixed" | "visitor";

export type PublicEvidenceLevel = "high" | "moderate" | "limited";

export type PriceFilter = "all" | "1" | "2" | "3-plus" | "unlisted";

export type DirectoryRestaurantResult = DirectoryRestaurant & {
  citySlug: string;
  slug: string;
};

export const PUBLIC_SCORE_BANDS = [
  { value: "local", label: "Local-leaning fit", min: 70, max: 100 },
  { value: "mixed", label: "Mixed fit", min: 40, max: 69 },
  { value: "visitor", label: "Visitor-leaning fit", min: 0, max: 39 },
] as const satisfies ReadonlyArray<{ value: PublicScoreBand; label: string; min: number; max: number }>;

export const PUBLIC_EVIDENCE_LEVELS = [
  { value: "high", label: "High evidence", min: 75, max: 100 },
  { value: "moderate", label: "Moderate evidence", min: 50, max: 74 },
  { value: "limited", label: "Limited evidence", min: 0, max: 49 },
] as const satisfies ReadonlyArray<{ value: PublicEvidenceLevel; label: string; min: number; max: number }>;

export const PUBLIC_SCORE_COLORS: Record<PublicScoreBand, string> = {
  local: "#17613c",
  mixed: "#805b15",
  visitor: "#b72f16",
};

export const PUBLIC_DARK_SCORE_COLORS: Record<PublicScoreBand, string> = {
  local: "#70d89e",
  mixed: "#edbd67",
  visitor: "#ff8067",
};

function scoreValue(value: number): number {
  return Math.round(Math.max(0, Math.min(100, value)));
}

export function demeterScoreBand(value: number): PublicScoreInsight["band"] {
  const score = scoreValue(value);
  return score >= 70 ? "local" : score >= 40 ? "mixed" : "visitor";
}

export function demeterScoreBandLabel(value: PublicScoreBand): string {
  return PUBLIC_SCORE_BANDS.find((band) => band.value === value)?.label ?? "Mixed fit";
}

export function scoreEvidenceLevel(value: number): PublicEvidenceLevel {
  return value >= 75 ? "high" : value >= 50 ? "moderate" : "limited";
}

export function publicFreshnessLabel(timestamp: number | string): string {
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return "Date not available";
  return `Last checked ${new Intl.DateTimeFormat("en-US", { month: "long", day: "numeric", year: "numeric" }).format(date)}`;
}

/** Plain-language cues for the checks a visitor can use before deciding where to eat. */
export function publicLocalCues(place: DemeterRestaurant): PublicLocalCue[] {
  return [
    {
      title: "Price signal",
      detail: place.priceLevel == null ? "Price range is not listed." : `${"$".repeat(Math.max(1, Math.min(4, place.priceLevel)))} price range listed.`,
      status: place.priceLevel == null ? "limited" : "available",
    },
    {
      title: "Location context",
      detail: place.neighborhood ? `Located in ${place.neighborhood}.` : "Neighborhood is not listed.",
      status: place.neighborhood ? "available" : "limited",
    },
    {
      title: "Listing basics",
      detail: place.website ? "Address and an official website are listed." : "Address is listed; an official website was not available.",
      status: place.address && place.website ? "available" : "limited",
    },
    {
      title: "Evidence depth",
      detail: place.scoreConfidence >= 75 ? "Several public details support this estimate." : place.scoreConfidence >= 50 ? "Some public details support this estimate." : "Fewer public details were available, so treat this as a rough guide.",
      status: place.scoreConfidence >= 50 ? "available" : "limited",
    },
  ];
}

const SCORE_FACTOR_COPY: Record<(typeof LOCAL_FIT_KEYS)[number], { label: string; local: string; visitor: string }> = {
  priceInflation: {
    label: "Price context",
    local: "Pricing clues lean more everyday than destination-oriented.",
    visitor: "Pricing clues lean more destination-oriented than everyday.",
  },
  reviewLinguistics: {
    label: "Local language",
    local: "Public language leans toward regular neighborhood use.",
    visitor: "Public language leans toward destination visits.",
  },
  crowdDensity: {
    label: "Surrounding activity",
    local: "The surrounding pattern reads as more everyday.",
    visitor: "The surrounding pattern reads as busier and more visitor-driven.",
  },
  menuEngineering: {
    label: "Menu character",
    local: "Menu clues read as more focused and neighborhood-oriented.",
    visitor: "Menu clues read as broader and more visitor-oriented.",
  },
  repeatLocalLoyalty: {
    label: "Repeat-local clues",
    local: "The available details lean toward regular local return visits.",
    visitor: "The available details lean toward occasional destination visits.",
  },
  attractionProximity: {
    label: "Nearby attractions",
    local: "The setting is less shaped by nearby visitor attractions.",
    visitor: "Nearby visitor attractions shape the setting more strongly.",
  },
};

function scoreFactorDetail(value: number, copy: { local: string; visitor: string }): string {
  return value >= 60 ? copy.local : value <= 40 ? copy.visitor : "The available clues sit between those two patterns.";
}

/** Public, non-operator explanation of the fixed score contract. */
export function publicScoreBreakdown(place: DemeterRestaurant): PublicScoreFactor[] {
  const { factors } = deriveLocalFit(place.signals as ScoreSignals);
  return LOCAL_FIT_KEYS.map((key) => ({
    label: SCORE_FACTOR_COPY[key].label,
    value: factors[key],
    weight: "Equal 1/6" as const,
    detail: scoreFactorDetail(factors[key], SCORE_FACTOR_COPY[key]),
  }));
}

/**
 * Keep release-authored notes readable at the public boundary. The release
 * keeps its publisher vocabulary for scoring and validation, while visitors
 * see concise descriptions of the place and its neighborhood.
 */
function publicCopy(value: string): string {
  return value
    .replace(/high crowd density and attraction proximity signal strong tourist focus/gi, "Busy surroundings and nearby attractions point to a strong visitor focus")
    .replace(/high crowd density and attraction proximity signals/gi, "Busy surroundings and nearby attractions")
    .replace(/high crowd density and moderate attraction proximity/gi, "Busy surroundings and nearby attractions")
    .replace(/high crowd density and long queues/gi, "Busy surroundings and long queues")
    .replace(/high crowd density driven by/gi, "Busy surroundings shaped by")
    .replace(/high crowd density suggests/gi, "Busy surroundings suggest")
    .replace(/high crowd density noted in/gi, "Busy surroundings noted in")
    .replace(/high crowd density signal for the area/gi, "Busy surroundings in the area")
    .replace(/moderate crowd density signals?/gi, "Moderate crowd levels")
    .replace(/elevated crowd density signals?/gi, "Busier surroundings")
    .replace(/high crowd density signals?/gi, "Busy surroundings")
    .replace(/significant crowd density indicates/gi, "Busy surroundings indicate")
    .replace(/popular neighborhood spot may experience high density/gi, "Popular neighborhood spot may get busy")
    .replace(/high visitor density context/gi, "Many visitors nearby")
    .replace(/high visitor density downtown/gi, "Many visitors downtown")
    .replace(/high crowd density/gi, "Busy surroundings")
    .replace(/higher crowd density/gi, "Busier surroundings")
    .replace(/elevated crowd density/gi, "Busier surroundings")
    .replace(/moderate crowd density/gi, "Moderate crowd levels")
    .replace(/low crowd density metric/gi, "Fewer nearby crowds")
    .replace(/low crowd density/gi, "Fewer nearby crowds")
    .replace(/zero crowd density/gi, "Few nearby crowds")
    .replace(/crowd density/gi, "crowd levels")
    .replace(/high density of surrounding (?:dining )?restaurants?/gi, "Many nearby restaurants")
    .replace(/high density of nearby dining options/gi, "Many nearby dining options")
    .replace(/density of surrounding dining options/gi, "many nearby dining options")
    .replace(/high[- ]density visitor corridor/gi, "busy visitor corridor")
    .replace(/high[- ]density urban corridor/gi, "busy urban corridor")
    .replace(/high density/gi, "busy")
    .replace(/no recorded attraction proximity/gi, "no recorded nearby attractions")
    .replace(/zero attraction proximity/gi, "no nearby attractions")
    .replace(/low attraction proximity footprint/gi, "few nearby attractions")
    .replace(/low attraction proximity/gi, "few nearby attractions")
    .replace(/slight attraction proximity indicator/gi, "some nearby attractions")
    .replace(/high attraction proximity/gi, "many nearby attractions")
    .replace(/attraction proximity signals?/gi, "nearby-attraction clues")
    .replace(/attraction proximity footprint/gi, "nearby-attraction presence")
    .replace(/attraction proximity indicator/gi, "nearby-attraction clue")
    .replace(/attraction proximity/gi, "nearby attractions")
    .replace(/proximity to/gi, "near")
    .replace(/available catalog context/gi, "available restaurant and neighborhood details")
    .replace(/available restaurant details/gi, "restaurant details we could confirm")
    .replace(/available details/gi, "details we could confirm")
    .replace(/parking instructions/gi, "parking guidance")
    .replace(/structured community dining options/gi, "community dining options")
    .replace(/structured details/gi, "clear details")
    .replace(/generic menu engineering designed for broad corporate appeal/gi, "Generic menu design aimed at broad corporate appeal")
    .replace(/menu engineering/gi, "menu design")
    .replace(/price inflation signals?/gi, "higher-than-usual pricing")
    .replace(/price inflation/gi, "higher pricing")
    .replace(/delivery-only operational model note/gi, "Delivery-only setup")
    .replace(/operational model/gi, "operating style")
    .replace(/pickup model/gi, "pickup-focused setup")
    .replace(/national franchise model/gi, "National franchise")
    .replace(/business model/gi, "business")
    .replace(/straightforward pricing model/gi, "Straightforward pricing")
    .replace(/straightforward pickup model/gi, "Straightforward pickup setup")
    .replace(/repeat loyalty metrics/gi, "signs of repeat visits")
    .replace(/metrics?/gi, "measures")
    .replace(/indicators?/gi, "clues")
    .replace(/signals?/gi, "clues")
    .replace(/price posture/gi, "pricing")
    .replace(/pricing posture/gi, "pricing")
    .replace(/operational transparency/gi, "public detail about how it operates")
    .replace(/operational history/gi, "operating history")
    .replace(/operational structure/gi, "business structure")
    .replace(/operational focus/gi, "focus")
    .replace(/\bfootprint\b/gi, "presence")
    .replace(/\bpositioned near\b/gi, "located near")
    .replace(/\bpositioned right\b/gi, "located right")
    .replace(/\bpositioned as\b/gi, "presented as")
    .replace(/\bpositioned for\b/gi, "suited to")
    .replace(/\bpositioning\b/gi, "focus")
    .replace(/\boriented\b/gi, "focused")
    .replace(/\bcontext\b/gi, "setting")
    .replace(/\bmodel\b/gi, "approach")
    .replace(/\bstructured\b/gi, "clear")
    .replace(/\bcatalog\b/gi, "directory")
    .replace(/\bcategory\b/gi, "cuisine")
    .replace(/\bpre[- ]?computed\b/gi, "published")
    .replace(/\bAI\b/gi, "Demeter")
    .replace(/\s{2,}/g, " ")
    .trim();
}

export function publicScoreInsight(place: DemeterRestaurant): PublicScoreInsight {
  const value = deriveLocalFit(place.signals as ScoreSignals).score;
  const band = demeterScoreBand(value);
  const heading = value >= 80
    ? "Strong neighborhood fit."
    : value >= 65
      ? "Local-leaning clues."
      : value >= 40
        ? "A mixed audience profile."
        : "More visitor-oriented clues.";
  return {
    value,
    band,
    evidenceLevel: scoreEvidenceLevel(place.scoreConfidence),
    heading,
    summary: publicCopy(place.analysisSummary || `${place.name} has a Demeter Score based on the restaurant details we could confirm.`),
    goodSigns: (place.analysisGoodSigns ?? []).map(({ title, detail }) => ({ title: publicCopy(title), detail: publicCopy(detail) })).slice(0, 2),
    watchOuts: (place.analysisWatchOuts ?? []).map(({ title, detail }) => ({ title: publicCopy(title), detail: publicCopy(detail) })).slice(0, 2),
  };
}

export function publicWebsiteUrl(value: string | null): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" && url.protocol !== "http:") return null;
    url.username = "";
    url.password = "";
    return url.toString();
  } catch {
    return null;
  }
}

const NON_SPECIFIC_CUISINES = new Set(["food", "local", "regional", "restaurant", "yes", "no", "unknown"]);

export function publicCuisineLabel(value: string): string {
  const candidate = value
    .split(/[,/;]/)
    .map((item) => item.trim().replace(/[_-]+/g, " "))
    .find((item) => item && !NON_SPECIFIC_CUISINES.has(item.toLocaleLowerCase())) ?? "Restaurant";
  return candidate.replace(/\b\p{L}/gu, (letter) => letter.toLocaleUpperCase());
}

export function directoryRestaurants(restaurants: DemeterRestaurant[]): DirectoryRestaurant[] {
  return restaurants.map(({ address, cuisine, id, lastAnalyzedAt, localFactor, name, neighborhood, priceLevel, scoreConfidence, slug }) => ({
    address,
    cuisine: publicCuisineLabel(cuisine),
    demeterScore: scoreValue(localFactor),
    evidenceLevel: scoreEvidenceLevel(scoreConfidence),
    id,
    lastAnalyzedAt,
    name,
    neighborhood,
    priceLevel,
    slug,
    scoreBand: demeterScoreBand(localFactor),
  }));
}

export function mapSnapshot(snapshot: CitySnapshot): MapSnapshot {
  return {
    city: {
      centerLat: snapshot.city.centerLat,
      centerLng: snapshot.city.centerLng,
      country: snapshot.city.country,
      countryCode: snapshot.city.countryCode,
      name: snapshot.city.name,
      restaurantCount: snapshot.restaurants.length,
      slug: snapshot.city.slug,
    },
    generatedAt: snapshot.generatedAt,
    catalog: { count: snapshot.restaurants.length, status: "scored", updatedAt: snapshot.generatedAt },
    restaurants: snapshot.restaurants.map((restaurant) => ({
      address: restaurant.address,
      citySlug: restaurant.citySlug,
      cuisine: publicCuisineLabel(restaurant.cuisine),
      demeterScore: scoreValue(restaurant.localFactor),
      evidenceLevel: scoreEvidenceLevel(restaurant.scoreConfidence),
      id: restaurant.id,
      latitude: restaurant.latitude,
      longitude: restaurant.longitude,
      name: restaurant.name,
      neighborhood: restaurant.neighborhood,
      priceLevel: restaurant.priceLevel,
      slug: restaurant.slug,
      scoreBand: demeterScoreBand(restaurant.localFactor),
      website: publicWebsiteUrl(restaurant.website),
    })),
  };
}
