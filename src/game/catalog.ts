import {
  BREWERY_COST,
  BRIDGE_COST,
  DOG_COST,
  DOG_PARK_COST,
  GEAR_COST,
  PICKLEBALL_COST,
  ROAD_COST,
  ROUNDABOUT_COST,
  VOLLEYBALL_COST,
  type AmenityTool,
  type BuildTool,
  type LifestyleItem,
  type TransportTool,
} from "./constants";

export interface ToolInfo {
  id: BuildTool;
  label: string;
  key: string;
  cost: number;
  category: "transport" | "civic";
  hint: string;
}

export interface LifestyleInfo {
  id: LifestyleItem;
  label: string;
  key: string;
  cost: number;
  hint: string;
}

export const TRANSPORT_TOOLS: ToolInfo[] = [
  {
    id: "road",
    label: "Road",
    key: "1",
    cost: ROAD_COST,
    category: "transport",
    hint: "Connect the city",
  },
  {
    id: "roundabout",
    label: "Roundabout",
    key: "2",
    cost: ROUNDABOUT_COST,
    category: "transport",
    hint: "Best on 3–4 way junctions",
  },
  {
    id: "bridge",
    label: "Bridge",
    key: "3",
    cost: BRIDGE_COST,
    category: "transport",
    hint: "Cross the Deschutes",
  },
];

export const AMENITY_TOOLS: ToolInfo[] = [
  {
    id: "brewery",
    label: "Brewery",
    key: "4",
    cost: BREWERY_COST,
    category: "civic",
    hint: "Happiness + trips",
  },
  {
    id: "dog_park",
    label: "Dog Park",
    key: "5",
    cost: DOG_PARK_COST,
    category: "civic",
    hint: "Parks for pups",
  },
  {
    id: "pickleball",
    label: "Pickleball Court",
    key: "6",
    cost: PICKLEBALL_COST,
    category: "civic",
    hint: "Peak Bend amenity",
  },
  {
    id: "volleyball",
    label: "Volleyball Court",
    key: "7",
    cost: VOLLEYBALL_COST,
    category: "civic",
    hint: "River vibes",
  },
];

export const ALL_BUILD_TOOLS: ToolInfo[] = [
  ...TRANSPORT_TOOLS,
  ...AMENITY_TOOLS,
];

export const LIFESTYLE_ITEMS: LifestyleInfo[] = [
  {
    id: "gear",
    label: "Gear Store",
    key: "8",
    cost: GEAR_COST,
    hint: "Trail trips happier",
  },
  {
    id: "dog",
    label: "Dog Shelter",
    key: "9",
    cost: DOG_COST,
    hint: "Park demand + pups",
  },
];

export function isAmenityTool(tool: BuildTool): tool is AmenityTool {
  return (
    tool === "brewery" ||
    tool === "dog_park" ||
    tool === "pickleball" ||
    tool === "volleyball"
  );
}

export function isTransportTool(tool: BuildTool): tool is TransportTool {
  return tool === "road" || tool === "roundabout" || tool === "bridge";
}

export function amenityLabel(tool: AmenityTool): string {
  switch (tool) {
    case "brewery":
      return "Brewery";
    case "dog_park":
      return "Dog Park";
    case "pickleball":
      return "Pickleball Court";
    case "volleyball":
      return "Volleyball Court";
  }
}
