import {
  LOW_SAT_HEART_SECONDS,
  LOW_SAT_THRESHOLD,
  POP_GROWTH_LATE_BONUS,
  POP_GROWTH_PER_SEC,
  RUN_SECONDS,
  SATISFACTION_INCOME_RATE,
  STARTING_HAPPINESS,
  STARTING_HEARTS,
  STARTING_POPULATION,
  type DestinationDef,
  type LifestyleState,
} from "./constants";
import {
  difficultyById,
  type DifficultyConfig,
  type DifficultyId,
} from "./difficulty";
import type { GridModel } from "./GridModel";
import { connectedDemandLoad } from "./trafficDemand";

/**
 * Population, traffic, happiness, hearts, lifestyle, satisfaction income.
 * Roundabouts lower citywide traffic; low satisfaction drains hearts.
 */
export class Simulation {
  population = STARTING_POPULATION;
  happiness = STARTING_HAPPINESS;
  congestion = 0;
  peakHappiness = STARTING_HAPPINESS;
  happinessSum = 0;
  happinessSamples = 0;
  hearts = STARTING_HEARTS;
  heartsLost = 0;
  lowSatSeconds = 0;
  outOfLives = false;
  activeCars = 0;
  /** Cars currently blocked waiting to enter the next cell */
  waitingCars = 0;
  lifestyle: LifestyleState = { gear: 0, dogs: 0 };
  difficulty: DifficultyConfig;
  private elapsed = 0;

  constructor(difficultyId: DifficultyId = "normal") {
    this.difficulty = difficultyById(difficultyId);
  }

  trafficPercent(): number {
    return Math.round(this.congestion * 100);
  }

  trafficLabel(): string {
    const p = this.trafficPercent();
    if (p < 25) return `Traffic ${p}% light`;
    if (p < 50) return `Traffic ${p}% rising`;
    if (p < 75) return `Traffic ${p}% heavy`;
    return `Traffic ${p}% jammed`;
  }

  heartsDisplay(): string {
    const full = "♥".repeat(Math.max(0, this.hearts));
    const empty = "♡".repeat(Math.max(0, STARTING_HEARTS - this.hearts));
    return full + empty;
  }

  tickSecond(grid: GridModel): number {
    this.elapsed += 1;
    const late = this.elapsed > RUN_SECONDS * 0.35;
    const baseGrowth =
      POP_GROWTH_PER_SEC + (late ? POP_GROWTH_LATE_BONUS : 0);
    this.population = Math.floor(
      this.population + baseGrowth * this.difficulty.popGrowthMul,
    );

    this.recomputeHappiness(grid);

    this.happinessSum += this.happiness;
    this.happinessSamples += 1;

    this.tickHearts();

    const happyFactor =
      this.happiness <= 0 ? 0.02 : this.happiness / 100;
    const trafficTax = 1 - this.congestion * 0.45;
    const income =
      this.population *
      happyFactor *
      SATISFACTION_INCOME_RATE *
      this.difficulty.incomeMul *
      Math.max(0.2, trafficTax);

    // Breweries + gear stores pad the budget when the city is livable
    const breweries = grid.countByKind("brewery");
    const gearStores = grid.countByKind("gear_store");
    const gearBoost = Math.min(0.18, gearStores * 0.04);
    const gained = Math.floor(
      income * (1 + Math.min(0.2, breweries * 0.04) + gearBoost),
    );
    grid.money += gained;
    return gained;
  }

  private tickHearts(): void {
    if (this.outOfLives) return;

    if (this.happiness < LOW_SAT_THRESHOLD) {
      this.lowSatSeconds += 1;
      if (this.lowSatSeconds >= LOW_SAT_HEART_SECONDS) {
        this.lowSatSeconds = 0;
        this.hearts = Math.max(0, this.hearts - 1);
        this.heartsLost += 1;
        if (this.hearts <= 0) {
          this.outOfLives = true;
        }
      }
    } else {
      this.lowSatSeconds = Math.max(0, this.lowSatSeconds - 2);
    }
  }

  secondsToHeartLoss(): number | null {
    if (this.happiness >= LOW_SAT_THRESHOLD) return null;
    return Math.max(0, LOW_SAT_HEART_SECONDS - this.lowSatSeconds);
  }

  recomputeHappiness(grid: GridModel): void {
    this.recomputeTraffic(grid);
    this.syncLifestyleFromGrid(grid);

    const pairs = grid.connectedPairs();
    const maxPairs = Math.max(1, grid.maxPossiblePairs());
    const connectedShare = pairs.length / maxPairs;

    const connectedDests = this.countConnectedDests(grid);
    const totalDests = Math.max(1, grid.destinations.length);
    const unconnectedShare = 1 - connectedDests / totalDests;

    const parks = grid.countByKind("dog_park");
    const breweries = grid.countByKind("brewery");
    const pickle = grid.countByKind("pickleball");
    const volley = grid.countByKind("volleyball");
    const gearStores = grid.countByKind("gear_store");
    const amenityBoost =
      parks * 4 +
      breweries * 3.5 +
      pickle * 3 +
      volley * 3 +
      gearStores * 3.2 +
      this.connectedAmenityBonus(grid) * 1.2;

    // Gear stores stack a bit more for trail-town fantasy (capped)
    const lifestyleBoost = Math.min(12, gearStores * 2.5);

    // Structural traffic pressure (demand vs capacity)
    const congestionHit =
      this.congestion * 34 * this.difficulty.congestionHappyMul;

    // Cars stuck waiting at junctions — felt jam hurts more than abstract %
    // ~0 wait → 0; 25% waiting → ~12; 50% → ~28; full pileup → ~45+
    const waitShare =
      this.waitingCars / Math.max(1, this.activeCars);
    const waitHit =
      (waitShare * 42 + Math.min(18, this.waitingCars * 1.4)) *
      this.difficulty.congestionHappyMul;

    let h =
      54 +
      connectedShare * 30 +
      Math.min(24, amenityBoost) +
      lifestyleBoost -
      congestionHit -
      waitHit -
      unconnectedShare * 12;

    this.happiness = Math.round(clamp(0, 100, h));
    if (this.happiness > this.peakHappiness) {
      this.peakHappiness = this.happiness;
    }
  }

  recomputeTraffic(grid: GridModel): void {
    // Weighted pair load; roundabouts on a corridor cut that pair's demand
    const demandLoad = connectedDemandLoad(grid.connectedPairs(), grid);
    const demand =
      (this.population / 6500 +
        this.activeCars * 0.45 +
        demandLoad * 0.09) *
      this.difficulty.trafficDemandMul;
    const capacity = Math.max(
      1,
      grid.networkCapacity() + this.difficulty.capacityBonus,
    );
    const structural = demand / capacity;
    // Actual queues pull Traffic % up even if capacity math looks fine
    const waitShare =
      this.waitingCars / Math.max(1, this.activeCars);
    const waitPressure =
      waitShare * 0.85 + Math.min(0.3, this.waitingCars * 0.035);
    this.congestion = clamp(
      0,
      1,
      Math.max(structural, waitPressure) * 0.55 + structural * 0.45,
    );
  }

  avgHappiness(): number {
    if (this.happinessSamples === 0) return this.happiness;
    return this.happinessSum / this.happinessSamples;
  }

  tripBatchSize(destinationCount = 4, demandLoad = 0): number {
    const fromPop = 1 + Math.floor(this.population / 24_000);
    const fromDests = Math.floor(destinationCount / 5);
    const fromTraffic = this.congestion > 0.45 ? 1 : 0;
    // Busier connected corridors (ODOT-weighted) spawn a few more trips
    const fromDemand = demandLoad >= 4 ? 1 : 0;
    // Cap concurrent spawns; opposing lanes can share cells now
    return Math.min(8, fromPop + fromDests + fromTraffic + fromDemand);
  }

  tripSuccessChance(roundaboutsOnPath: number, pathLen: number): number {
    const flowBoost = Math.min(0.55, roundaboutsOnPath * 0.22);
    const longHaulPenalty = Math.min(0.25, Math.max(0, pathLen - 8) * 0.025);
    return clamp(
      0.15,
      0.95,
      0.88 - this.congestion * 0.68 + flowBoost - longHaulPenalty,
    );
  }

  tripPayoutMultiplier(
    a: DestinationDef,
    b: DestinationDef,
    gearStores = 0,
  ): number {
    let m = 1;
    const kinds = new Set([a.kind, b.kind]);
    // Gear stores boost outdoor / court trips and all landmark hops
    if (
      kinds.has("landmark") ||
      kinds.has("volleyball") ||
      kinds.has("pickleball") ||
      kinds.has("dog_park") ||
      kinds.has("gear_store")
    ) {
      m += gearStores * 0.14;
    }
    return m;
  }

  private syncLifestyleFromGrid(grid: GridModel): void {
    this.lifestyle.gear = grid.countByKind("gear_store");
    this.lifestyle.dogs = grid.countByKind("dog_park");
  }

  carStepMs(roundaboutsOnPath: number): number {
    return Math.max(
      140,
      Math.floor(260 + this.congestion * 180 - roundaboutsOnPath * 48),
    );
  }

  private connectedAmenityBonus(grid: GridModel): number {
    const linked = new Set<string>();
    for (const [a, b] of grid.connectedPairs()) {
      linked.add(a.id);
      linked.add(b.id);
    }
    return grid.destinations.filter(
      (d) => d.kind !== "landmark" && linked.has(d.id),
    ).length;
  }

  private countConnectedDests(grid: GridModel): number {
    const linked = new Set<string>();
    for (const [a, b] of grid.connectedPairs()) {
      linked.add(a.id);
      linked.add(b.id);
    }
    if (linked.size === 0) return 1;
    return linked.size;
  }
}

function clamp(min: number, max: number, v: number): number {
  return Math.max(min, Math.min(max, v));
}
