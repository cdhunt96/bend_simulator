export const TILE = 16;
/** Keep world inside 960×640 with HUD room */
export const SCALE = 2;
export const MAP_W = 30;
export const MAP_H = 16;

/** M1 session length (seconds) — ~6 minutes */
export const RUN_SECONDS = 6 * 60;

export const STARTING_MONEY = 480;
export const ROAD_COST = 8;
export const ROUNDABOUT_COST = 60;
export const BRIDGE_COST = 25;

/** Starting residents; grows over the run */
export const STARTING_POPULATION = 400;
export const POP_GROWTH_PER_SEC = 2.2;
/** Extra growth after the midpoint (mid-run pressure) */
export const POP_GROWTH_LATE_BONUS = 1.4;

/** Income from satisfaction each second: pop * (happiness/100) * rate */
export const SATISFACTION_INCOME_RATE = 0.018;
/** Small bonus when a trip completes */
export const TRIP_PAYOUT = 4;

export const TRIP_INTERVAL_MS = 2000;

export type BuildTool = "road" | "roundabout" | "bridge";

export type Terrain =
  | "grass"
  | "water"
  | "butte"
  | "road"
  | "roundabout"
  | "bridge"
  | "destination"
  | "tree";

export interface DestinationDef {
  id: string;
  name: string;
  x: number;
  y: number;
  building: "building_a" | "building_b" | "building_c" | "building_d";
}

export interface RunResult {
  population: number;
  happiness: number;
  money: number;
  trips: number;
  roadsBuilt: number;
  roundabouts: number;
  peakHappiness: number;
  timeLeft: number;
  nickname: string;
}
