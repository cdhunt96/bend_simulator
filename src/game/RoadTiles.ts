import type { GridModel } from "./GridModel";
import type { Terrain } from "./constants";

/** N=1, E=2, S=4, W=8 — bitmask for road autotiling. */
export function isRoadLike(t: Terrain | null): boolean {
  if (!t) return false;
  return (
    t === "road" ||
    t === "bridge" ||
    t === "roundabout" ||
    t === "destination" ||
    t === "brewery" ||
    t === "dog_park" ||
    t === "pickleball" ||
    t === "volleyball" ||
    t === "gear_store"
  );
}

export function roadMask(grid: GridModel, x: number, y: number): number {
  let mask = 0;
  if (isRoadLike(grid.get(x, y - 1))) mask |= 1;
  if (isRoadLike(grid.get(x + 1, y))) mask |= 2;
  if (isRoadLike(grid.get(x, y + 1))) mask |= 4;
  if (isRoadLike(grid.get(x - 1, y))) mask |= 8;
  return mask;
}

export function roadTextureKey(grid: GridModel, x: number, y: number): string {
  const t = grid.get(x, y);
  if (t === "roundabout") return "roundabout";
  if (t === "bridge") return "bridge";
  if (t !== "road") return "grass";
  return `road_${roadMask(grid, x, y).toString().padStart(2, "0")}`;
}

/** Count of road-like neighbors (N/E/S/W). */
export function roadArmCount(grid: GridModel, x: number, y: number): number {
  const mask = roadMask(grid, x, y);
  let arms = 0;
  if (mask & 1) arms++;
  if (mask & 2) arms++;
  if (mask & 4) arms++;
  if (mask & 8) arms++;
  return arms;
}

/** True if this cell is an intersection (3+ road arms). */
export function isIntersection(grid: GridModel, x: number, y: number): boolean {
  const t = grid.get(x, y);
  if (t === "roundabout") return true;
  if (t !== "road" && t !== "bridge") return false;
  return roadArmCount(grid, x, y) >= 3;
}

/**
 * Flow capacity from one roundabout — strong on real junctions, weak on stubs.
 * Tuned so a busy 3–4 way clearly moves Traffic %.
 */
export function roundaboutCapacityBonus(arms: number): number {
  if (arms >= 4) return 28;
  if (arms >= 3) return 22;
  if (arms >= 2) return 10;
  return 5;
}

