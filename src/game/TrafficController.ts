import { isIntersection } from "./RoadTiles";
import type { GridModel } from "./GridModel";

/** 0=N, 1=E, 2=S, 3=W */
export type TravelDir = 0 | 1 | 2 | 3;

export function dirFromDelta(dx: number, dy: number): TravelDir {
  if (dx > 0) return 1;
  if (dx < 0) return 3;
  if (dy > 0) return 2;
  return 0;
}

function opposite(dir: TravelDir): TravelDir {
  return ((dir + 2) % 4) as TravelDir;
}

function isOpposite(a: TravelDir, b: TravelDir): boolean {
  return a === opposite(b);
}

function isPerpendicular(a: TravelDir, b: TravelDir): boolean {
  return !isOpposite(a, b) && a !== b;
}

interface Occupant {
  carId: string;
  dir: TravelDir;
}

/**
 * Lane-aware traffic:
 * - Oncoming cars (opposite dirs) share a cell / pass freely
 * - Same-direction cars queue (can't rear-end)
 * - Intersections: wait only for conflicting (crossing / same-approach) traffic
 * - Roundabouts: no cross-traffic wait — only same-lane queueing (flow tool)
 */
export class TrafficController {
  /** key: "x,y" → occupants currently in that cell */
  private cells = new Map<string, Occupant[]>();
  private nextId = 1;

  createCarId(): string {
    return `car-${this.nextId++}`;
  }

  private cellKey(x: number, y: number): string {
    return `${x},${y}`;
  }

  private list(x: number, y: number): Occupant[] {
    const key = this.cellKey(x, y);
    let list = this.cells.get(key);
    if (!list) {
      list = [];
      this.cells.set(key, list);
    }
    return list;
  }

  occupy(x: number, y: number, carId: string, dir: TravelDir): void {
    const list = this.list(x, y);
    const existing = list.find((o) => o.carId === carId);
    if (existing) {
      existing.dir = dir;
    } else {
      list.push({ carId, dir });
    }
  }

  release(x: number, y: number, carId: string): void {
    const key = this.cellKey(x, y);
    const list = this.cells.get(key);
    if (!list) return;
    const next = list.filter((o) => o.carId !== carId);
    if (next.length) this.cells.set(key, next);
    else this.cells.delete(key);
  }

  releaseAll(carId: string): void {
    for (const [key, list] of this.cells) {
      const next = list.filter((o) => o.carId !== carId);
      if (next.length) this.cells.set(key, next);
      else this.cells.delete(key);
    }
  }

  /** Straight road: blocked only by another car going the same way. */
  private laneBlocked(
    x: number,
    y: number,
    carId: string,
    dir: TravelDir,
  ): boolean {
    const list = this.cells.get(this.cellKey(x, y));
    if (!list) return false;
    return list.some((o) => o.carId !== carId && o.dir === dir);
  }

  /**
   * Intersection conflict: oncoming through-traffic is fine;
   * perpendicular or same-direction traffic must wait.
   */
  private intersectionBlocked(
    grid: GridModel,
    x: number,
    y: number,
    carId: string,
    dir: TravelDir,
  ): boolean {
    const cluster: Array<[number, number]> = [
      [x, y],
      [x + 1, y],
      [x - 1, y],
      [x, y + 1],
      [x, y - 1],
    ];

    for (const [cx, cy] of cluster) {
      if (!grid.inBounds(cx, cy)) continue;
      if (!isIntersection(grid, cx, cy) && !(cx === x && cy === y)) continue;
      const list = this.cells.get(this.cellKey(cx, cy));
      if (!list) continue;
      for (const o of list) {
        if (o.carId === carId) continue;
        // Opposite directions can pass through each other
        if (isOpposite(dir, o.dir)) continue;
        // Same way or crossing paths → yield
        if (o.dir === dir || isPerpendicular(dir, o.dir)) return true;
      }
    }
    return false;
  }

  canEnter(
    grid: GridModel,
    carId: string,
    nx: number,
    ny: number,
    dir: TravelDir,
  ): boolean {
    if (this.laneBlocked(nx, ny, carId, dir)) return false;

    // Roundabouts keep circulating — skip perpendicular conflict waits
    if (grid.get(nx, ny) === "roundabout") return true;

    if (isIntersection(grid, nx, ny)) {
      if (this.intersectionBlocked(grid, nx, ny, carId, dir)) return false;
    }

    return true;
  }

  /** Spawn allowed unless another same-direction car is already there. */
  canSpawn(x: number, y: number, carId: string, dir: TravelDir): boolean {
    return !this.laneBlocked(x, y, carId, dir);
  }

  reset(): void {
    this.cells.clear();
    this.nextId = 1;
  }
}
