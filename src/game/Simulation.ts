import {
  POP_GROWTH_LATE_BONUS,
  POP_GROWTH_PER_SEC,
  RUN_SECONDS,
  SATISFACTION_INCOME_RATE,
  STARTING_POPULATION,
} from "./constants";
import type { GridModel } from "./GridModel";

/**
 * M1 stub: population growth, congestion, happiness, satisfaction income.
 * Roundabouts raise network capacity (flow tool) — they are not the score.
 */
export class Simulation {
  population = STARTING_POPULATION;
  happiness = 55;
  congestion = 0;
  peakHappiness = 0;
  private elapsed = 0;

  tickSecond(grid: GridModel): number {
    this.elapsed += 1;
    const late = this.elapsed > RUN_SECONDS * 0.45;
    const growth =
      POP_GROWTH_PER_SEC + (late ? POP_GROWTH_LATE_BONUS : 0);
    this.population = Math.floor(this.population + growth);

    this.recomputeHappiness(grid);

    const income = Math.floor(
      this.population * (this.happiness / 100) * SATISFACTION_INCOME_RATE,
    );
    grid.money += income;
    return income;
  }

  recomputeHappiness(grid: GridModel): void {
    const pairs = grid.connectedPairs();
    const maxPairs = Math.max(1, grid.maxPossiblePairs());
    const connectedShare = pairs.length / maxPairs;

    // Demand scales with population; early game should feel calm.
    const demand = this.population / 110;
    const capacity = grid.networkCapacity();
    this.congestion = clamp(0, 1, demand / Math.max(1, capacity) - 0.4);

    const connectedDests = this.countConnectedDests(grid);
    const isolated = Math.max(0, grid.destinations.length - Math.max(1, connectedDests));

    let h =
      52 +
      connectedShare * 38 +
      Math.min(12, grid.roundabouts * 2.5) -
      this.congestion * 48 -
      isolated * 2.5;

    this.happiness = Math.round(clamp(0, 100, h));
    if (this.happiness > this.peakHappiness) {
      this.peakHappiness = this.happiness;
    }
  }

  /** How many trips to attempt this pulse — scales with population. */
  tripBatchSize(): number {
    return Math.min(5, 1 + Math.floor(this.population / 350));
  }

  /**
   * Chance a trip succeeds. Congestion lowers success; roundabouts on the
   * path improve local flow (wait down).
   */
  tripSuccessChance(roundaboutsOnPath: number, pathLen: number): number {
    const flowBoost = Math.min(0.35, roundaboutsOnPath * 0.12);
    const longHaulPenalty = Math.min(0.2, Math.max(0, pathLen - 10) * 0.02);
    return clamp(
      0.2,
      0.98,
      0.9 - this.congestion * 0.55 + flowBoost - longHaulPenalty,
    );
  }

  private countConnectedDests(grid: GridModel): number {
    const linked = new Set<string>();
    for (const [a, b] of grid.connectedPairs()) {
      linked.add(a.id);
      linked.add(b.id);
    }
    // A lone destination with stub roads still "counts" as present
    if (linked.size === 0) return 1;
    return linked.size;
  }
}

function clamp(min: number, max: number, v: number): number {
  return Math.max(min, Math.min(max, v));
}
