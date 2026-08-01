import { amenityLabel, isAmenityTool } from "./catalog";
import {
  BREWERY_COST,
  BRIDGE_COST,
  DOG_PARK_COST,
  MAP_H,
  MAP_W,
  PICKLEBALL_COST,
  ROAD_COST,
  ROUNDABOUT_COST,
  VOLLEYBALL_COST,
  type AmenityTool,
  type BuildTool,
  type DestinationDef,
  type Terrain,
} from "./constants";
import { DESTINATIONS, createBendTerrain } from "./BendMap";
import {
  roadArmCount,
  roundaboutCapacityBonus,
} from "./RoadTiles";

const DIRS: Array<[number, number]> = [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
];

const AMENITY_TERRAIN: AmenityTool[] = [
  "brewery",
  "dog_park",
  "pickleball",
  "volleyball",
];

function isAmenityTerrain(t: Terrain): t is AmenityTool {
  return (AMENITY_TERRAIN as string[]).includes(t);
}

function isDriveable(t: Terrain): boolean {
  return (
    t === "road" ||
    t === "roundabout" ||
    t === "bridge" ||
    t === "destination" ||
    isAmenityTerrain(t)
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
  amenitiesBuilt = 0;
  private amenitySerial = 0;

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
    if (isAmenityTool(tool)) {
      switch (tool) {
        case "brewery":
          return BREWERY_COST;
        case "dog_park":
          return DOG_PARK_COST;
        case "pickleball":
          return PICKLEBALL_COST;
        case "volleyball":
          return VOLLEYBALL_COST;
      }
    }
    if (tool === "bridge") return BRIDGE_COST;
    if (tool === "roundabout") return ROUNDABOUT_COST;
    if (t === "water") return BRIDGE_COST;
    return ROAD_COST;
  }

  canPlace(tool: BuildTool, x: number, y: number): boolean {
    const t = this.get(x, y);
    if (!t) return false;

    if (isAmenityTool(tool)) {
      return t === "grass" || t === "tree";
    }

    if (
      t === "destination" ||
      t === "butte" ||
      t === "roundabout" ||
      isAmenityTerrain(t)
    ) {
      return false;
    }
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

    if (isAmenityTool(tool)) {
      this.amenitySerial += 1;
      const dest: DestinationDef = {
        id: `${tool}-${this.amenitySerial}`,
        name: amenityLabel(tool),
        x,
        y,
        kind: tool,
      };
      this.destinations.push(dest);
      this.terrain[y][x] = tool;
      this.amenitiesBuilt += 1;
      this.money -= cost;
      return true;
    }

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

  countByKind(kind: DestinationDef["kind"]): number {
    return this.destinations.filter((d) => d.kind === kind).length;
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
        if (t === "destination" || isAmenityTerrain(t)) {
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

  /**
   * Prefer straighter routes (normal traffic) — Dijkstra with turn penalties.
   * State is (x,y,incomingDirIndex) so U-turns / zigzags cost more.
   */
  pathBetween(
    ax: number,
    ay: number,
    bx: number,
    by: number,
  ): Array<[number, number]> | null {
    type Node = { x: number; y: number; dir: number; cost: number };
    const dirKey = (x: number, y: number, dir: number) => `${x},${y},${dir}`;
    const best = new Map<string, number>();
    const prev = new Map<string, string | null>();
    const q: Node[] = [{ x: ax, y: ay, dir: -1, cost: 0 }];
    best.set(dirKey(ax, ay, -1), 0);
    prev.set(dirKey(ax, ay, -1), null);

    let goalState: string | null = null;

    while (q.length) {
      q.sort((a, b) => a.cost - b.cost);
      const cur = q.shift()!;
      const ckey = dirKey(cur.x, cur.y, cur.dir);
      if (cur.cost > (best.get(ckey) ?? Infinity)) continue;

      if (cur.x === bx && cur.y === by) {
        goalState = ckey;
        break;
      }

      for (let di = 0; di < DIRS.length; di++) {
        const [dx, dy] = DIRS[di];
        const nx = cur.x + dx;
        const ny = cur.y + dy;
        if (!this.inBounds(nx, ny)) continue;
        if (!isDriveable(this.terrain[ny][nx])) continue;

        let step = 1;
        if (cur.dir !== -1 && cur.dir !== di) {
          // Prefer keeping lane / going straight; U-turn is worst
          const opposite = (cur.dir + 2) % 4;
          step += di === opposite ? 6 : 2.5;
        }
        // Prefer roads; pull traffic through roundabouts; avoid cutting destinations
        const t = this.terrain[ny][nx];
        if (t === "destination" || isAmenityTerrain(t)) step += 0.35;
        if (t === "roundabout") step -= 0.45;

        const ncost = cur.cost + Math.max(0.35, step);
        const nkey = dirKey(nx, ny, di);
        if (ncost >= (best.get(nkey) ?? Infinity)) continue;
        best.set(nkey, ncost);
        prev.set(nkey, ckey);
        q.push({ x: nx, y: ny, dir: di, cost: ncost });
      }
    }

    if (!goalState) return null;

    const path: Array<[number, number]> = [];
    let cur: string | null = goalState;
    let lastCell = "";
    while (cur) {
      const parts = cur.split(",");
      const cx = Number(parts[0]);
      const cy = Number(parts[1]);
      const cell = `${cx},${cy}`;
      if (cell !== lastCell) {
        path.push([cx, cy]);
        lastCell = cell;
      }
      cur = prev.get(cur) ?? null;
    }
    path.reverse();
    return path;
  }

  countRoundaboutsOnPath(path: Array<[number, number]>): number {
    let n = 0;
    for (const [x, y] of path) {
      if (this.terrain[y][x] === "roundabout") n += 1;
    }
    return n;
  }

  /**
   * Road network flow capacity.
   * Roundabouts are the big lever — bonus scales with junction arms (3–4 way >> stub).
   */
  networkCapacity(): number {
    let circleCap = 0;
    for (let y = 0; y < MAP_H; y++) {
      for (let x = 0; x < MAP_W; x++) {
        if (this.terrain[y][x] !== "roundabout") continue;
        circleCap += roundaboutCapacityBonus(roadArmCount(this, x, y));
      }
    }
    return (
      this.roadsBuilt * 0.55 +
      this.bridgesBuilt * 1.0 +
      circleCap +
      this.amenitiesBuilt * 0.35 +
      7
    );
  }
}
