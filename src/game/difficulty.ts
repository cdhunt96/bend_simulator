export type DifficultyId = "easy" | "normal" | "hard";

export interface DifficultyConfig {
  id: DifficultyId;
  label: string;
  blurb: string;
  /** Multiplier on satisfaction income */
  incomeMul: number;
  /** Multiplier on population growth */
  popGrowthMul: number;
  /** Multiplier on traffic demand */
  trafficDemandMul: number;
  /** Added to network capacity base */
  capacityBonus: number;
  /** Multiplier on congestion→happiness penalty */
  congestionHappyMul: number;
  /** Starting cash bonus */
  moneyBonus: number;
}

export const DIFFICULTIES: DifficultyConfig[] = [
  {
    id: "easy",
    label: "Easy",
    blurb: "Slower growth, larger budget, kinder traffic",
    incomeMul: 1.35,
    popGrowthMul: 0.75,
    trafficDemandMul: 0.75,
    capacityBonus: 4,
    congestionHappyMul: 0.75,
    moneyBonus: 160,
  },
  {
    id: "normal",
    label: "Normal",
    blurb: "Balanced",
    incomeMul: 1,
    popGrowthMul: 1,
    trafficDemandMul: 1,
    capacityBonus: 2,
    congestionHappyMul: 1,
    moneyBonus: 40,
  },
  {
    id: "hard",
    label: "Hard",
    blurb: "Fast growth, tight cash, brutal traffic",
    incomeMul: 0.75,
    popGrowthMul: 1.25,
    trafficDemandMul: 1.2,
    capacityBonus: 0,
    congestionHappyMul: 1.15,
    moneyBonus: -40,
  },
];

export function difficultyById(id: DifficultyId): DifficultyConfig {
  return DIFFICULTIES.find((d) => d.id === id) ?? DIFFICULTIES[1];
}
