import {
  MAP_H,
  MAP_W,
  type DestinationDef,
  type Terrain,
} from "./constants";

/**
 * Authored Bend tilemap inspired by assets/map/reference-bend-landmarks.png.
 * Relative layout only — not GIS-accurate, not the reference art.
 *
 * Spine: Deschutes River N–S with a center bend (Drake Park).
 * West: trails / Phil's. East: Downtown + Pilot Butte.
 */
export function createBendTerrain(): Terrain[][] {
  const grid: Terrain[][] = Array.from({ length: MAP_H }, () =>
    Array.from({ length: MAP_W }, () => "grass" as Terrain),
  );

  // Deschutes River — vertical corridor with a bend near mid-map
  for (let y = 0; y < MAP_H; y++) {
    let x = 11;
    if (y >= 5 && y <= 9) x = 12; // bend toward Drake Park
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

  // Pilot Butte — NE hill mass
  for (let y = 1; y <= 5; y++) {
    for (let x = 23; x <= 28; x++) {
      if ((x - 25.5) * (x - 25.5) + (y - 3) * (y - 3) <= 12) {
        grid[y][x] = "butte";
      }
    }
  }

  // West / trail pines denser; a few east scatter
  const trees: Array<[number, number]> = [
    [1, 2],
    [2, 5],
    [3, 9],
    [4, 3],
    [5, 12],
    [6, 7],
    [7, 14],
    [8, 11],
    [16, 1],
    [18, 13],
    [21, 14],
    [27, 10],
    [28, 13],
    [2, 14],
    [19, 3],
  ];
  for (const [x, y] of trees) {
    if (grid[y]?.[x] === "grass") grid[y][x] = "tree";
  }

  return grid;
}

/** M1 landmark seeds — named Bend destinations. */
export const DESTINATIONS: DestinationDef[] = [
  {
    id: "downtown",
    name: "Downtown",
    x: 18,
    y: 6,
    building: "building_a",
  },
  {
    id: "drake-park",
    name: "Drake Park",
    x: 14,
    y: 7,
    building: "building_b",
  },
  {
    id: "old-mill",
    name: "Old Mill",
    x: 15,
    y: 11,
    building: "building_c",
  },
  {
    id: "phils-trailhead",
    name: "Phil's Trailhead",
    x: 3,
    y: 12,
    building: "building_d",
  },
];

export function nicknameFor(
  happiness: number,
  population: number,
  trips: number,
): string {
  if (happiness >= 75 && population >= 900) return "Livability Legend";
  if (happiness >= 65) return "Keep Bend Weird (and Moving)";
  if (happiness >= 50 && trips >= 25) return "Almost a Local";
  if (happiness < 30) return "Still Stuck on Greenwood";
  if (population >= 1000 && happiness < 45) return "Growth Without Grease";
  if (trips >= 15) return "River Crossing Apprentice";
  return "Needs a Map";
}
