import {
  BRIDGE_COST,
  MAP_H,
  MAP_W,
  ROAD_COST,
  ROUNDABOUT_COST,
  type BuildTool,
  type DestinationDef,
  type Terrain,
} from "./constants";
import { DESTINATIONS, createBendTerrain } from "./BendMap";

const DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

function isDriveable(t: Terrain): boolean {
  return (
    t === "road" ||
    t === "roundabout" ||
    t === "bridge" ||
    t === "destination"
  );
}

export class GridModel {
  terrain: Terrain[][];
  destinations: DestinationDef[];
  money: number;
  roundabouts = 0;
  roadsBuilt = 0;
  bridgesBuilt = 0;
  trips = 0;

  constructor(startingMoney: number) {
    this.terrain = createBendTerrain();
    this.destinations = DESTINATIONS.map((d) => ({ ...d }));
    this.money = startingMoney;

    for (const d of this.destinations) {
      this.terrain[d.y][d.x] = "destination";
    }
  }

  inBounds(x: number, y: number): boolean {
    return x >= 0 && y >= 0 && x < MAP_W && y < MAP_H;
  }

  get(x: number, y: number): Terrain | null {
    if (!this.inBounds(x, y)) return null;
    return this.terrain[y][x];
  }

  costFor(tool: BuildTool, x: number, y: number): number {
    const t = this.get(x, y);
    if (!t) return Infinity;
    if (tool === "bridge") return BRIDGE_COST;
    if (tool === "roundabout") return ROUNDABOUT_COST;
    if (t === "water") return BRIDGE_COST;
    return ROAD_COST;
  }

  canPlace(tool: BuildTool, x: number, y: number): boolean {
    const t = this.get(x, y);
    if (!t) return false;
    if (t === "destination" || t === "butte" || t === "roundabout") return false;
    if (t === "road" || t === "bridge") {
      return tool === "roundabout";
    }
    if (t === "water") {
      return tool === "bridge" || tool === "road";
    }
    if (t === "grass" || t === "tree") {
      return tool === "road" || tool === "roundabout";
    }
    return false;
  }

  place(tool: BuildTool, x: number, y: number): boolean {
    if (!this.canPlace(tool, x, y)) return false;
    const cost = this.costFor(tool, x, y);
    if (this.money < cost) return false;

    const current = this.terrain[y][x];
    let next: Terrain;

    if (tool === "roundabout") {
      next = "roundabout";
      this.roundabouts += 1;
    } else if (tool === "bridge" || current === "water") {
      next = "bridge";
      this.roadsBuilt += 1;
      this.bridgesBuilt += 1;
    } else {
      next = "road";
      this.roadsBuilt += 1;
    }

    this.money -= cost;
    this.terrain[y][x] = next;
    return true;
  }

  /** BFS: destinations reachable from `from` via driveable tiles. */
  reachableFrom(from: DestinationDef): DestinationDef[] {
    const seen = new Set<string>([`${from.x},${from.y}`]);
    const q: Array<[number, number]> = [[from.x, from.y]];
    const found: DestinationDef[] = [];

    while (q.length) {
      const [x, y] = q.shift()!;
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        const key = `${nx},${ny}`;
        if (seen.has(key) || !this.inBounds(nx, ny)) continue;
        const t = this.terrain[ny][nx];
        if (!isDriveable(t)) continue;
        seen.add(key);
        if (t === "destination") {
          const dest = this.destinations.find((d) => d.x === nx && d.y === ny);
          if (dest && dest.id !== from.id) found.push(dest);
        }
        q.push([nx, ny]);
      }
    }
    return found;
  }

  connectedPairs(): Array<[DestinationDef, DestinationDef]> {
    const pairs: Array<[DestinationDef, DestinationDef]> = [];
    const seen = new Set<string>();
    for (const a of this.destinations) {
      for (const b of this.reachableFrom(a)) {
        const key = [a.id, b.id].sort().join("|");
        if (seen.has(key)) continue;
        seen.add(key);
        pairs.push([a, b]);
      }
    }
    return pairs;
  }

  maxPossiblePairs(): number {
    const n = this.destinations.length;
    return (n * (n - 1)) / 2;
  }

  /** Shortest driveable path between two points (for vehicle juice). */
  pathBetween(
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): Array<[number, number]> | null {
    const start = `${ax},${ay}`;
    const goal = `${bx},${by}`;
    const seen = new Set<string>([start]);
    const q: Array<[number, number]> = [[ax, ay]];
    const prev = new Map<string, string | null>([[start, null]]);

    while (q.length) {
      const [x, y] = q.shift()!;
      const key = `${x},${y}`;
      if (key === goal) {
        const path: Array<[number, number]> = [];
        let cur: string | null = goal;
        while (cur) {
          const [cx, cy] = cur.split(",").map(Number) as [number, number];
          path.push([cx, cy]);
          cur = prev.get(cur) ?? null;
        }
        path.reverse();
        return path;
      }
      for (const [dx, dy] of DIRS) {
        const nx = x + dx;
        const ny = y + dy;
        const nkey = `${nx},${ny}`;
        if (seen.has(nkey) || !this.inBounds(nx, ny)) continue;
        if (!isDriveable(this.terrain[ny][nx])) continue;
        seen.add(nkey);
        prev.set(nkey, key);
        q.push([nx, ny]);
      }
    }
    return null;
  }

  countRoundaboutsOnPath(path: Array<[number, number]>): number {
    let n = 0;
    for (const [x, y] of path) {
      if (this.terrain[y][x] === "roundabout") n += 1;
    }
    return n;
  }

  /** Network capacity — roundabouts are premium flow capacity. */
  networkCapacity(): number {
    return (
      this.roadsBuilt +
      this.bridgesBuilt * 2 +
      this.roundabouts * 5 +
      4 // base so early game isn't instantly crushed
    );
  }
}
