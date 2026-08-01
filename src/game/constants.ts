export const TILE = 16;
/** Keep world inside 960×640 with HUD room */
export const SCALE = 2;
export const MAP_W = 30;
export const MAP_H = 16;

/** M2–M3 session length (seconds) — ~12 minutes (full-run feel, playtest-friendly) */
export const RUN_SECONDS = 12 * 60;

export const STARTING_MONEY = 520;
export const ROAD_COST = 8;
export const ROUNDABOUT_COST = 55;
export const BRIDGE_COST = 25;

export const BREWERY_COST = 90;
export const DOG_PARK_COST = 70;
export const PICKLEBALL_COST = 75;
export const VOLLEYBALL_COST = 75;

export const GEAR_COST = 40;
export const IPA_COST = 35;
export const DOG_COST = 45;

/** Starting residents; grows over the run */
export const STARTING_POPULATION = 380;
export const POP_GROWTH_PER_SEC = 1.8;
/** Extra growth after the midpoint (mid-run pressure) */
export const POP_GROWTH_LATE_BONUS = 1.8;

/** Income from satisfaction each second: pop * (happiness/100) * rate */
export const SATISFACTION_INCOME_RATE = 0.02;
/** Small bonus when a trip completes */
export const TRIP_PAYOUT = 5;

export const TRIP_INTERVAL_MS = 1600;

/** Happiness at 0 for this many seconds → soft fail */
export const SOFT_FAIL_SECONDS = 10;

export type TransportTool = "road" | "roundabout" | "bridge";
export type AmenityTool = "brewery" | "dog_park" | "pickleball" | "volleyball";
export type LifestyleItem = "gear" | "ipa" | "dog";
export type BuildTool = TransportTool | AmenityTool;

export type Terrain =
  | "grass"
  | "water"
  | "butte"
  | "road"
  | "roundabout"
  | "bridge"
  | "destination"
  | "tree"
  | "brewery"
  | "dog_park"
  | "pickleball"
  | "volleyball";

export type DestKind =
  | "landmark"
  | "brewery"
  | "dog_park"
  | "pickleball"
  | "volleyball";

export interface DestinationDef {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: DestKind;
  /** Landmark building key; amenities use their own terrain art */
  building?: "building_a" | "building_b" | "building_c" | "building_d";
}

export interface LifestyleState {
  gear: number;
  ipa: number;
  dogs: number;
}

export interface RunResult {
  population: number;
  happiness: number;
  money: number;
  trips: number;
  roadsBuilt: number;
  roundabouts: number;
  amenities: number;
  peakHappiness: number;
  avgHappiness: number;
  grade: string;
  softFailed: boolean;
  lifestyle: LifestyleState;
  timeLeft: number;
  nickname: string;
}
