import Phaser from "phaser";
import { nicknameFor } from "../game/BendMap";
import {
  MAP_H,
  MAP_W,
  RUN_SECONDS,
  SCALE,
  STARTING_MONEY,
  TILE,
  TRIP_INTERVAL_MS,
  TRIP_PAYOUT,
  type BuildTool,
  type RunResult,
  type Terrain,
} from "../game/constants";
import { GridModel } from "../game/GridModel";
import { Simulation } from "../game/Simulation";

export class PlayScene extends Phaser.Scene {
  grid!: GridModel;
  sim!: Simulation;
  private tool: BuildTool = "road";
  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private overlaySprites: Array<Phaser.GameObjects.Image | null>[] = [];
  private destLabels: Phaser.GameObjects.Text[] = [];
  private hudMoney!: Phaser.GameObjects.Text;
  private hudPop!: Phaser.GameObjects.Text;
  private hudHappy!: Phaser.GameObjects.Text;
  private hudTraffic!: Phaser.GameObjects.Text;
  private hudTimer!: Phaser.GameObjects.Text;
  private hudTool!: Phaser.GameObjects.Text;
  private hover!: Phaser.GameObjects.Rectangle;
  private costLabel!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private secondsLeft = RUN_SECONDS;
  private painting = false;
  private ended = false;
  private worldRoot!: Phaser.GameObjects.Container;
  private readonly cell = TILE * SCALE;

  constructor() {
    super("Play");
  }

  create(): void {
    this.ended = false;
    this.secondsLeft = RUN_SECONDS;
    this.tool = "road";
    this.grid = new GridModel(STARTING_MONEY);
    this.sim = new Simulation();
    this.destLabels = [];
    this.tileSprites = [];
    this.overlaySprites = [];

    this.input.removeAllListeners();
    this.input.keyboard?.removeAllListeners();

    const worldW = MAP_W * this.cell;
    this.cameras.main.setBackgroundColor(0x1a2330);
    this.worldRoot = this.add.container(
      Math.max(8, (this.scale.width - worldW) / 2),
      56,
    );

    this.buildTileLayer();
    this.drawDestinations();
    this.seedStarterRoads();
    this.sim.recomputeHappiness(this.grid);

    this.hover = this.add
      .rectangle(0, 0, this.cell, this.cell, 0xffffff, 0.25)
      .setOrigin(0)
      .setVisible(false);
    this.worldRoot.add(this.hover);

    this.costLabel = this.add
      .text(0, 0, "", {
        fontFamily: "monospace",
        fontSize: "11px",
        color: "#ffffff",
        backgroundColor: "#000000aa",
        padding: { x: 3, y: 1 },
      })
      .setDepth(50)
      .setVisible(false);

    this.buildHud();
    this.bindInput();

    this.time.addEvent({
      delay: 1000,
      loop: true,
      callback: () => this.tickSecond(),
    });

    this.time.addEvent({
      delay: TRIP_INTERVAL_MS,
      loop: true,
      callback: () => this.resolveTrips(),
    });

    this.showToast("Connect landmarks — keep people happy as Bend grows");
  }

  /** Free starter tiles from Downtown so roads are obvious immediately. */
  private seedStarterRoads(): void {
    const downtown = this.grid.destinations.find((d) => d.id === "downtown");
    if (!downtown) return;
    const seeds: Array<[number, number]> = [
      [downtown.x - 1, downtown.y],
      [downtown.x - 2, downtown.y],
      [downtown.x - 3, downtown.y],
    ];
    for (const [x, y] of seeds) {
      if (!this.grid.inBounds(x, y)) continue;
      const t = this.grid.terrain[y][x];
      if (t !== "grass" && t !== "tree") continue;
      this.grid.terrain[y][x] = "road";
      this.grid.roadsBuilt += 1;
      this.redrawTile(x, y);
    }
  }

  private baseTexture(terrain: Terrain): string {
    if (terrain === "water") return "water";
    if (terrain === "butte") return "butte";
    if (terrain === "road") return "road";
    if (terrain === "roundabout") return "roundabout";
    if (terrain === "bridge") return "bridge";
    return "grass";
  }

  private overlayTexture(terrain: Terrain, x: number, y: number): string | null {
    if (terrain === "tree") return "tree";
    if (terrain === "destination") {
      const dest = this.grid.destinations.find((d) => d.x === x && d.y === y);
      return dest?.building ?? "building_a";
    }
    return null;
  }

  private buildTileLayer(): void {
    this.tileSprites = [];
    this.overlaySprites = [];
    for (let y = 0; y < MAP_H; y++) {
      const row: Phaser.GameObjects.Image[] = [];
      const overlays: Array<Phaser.GameObjects.Image | null> = [];
      for (let x = 0; x < MAP_W; x++) {
        const terrain = this.grid.terrain[y][x];
        const img = this.add
          .image(x * this.cell, y * this.cell, this.baseTexture(terrain))
          .setOrigin(0)
          .setScale(SCALE);
        this.worldRoot.add(img);
        row.push(img);

        const overKey = this.overlayTexture(terrain, x, y);
        if (overKey) {
          const over = this.add
            .image(x * this.cell, y * this.cell, overKey)
            .setOrigin(0)
            .setScale(SCALE);
          this.worldRoot.add(over);
          overlays.push(over);
        } else {
          overlays.push(null);
        }
      }
      this.tileSprites.push(row);
      this.overlaySprites.push(overlays);
    }
  }

  private drawDestinations(): void {
    for (const d of this.grid.destinations) {
      const label = this.add
        .text(d.x * this.cell + this.cell / 2, d.y * this.cell - 2, d.name, {
          fontFamily: "monospace",
          fontSize: "10px",
          color: "#fff8e7",
          backgroundColor: "#1a2330cc",
          padding: { x: 3, y: 1 },
        })
        .setOrigin(0.5, 1);
      this.worldRoot.add(label);
      this.destLabels.push(label);
    }
  }

  private buildHud(): void {
    const style = {
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#e8f0e8",
    } as const;

    this.add.rectangle(0, 0, this.scale.width, 48, 0x101820, 0.95).setOrigin(0);

    this.hudMoney = this.add.text(12, 8, "", style);
    this.hudPop = this.add.text(110, 8, "", style);
    this.hudHappy = this.add.text(250, 8, "", {
      ...style,
      color: "#7ec8a3",
    });
    this.hudTraffic = this.add.text(400, 8, "", {
      ...style,
      color: "#e0b070",
    });
    this.hudTimer = this.add.text(560, 8, "", style);
    this.hudTool = this.add.text(680, 8, "", style);

    this.add
      .text(
        12,
        this.scale.height - 26,
        "1 Road  2 Roundabout  3 Bridge  ·  Drag to paint  ·  Esc ends run",
        {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#8a9a8c",
        },
      );

    this.toast = this.add
      .text(this.scale.width / 2, 64, "", {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#fff8e7",
        backgroundColor: "#1a2330dd",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setAlpha(0);

    this.refreshHud();
  }

  refreshHud(): void {
    const m = Math.floor(this.secondsLeft / 60);
    const s = this.secondsLeft % 60;
    this.hudMoney.setText(`$${this.grid.money}`);
    this.hudPop.setText(`Pop ${this.sim.population}`);
    this.hudHappy.setText(`Happy ${this.sim.happiness}%`);
    const trafficLabel =
      this.sim.congestion < 0.25
        ? "Traffic chill"
        : this.sim.congestion < 0.55
          ? "Traffic busy"
          : "Traffic jammed";
    this.hudTraffic.setText(trafficLabel);
    this.hudTimer.setText(`Time ${m}:${s.toString().padStart(2, "0")}`);
    const toolLabel =
      this.tool === "road"
        ? "1 Road"
        : this.tool === "roundabout"
          ? "2 Roundabout"
          : "3 Bridge";
    this.hudTool.setText(toolLabel);

    this.hudHappy.setColor(
      this.sim.happiness >= 55
        ? "#7ec8a3"
        : this.sim.happiness >= 35
          ? "#e0b070"
          : "#e07070",
    );
    this.hudTraffic.setColor(
      this.sim.congestion < 0.25
        ? "#7ec8a3"
        : this.sim.congestion < 0.55
          ? "#e0b070"
          : "#e07070",
    );
  }

  private showToast(msg: string): void {
    this.toast.setText(msg);
    this.tweens.killTweensOf(this.toast);
    this.toast.setAlpha(1);
    this.tweens.add({
      targets: this.toast,
      alpha: 0,
      delay: 1800,
      duration: 400,
    });
  }

  private bindInput(): void {
    this.input.keyboard?.on("keydown-ONE", () => {
      this.tool = "road";
      this.refreshHud();
      this.showToast("Road tool");
    });
    this.input.keyboard?.on("keydown-TWO", () => {
      this.tool = "roundabout";
      this.refreshHud();
      this.showToast("Roundabout — cuts wait at busy junctions");
    });
    this.input.keyboard?.on("keydown-THREE", () => {
      this.tool = "bridge";
      this.refreshHud();
      this.showToast("Bridge tool");
    });
    this.input.keyboard?.on("keydown-ESC", () => this.endRun());

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (p.rightButtonDown()) return;
      this.painting = true;
      this.tryPlaceAtPointer(p);
    });
    this.input.on("pointerup", () => {
      this.painting = false;
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      this.updateHover(p);
      if (this.painting) this.tryPlaceAtPointer(p);
    });
  }

  private pointerToTile(p: Phaser.Input.Pointer): { x: number; y: number } | null {
    const localX = p.x - this.worldRoot.x;
    const localY = p.y - this.worldRoot.y;
    const x = Math.floor(localX / this.cell);
    const y = Math.floor(localY / this.cell);
    if (!this.grid.inBounds(x, y)) return null;
    return { x, y };
  }

  private updateHover(p: Phaser.Input.Pointer): void {
    const tile = this.pointerToTile(p);
    if (!tile) {
      this.hover.setVisible(false);
      this.costLabel.setVisible(false);
      return;
    }

    let tool = this.tool;
    const terrain = this.grid.get(tile.x, tile.y);
    if (tool === "road" && terrain === "water") tool = "bridge";

    const cost = this.grid.costFor(tool, tile.x, tile.y);
    const ok =
      this.grid.canPlace(tool, tile.x, tile.y) && this.grid.money >= cost;

    this.hover
      .setPosition(tile.x * this.cell, tile.y * this.cell)
      .setVisible(true)
      .setFillStyle(ok ? 0x7ec8a3 : 0xe07070, 0.4);

    this.costLabel
      .setText(ok ? `$${cost}` : "blocked")
      .setPosition(
        this.worldRoot.x + tile.x * this.cell + 2,
        this.worldRoot.y + tile.y * this.cell - 14,
      )
      .setVisible(true);
  }

  private tryPlaceAtPointer(p: Phaser.Input.Pointer): void {
    if (this.ended) return;
    const tile = this.pointerToTile(p);
    if (!tile) return;

    let tool = this.tool;
    const terrain = this.grid.get(tile.x, tile.y);
    if (tool === "road" && terrain === "water") tool = "bridge";

    if (!this.grid.canPlace(tool, tile.x, tile.y)) {
      if (!this.painting) {
        if (terrain === "butte") this.showToast("Can't build on Pilot Butte");
        else if (terrain === "destination") this.showToast("That's a landmark");
        else if (terrain === "water" && tool !== "bridge")
          this.showToast("Use Bridge (3) or Road over water");
        else if (terrain === "road" || terrain === "bridge")
          this.showToast("Press 2 for Roundabout on roads");
      }
      return;
    }

    const cost = this.grid.costFor(tool, tile.x, tile.y);
    if (this.grid.money < cost) {
      this.showToast(`Need $${cost}`);
      return;
    }

    if (!this.grid.place(tool, tile.x, tile.y)) return;

    this.sim.recomputeHappiness(this.grid);
    this.redrawTile(tile.x, tile.y);
    this.refreshHud();
    this.flashPlace(tile.x, tile.y, cost);

    if (tool === "roundabout") {
      this.showToast("Roundabout placed — traffic flows better");
    }
  }

  redrawTile(x: number, y: number): void {
    const terrain = this.grid.terrain[y][x];
    this.tileSprites[y][x].setTexture(this.baseTexture(terrain));

    const existing = this.overlaySprites[y][x];
    if (existing) {
      existing.destroy();
      this.overlaySprites[y][x] = null;
    }

    const overKey = this.overlayTexture(terrain, x, y);
    if (overKey) {
      const over = this.add
        .image(x * this.cell, y * this.cell, overKey)
        .setOrigin(0)
        .setScale(SCALE);
      this.worldRoot.add(over);
      this.overlaySprites[y][x] = over;
    }
  }

  private flashPlace(x: number, y: number, cost: number): void {
    const cx = this.worldRoot.x + x * this.cell + this.cell / 2;
    const cy = this.worldRoot.y + y * this.cell + this.cell / 2;

    const fx = this.add
      .rectangle(cx, cy, this.cell, this.cell, 0xffffff, 0.55)
      .setDepth(20);
    this.tweens.add({
      targets: fx,
      alpha: 0,
      duration: 160,
      onComplete: () => fx.destroy(),
    });

    const tip = this.add
      .text(cx, cy - 8, `-$${cost}`, {
        fontFamily: "monospace",
        fontSize: "12px",
        color: "#ffd080",
      })
      .setOrigin(0.5)
      .setDepth(30);
    this.tweens.add({
      targets: tip,
      y: tip.y - 16,
      alpha: 0,
      duration: 450,
      onComplete: () => tip.destroy(),
    });
  }

  private tickSecond(): void {
    if (this.ended) return;
    this.secondsLeft -= 1;
    const income = this.sim.tickSecond(this.grid);
    if (income > 0 && this.secondsLeft % 5 === 0) {
      // Quiet pulse — avoid toast spam; money HUD updates
    }
    this.refreshHud();
    if (this.secondsLeft <= 0) this.endRun();
  }

  private resolveTrips(): void {
    if (this.ended) return;
    this.sim.recomputeHappiness(this.grid);

    const pairs = this.grid.connectedPairs();
    if (!pairs.length) {
      this.refreshHud();
      return;
    }

    Phaser.Utils.Array.Shuffle(pairs);
    const batchSize = this.sim.tripBatchSize();
    const batch = pairs.slice(0, Math.min(batchSize, pairs.length));

    for (const [a, b] of batch) {
      const path = this.grid.pathBetween(a.x, a.y, b.x, b.y);
      if (!path || path.length < 2) continue;

      const circles = this.grid.countRoundaboutsOnPath(path);
      const chance = this.sim.tripSuccessChance(circles, path.length);
      if (Math.random() > chance) {
        // Stuck in traffic — no payout, slight happiness sting already via congestion
        continue;
      }

      const payout = TRIP_PAYOUT + (circles > 0 ? 1 : 0);
      this.grid.money += payout;
      this.grid.trips += 1;
      this.spawnCar(path, payout);
    }
    this.refreshHud();
  }

  private spawnCar(path: Array<[number, number]>, payout: number): void {
    const [sx, sy] = path[0];
    const car = this.add
      .image(
        this.worldRoot.x + sx * this.cell + this.cell / 2,
        this.worldRoot.y + sy * this.cell + this.cell / 2,
        "car",
      )
      .setScale(SCALE)
      .setDepth(10);

    // Congestion slows cars a bit; roundabouts on path speed them up
    const circles = this.grid.countRoundaboutsOnPath(path);
    const stepMs = Math.max(
      70,
      Math.floor(140 + this.sim.congestion * 80 - circles * 20),
    );

    const targets = path.slice(1).map(([x, y]) => ({
      x: this.worldRoot.x + x * this.cell + this.cell / 2,
      y: this.worldRoot.y + y * this.cell + this.cell / 2,
    }));

    this.tweens.chain({
      targets: car,
      tweens: targets.map((t) => ({
        x: t.x,
        y: t.y,
        duration: stepMs,
      })),
      onComplete: () => {
        const tip = this.add
          .text(car.x, car.y - 12, `+$${payout}`, {
            fontFamily: "monospace",
            fontSize: "12px",
            color: "#7ec8a3",
          })
          .setOrigin(0.5)
          .setDepth(30);
        this.tweens.add({
          targets: tip,
          y: tip.y - 18,
          alpha: 0,
          duration: 500,
          onComplete: () => tip.destroy(),
        });
        car.destroy();
      },
    });
  }

  endRun(): void {
    if (this.ended) return;
    this.ended = true;
    this.sim.recomputeHappiness(this.grid);
    const result: RunResult = {
      population: this.sim.population,
      happiness: this.sim.happiness,
      peakHappiness: this.sim.peakHappiness,
      money: this.grid.money,
      trips: this.grid.trips,
      roadsBuilt: this.grid.roadsBuilt,
      roundabouts: this.grid.roundabouts,
      timeLeft: this.secondsLeft,
      nickname: nicknameFor(
        this.sim.happiness,
        this.sim.population,
        this.grid.trips,
      ),
    };
    this.scene.start("Results", result);
  }
}
