export const TILE = 16;
/** Keep world inside 960×640 with HUD room */
export const SCALE = 2;
export const MAP_W = 30;
export const MAP_H = 16;

/** Session length (seconds) — 15 minutes */
export const RUN_SECONDS = 15 * 60;

/** Roads are pre-built — budget goes to roundabouts + amenities */
export const STARTING_MONEY = 360;
export const ROAD_COST = 8;
export const ROUNDABOUT_COST = 110;
export const BRIDGE_COST = 25;

/** Bottom toolbar height reserved for touch controls */
export const TOOLBAR_H = 72;

export const BREWERY_COST = 160;
export const DOG_PARK_COST = 130;
export const PICKLEBALL_COST = 145;
export const VOLLEYBALL_COST = 145;
export const GEAR_COST = 95;
export const DOG_COST = 45;

/**
 * Population is city-scale (×100 vs early prototypes).
 * Related formulas divide by 100× so income / traffic pressure stay playable.
 */
export const STARTING_POPULATION = 38_000;
export const POP_GROWTH_PER_SEC = 180;
/** Extra growth after the midpoint */
export const POP_GROWTH_LATE_BONUS = 180;

/** Income from satisfaction each second: pop * (happiness/100) * rate */
export const SATISFACTION_INCOME_RATE = 0.0001;
/** Small bonus when a trip completes */
export const TRIP_PAYOUT = 3;

export const TRIP_INTERVAL_MS = 1500;

/** Hearts / lives */
export const STARTING_HEARTS = 10;
/** Lose one heart after this many seconds with happiness < threshold */
export const LOW_SAT_HEART_SECONDS = 60;
export const LOW_SAT_THRESHOLD = 10;

/** Opening satisfaction */
export const STARTING_HAPPINESS = 50;

export type TransportTool = "roundabout";
export type AmenityTool =
  | "brewery"
  | "dog_park"
  | "pickleball"
  | "volleyball"
  | "gear_store";
export type BuildTool = TransportTool | AmenityTool;

export type Terrain =
  | "grass"
  | "water"
  | "road"
  | "roundabout"
  | "bridge"
  | "destination"
  | "tree"
  | "brewery"
  | "dog_park"
  | "pickleball"
  | "volleyball"
  | "gear_store";

export type DestKind =
  | "landmark"
  | "brewery"
  | "dog_park"
  | "pickleball"
  | "volleyball"
  | "gear_store";

export interface DestinationDef {
  id: string;
  name: string;
  x: number;
  y: number;
  kind: DestKind;
  /** Landmark sprite key; amenities use their own terrain art */
  building?: string;
}

export interface LifestyleState {
  gear: number;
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
  breweries: number;
  dogParks: number;
  peakHappiness: number;
  avgHappiness: number;
  grade: string;
  outOfLives: boolean;
  heartsLeft: number;
  heartsLost: number;
  difficulty: string;
  lifestyle: LifestyleState;
  timeLeft: number;
  nickname: string;
}
