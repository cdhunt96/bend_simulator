import type { DestinationDef, DestKind } from "./constants";
import type { GridModel } from "./GridModel";

/**
 * Relative trip gravity inspired by ODOT 2024 AADT patterns:
 * US 97 Parkway peak ~57k, mid-Parkway ~40k, 3rd St ~13–22k, Century Dr ~1.5–4k.
 * Not GIS-accurate — relative weights for the authored landmark map.
 */
export const LANDMARK_DEMAND: Record<string, number> = {
  downtown: 1.0,
  "old-mill": 0.95,
  "box-factory": 0.9,
  "drake-park": 0.75,
  amphitheater: 0.7,
  "pilot-butte": 0.55,
  "nw-crossing": 0.5,
  pavilion: 0.45,
  "pine-nursery": 0.45,
  "riley-ranch": 0.35,
  "phils-trailhead": 0.3,
  "shevlin-park": 0.25,
  "high-desert-museum": 0.2,
  "mt-bachelor": 0.15,
};

const KIND_DEMAND: Record<DestKind, number> = {
  landmark: 0.4,
  brewery: 0.55,
  dog_park: 0.4,
  pickleball: 0.35,
  volleyball: 0.35,
  gear_store: 0.5,
};

/** Central band ≈ Parkway / 3rd St intensity on the authored map. */
function inCoreCorridor(d: DestinationDef): boolean {
  return d.x >= 14 && d.x <= 22 && d.y >= 4 && d.y <= 12;
}

export function destinationDemand(d: DestinationDef): number {
  if (d.kind === "landmark") {
    return LANDMARK_DEMAND[d.id] ?? KIND_DEMAND.landmark;
  }
  return KIND_DEMAND[d.kind];
}

/** Pair gravity: busy ends + cross-town through-traffic + core-core boost. */
export function pairDemand(a: DestinationDef, b: DestinationDef): number {
  const base = Math.sqrt(destinationDemand(a) * destinationDemand(b));
  const crossTown =
    (a.x <= 8 && b.x >= 16) || (b.x <= 8 && a.x >= 16) ? 1.35 : 1;
  const coreBoost = inCoreCorridor(a) && inCoreCorridor(b) ? 1.25 : 1;
  return base * crossTown * coreBoost;
}

/**
 * Sum of connected pair weights — denser central networks load traffic more.
 * Roundabouts on a pair's path cut that corridor's demand (handled junctions).
 */
export function connectedDemandLoad(
  pairs: Array<[DestinationDef, DestinationDef]>,
  grid?: GridModel,
): number {
  let sum = 0;
  for (const [a, b] of pairs) {
    let d = pairDemand(a, b);
    if (grid) {
      const path = grid.pathBetween(a.x, a.y, b.x, b.y);
      if (path && path.length >= 2) {
        const circles = grid.countRoundaboutsOnPath(path);
        if (circles > 0) {
          d *= Math.max(0.32, 1 - circles * 0.24);
        }
      }
    }
    sum += d;
  }
  return sum;
}

/** Player-facing note after placing a circle. */
export function roundaboutFeedbackMessage(
  arms: number,
  trafficBefore: number,
  trafficAfter: number,
  capacityBonus: number,
): string {
  const drop = Math.max(0, trafficBefore - trafficAfter);
  const junction =
    arms >= 4 ? "4-way" : arms === 3 ? "3-way" : arms === 2 ? "2-arm" : "stub";

  if (drop >= 3) {
    return `Roundabout on ${junction} — traffic ${trafficBefore}% → ${trafficAfter}% (−${drop})`;
  }
  if (arms >= 3) {
    return `${junction} circle (+${capacityBonus} flow). Traffic ${trafficAfter}% — keep them on busy junctions`;
  }
  return `Low impact (${junction}). Best on 3–4 way junctions. Traffic ${trafficAfter}%`;
}

/** Weighted sample without replacement (busy corridors trip more often). */
export function pickWeightedPairs(
  pairs: Array<[DestinationDef, DestinationDef]>,
  count: number,
  rng: () => number = Math.random,
): Array<[DestinationDef, DestinationDef]> {
  if (count <= 0 || pairs.length === 0) return [];
  const pool = pairs.map((p) => ({ p, w: Math.max(0.05, pairDemand(p[0], p[1])) }));
  const picked: Array<[DestinationDef, DestinationDef]> = [];
  const n = Math.min(count, pool.length);

  for (let i = 0; i < n; i++) {
    let total = 0;
    for (const item of pool) total += item.w;
    let r = rng() * total;
    let idx = pool.length - 1;
    for (let j = 0; j < pool.length; j++) {
      r -= pool[j].w;
      if (r <= 0) {
        idx = j;
        break;
      }
    }
    picked.push(pool[idx].p);
    pool.splice(idx, 1);
  }
  return picked;
}
