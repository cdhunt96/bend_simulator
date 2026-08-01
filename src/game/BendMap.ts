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

  // Pilot Butte — NE hill mass
  for (let y = 1; y <= 5; y++) {
    for (let x = 23; x <= 28; x++) {
      if ((x - 25.5) * (x - 25.5) + (y - 3) * (y - 3) <= 12) {
        grid[y][x] = "butte";
      }
    }
  }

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

/** Landmark seeds — named Bend destinations. */
export const DESTINATIONS: DestinationDef[] = [
  {
    id: "downtown",
    name: "Downtown",
    x: 18,
    y: 6,
    kind: "landmark",
    building: "building_a",
  },
  {
    id: "drake-park",
    name: "Drake Park",
    x: 14,
    y: 7,
    kind: "landmark",
    building: "building_b",
  },
  {
    id: "old-mill",
    name: "Old Mill",
    x: 15,
    y: 11,
    kind: "landmark",
    building: "building_c",
  },
  {
    id: "phils-trailhead",
    name: "Phil's Trailhead",
    x: 3,
    y: 12,
    kind: "landmark",
    building: "building_d",
  },
];

export function gradeFor(avgHappiness: number, softFailed: boolean): string {
  if (softFailed) return "F";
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
  softFailed: boolean,
): string {
  if (softFailed) return "Recall Election Incoming";
  if (happiness >= 78 && lifestyle.dogs >= 2 && lifestyle.ipa >= 2)
    return "Livability Legend";
  if (happiness >= 70 && population >= 1200) return "Keep Bend Weird (and Moving)";
  if (lifestyle.ipa >= 4) return "Hoppy Mayor";
  if (lifestyle.dogs >= 3) return "Dog Town Czar";
  if (happiness >= 60 && trips >= 40) return "Almost a Local";
  if (happiness < 30) return "Still Stuck on Greenwood";
  if (population >= 1400 && happiness < 45) return "Growth Without Grease";
  if (trips >= 20) return "River Crossing Apprentice";
  return "Needs a Map";
}
