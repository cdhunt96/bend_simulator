import {
  MAP_H,
  MAP_W,
  type DestinationDef,
  type LifestyleState,
  type Terrain,
} from "./constants";

/**
 * Authored Bend tilemap inspired by assets/map/reference-bend-landmarks.png.
 * Relative layout only — not GIS-accurate, not the reference art.
 */
export function createBendTerrain(): Terrain[][] {
  const grid: Terrain[][] = Array.from({ length: MAP_H }, () =>
    Array.from({ length: MAP_W }, () => "grass" as Terrain),
  );

  // Deschutes River — vertical corridor with a bend near mid-map
  for (let y = 0; y < MAP_H; y++) {
    let x = 11;
    if (y >= 5 && y <= 9) x = 12;
    if (y >= 10) x = 11;
    grid[y][x] = "water";
    grid[y][x + 1] = "water";
  }

  // Tumalo Creek hint — NW branch
  for (let i = 0; i < 4; i++) {
    const x = 8 - i;
    const y = 1 + Math.floor(i / 2);
    if (grid[y]?.[x] === "grass") grid[y][x] = "water";
  }

  // Note: no orange Pilot Butte hill mass — landmark seed only (real Bend trailhead).

  const trees: Array<[number, number]> = [
    [1, 3],
    [2, 6],
    [4, 2],
    [5, 13],
    [6, 9],
    [7, 14],
    [8, 5],
    [16, 3],
    [19, 14],
    [21, 12],
    [27, 9],
    [28, 12],
    [2, 10],
    [20, 3],
    [24, 2],
    [25, 3],
    [27, 2],
  ];
  for (const [x, y] of trees) {
    if (grid[y]?.[x] === "grass") grid[y][x] = "tree";
  }

  return grid;
}

/**
 * Static Bend road network — arterials + river bridges connecting landmarks.
 * Player upgrades flow with roundabouts instead of laying asphalt.
 */
export function seedBendRoadNetwork(terrain: Terrain[][]): {
  roads: number;
  bridges: number;
} {
  let roads = 0;
  let bridges = 0;

  const set = (x: number, y: number): void => {
    if (y < 0 || y >= MAP_H || x < 0 || x >= MAP_W) return;
    const t = terrain[y][x];
    if (t === "water") {
      terrain[y][x] = "bridge";
      bridges += 1;
    } else if (t === "grass" || t === "tree") {
      terrain[y][x] = "road";
      roads += 1;
    }
  };

  const hLine = (y: number, x0: number, x1: number): void => {
    const a = Math.min(x0, x1);
    const b = Math.max(x0, x1);
    for (let x = a; x <= b; x++) set(x, y);
  };

  const vLine = (x: number, y0: number, y1: number): void => {
    const a = Math.min(y0, y1);
    const b = Math.max(y0, y1);
    for (let y = a; y <= b; y++) set(x, y);
  };

  // West N–S spine (Century / trails side)
  vLine(4, 1, 14);
  // East Parkway corridor
  vLine(18, 1, 13);
  // Secondary east arterial (3rd St vibe)
  vLine(16, 4, 12);

  // East–west corridors with Deschutes bridges
  hLine(2, 2, 21); // north — Shevlin / Riley / Pine Nursery
  hLine(7, 4, 22); // mid — Pavilion / Amphitheater / Drake / Pilot Butte
  hLine(11, 3, 26); // south — Phil's / Old Mill / Museum

  // Landmark spurs
  vLine(2, 1, 2); // Shevlin Park
  hLine(4, 4, 4); // NW Crossing (on west spine)
  vLine(5, 7, 7); // Pavilion
  vLine(3, 11, 11); // Phil's Trail
  hLine(14, 1, 4); // Mt. Bachelor
  vLine(10, 7, 8); // Amphitheater
  vLine(14, 1, 2); // Riley Ranch
  // Drake Park sits on mid corridor (14,7)
  // Downtown on Parkway (18,5)
  hLine(8, 16, 18); // Box Factory
  vLine(17, 8, 8);
  vLine(15, 11, 11); // Old Mill
  hLine(6, 18, 22); // Pilot Butte trailhead
  vLine(22, 6, 6);
  vLine(21, 1, 2); // Pine Nursery
  hLine(13, 18, 26); // Museum connector
  vLine(26, 11, 13); // High Desert Museum

  // Downtown ↔ Old Mill diagonal-ish connectors
  hLine(5, 16, 18);
  vLine(16, 5, 8);

  return { roads, bridges };
}

/**
 * Landmark seeds from the Bend reference map — residents trip between these.
 * Positions are relative to the river spine (west = trails, east = town/butte).
 */
export const DESTINATIONS: DestinationDef[] = [
  // Northwest / west outdoors
  {
    id: "shevlin-park",
    name: "Shevlin Park",
    x: 2,
    y: 1,
    kind: "landmark",
    building: "lm_shevlin",
  },
  {
    id: "nw-crossing",
    name: "NW Crossing",
    x: 4,
    y: 4,
    kind: "landmark",
    building: "lm_nw_crossing",
  },
  {
    id: "pavilion",
    name: "Pavilion",
    x: 5,
    y: 7,
    kind: "landmark",
    building: "lm_pavilion",
  },
  {
    id: "phils-trailhead",
    name: "Phil's Trail",
    x: 3,
    y: 11,
    kind: "landmark",
    building: "lm_phils",
  },
  {
    id: "mt-bachelor",
    name: "Mt. Bachelor",
    x: 1,
    y: 14,
    kind: "landmark",
    building: "lm_bachelor",
  },

  // River corridor
  {
    id: "riley-ranch",
    name: "Riley Ranch",
    x: 14,
    y: 1,
    kind: "landmark",
    building: "lm_riley",
  },
  {
    id: "amphitheater",
    name: "Amphitheater",
    x: 10,
    y: 8,
    kind: "landmark",
    building: "lm_amphitheater",
  },
  {
    id: "drake-park",
    name: "Drake Park",
    x: 14,
    y: 7,
    kind: "landmark",
    building: "lm_drake",
  },
  {
    id: "old-mill",
    name: "Old Mill",
    x: 15,
    y: 11,
    kind: "landmark",
    building: "lm_old_mill",
  },

  // East town / butte
  {
    id: "pine-nursery",
    name: "Pine Nursery",
    x: 21,
    y: 1,
    kind: "landmark",
    building: "lm_pine_nursery",
  },
  {
    id: "pilot-butte",
    name: "Pilot Butte",
    x: 22,
    y: 6,
    kind: "landmark",
    building: "lm_pilot_butte",
  },
  {
    id: "downtown",
    name: "Downtown",
    x: 18,
    y: 5,
    kind: "landmark",
    building: "lm_downtown",
  },
  {
    id: "box-factory",
    name: "Box Factory",
    x: 17,
    y: 8,
    kind: "landmark",
    building: "lm_box_factory",
  },
  {
    id: "high-desert-museum",
    name: "HD Museum",
    x: 26,
    y: 13,
    kind: "landmark",
    building: "lm_museum",
  },
];

export function gradeFor(avgHappiness: number, outOfLives: boolean): string {
  if (outOfLives) return "F";
  if (avgHappiness >= 80) return "A";
  if (avgHappiness >= 68) return "B";
  if (avgHappiness >= 55) return "C";
  if (avgHappiness >= 40) return "D";
  return "F";
}

export function nicknameFor(
  happiness: number,
  population: number,
  trips: number,
  lifestyle: LifestyleState,
  outOfLives: boolean,
): string {
  if (outOfLives) return "Out of Hearts — Pack It In";
  if (happiness >= 78 && lifestyle.dogs >= 2 && lifestyle.gear >= 2)
    return "Livability Legend";
  if (happiness >= 70 && population >= 120_000)
    return "Keep Bend Weird (and Moving)";
  if (lifestyle.gear >= 4) return "Trail Town Mayor";
  if (lifestyle.dogs >= 3) return "Dog Town Czar";
  if (happiness >= 60 && trips >= 40) return "Almost a Local";
  if (happiness < 30) return "Still Stuck on Greenwood";
  if (population >= 140_000 && happiness < 45) return "Growth Without Grease";
  if (trips >= 20) return "River Crossing Apprentice";
  return "Needs a Map";
}
