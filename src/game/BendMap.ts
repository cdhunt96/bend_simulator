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

  // Pilot Butte — NE hill mass (destination sits at the trailhead south of it)
  for (let y = 1; y <= 4; y++) {
    for (let x = 24; x <= 28; x++) {
      if ((x - 26) * (x - 26) + (y - 2.5) * (y - 2.5) <= 9) {
        grid[y][x] = "butte";
      }
    }
  }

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
  ];
  for (const [x, y] of trees) {
    if (grid[y]?.[x] === "grass") grid[y][x] = "tree";
  }

  return grid;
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
  if (happiness >= 70 && population >= 1200) return "Keep Bend Weird (and Moving)";
  if (lifestyle.gear >= 4) return "Trail Town Mayor";
  if (lifestyle.dogs >= 3) return "Dog Town Czar";
  if (happiness >= 60 && trips >= 40) return "Almost a Local";
  if (happiness < 30) return "Still Stuck on Greenwood";
  if (population >= 1400 && happiness < 45) return "Growth Without Grease";
  if (trips >= 20) return "River Crossing Apprentice";
  return "Needs a Map";
}
