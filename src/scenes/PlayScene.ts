import Phaser from "phaser";
import { gradeFor, nicknameFor } from "../game/BendMap";
import {
  ALL_BUILD_TOOLS,
  LIFESTYLE_ITEMS,
  isAmenityTool,
  type LifestyleInfo,
  type ToolInfo,
} from "../game/catalog";
import {
  LOW_SAT_THRESHOLD,
  MAP_H,
  MAP_W,
  RUN_SECONDS,
  SCALE,
  STARTING_HAPPINESS,
  STARTING_MONEY,
  TILE,
  TOOLBAR_H,
  TRIP_INTERVAL_MS,
  TRIP_PAYOUT,
  type BuildTool,
  type LifestyleItem,
  type RunResult,
  type Terrain,
} from "../game/constants";
import type { DifficultyId } from "../game/difficulty";
import { GridModel } from "../game/GridModel";
import {
  isIntersection,
  roadArmCount,
  roadTextureKey,
  roundaboutCapacityBonus,
} from "../game/RoadTiles";
import { Simulation } from "../game/Simulation";
import {
  TrafficController,
  dirFromDelta,
} from "../game/TrafficController";
import {
  connectedDemandLoad,
  pickWeightedPairs,
  roundaboutFeedbackMessage,
} from "../game/trafficDemand";

const CAR_KEYS = [
  "traffic_car_0",
  "traffic_car_1",
  "traffic_car_2",
  "traffic_car_3",
  "traffic_car_4",
  "traffic_car_5",
  "traffic_car_6",
  "traffic_car_7",
] as const;

type ToolbarEntry =
  | { kind: "build"; info: ToolInfo }
  | { kind: "life"; info: LifestyleInfo };

export class PlayScene extends Phaser.Scene {
  grid!: GridModel;
  sim!: Simulation;
  private tool: BuildTool = "roundabout";
  private tileSprites: Phaser.GameObjects.Image[][] = [];
  private overlaySprites: Array<Phaser.GameObjects.Image | null>[] = [];
  private destLabels: Phaser.GameObjects.Text[] = [];
  private hudMoney!: Phaser.GameObjects.Text;
  private hudPop!: Phaser.GameObjects.Text;
  private hudHappy!: Phaser.GameObjects.Text;
  private hudTraffic!: Phaser.GameObjects.Text;
  private hudTimer!: Phaser.GameObjects.Text;
  private hudTool!: Phaser.GameObjects.Text;
  private hudHearts!: Phaser.GameObjects.Text;
  private hudLife!: Phaser.GameObjects.Text;
  private hover!: Phaser.GameObjects.Rectangle;
  private costLabel!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private secondsLeft = RUN_SECONDS;
  private painting = false;
  private ended = false;
  private prevHearts = 10;
  private worldRoot!: Phaser.GameObjects.Container;
  private readonly cell = TILE * SCALE;
  private gearSprites: Phaser.GameObjects.Image[] = [];
  private waitingCarIds = new Set<string>();
  private traffic = new TrafficController();
  private toolButtons: Array<{
    entry: ToolbarEntry;
    box: Phaser.GameObjects.Rectangle;
    label: Phaser.GameObjects.Text;
  }> = [];
  private uiLayer!: Phaser.GameObjects.Container;
  private uiCam!: Phaser.Cameras.Scene2D.Camera;
  private panning = false;
  private panLastX = 0;
  private panLastY = 0;
  private pinchStartDist = 0;
  private pinchStartZoom = 1;
  private minZoom = 0.55;
  private maxZoom = 2.2;
  private mapOffsetX = 0;
  private mapOffsetY = 0;
  private suppressPlaceUntil = 0;
  private dragStartX = 0;
  private dragStartY = 0;
  private dragMoved = false;
  private pendingPlace: Phaser.Input.Pointer | null = null;

  constructor() {
    super("Play");
  }

  create(data?: { difficulty?: DifficultyId }): void {
    this.ended = false;
    this.secondsLeft = RUN_SECONDS;
    this.tool = "roundabout";
    this.traffic.reset();
    this.waitingCarIds.clear();
    this.toolButtons = [];
    this.panning = false;
    this.mapOffsetX = 0;
    this.mapOffsetY = 0;
    this.suppressPlaceUntil = 0;
    const difficulty = data?.difficulty ?? "normal";
    this.sim = new Simulation(difficulty);
    const money = Math.max(
      80,
      STARTING_MONEY + this.sim.difficulty.moneyBonus,
    );
    this.grid = new GridModel(money);
    this.destLabels = [];
    this.tileSprites = [];
    this.overlaySprites = [];
    this.gearSprites = [];
    this.prevHearts = this.sim.hearts;

    this.input.removeAllListeners();
    this.input.keyboard?.removeAllListeners();
    this.input.addPointer(2);

    this.cameras.main.setBackgroundColor(0x1a2330);
    this.cameras.main.setZoom(1);
    this.cameras.main.setScroll(0, 0);
    this.uiCam = this.cameras.add(
      0,
      0,
      this.scale.width,
      this.scale.height,
    );
    this.uiCam.setScroll(0, 0);

    const worldW = MAP_W * this.cell;
    const worldH = MAP_H * this.cell;
    const topHud = 52;
    const availH = this.scale.height - topHud - TOOLBAR_H;
    this.mapOffsetX = Math.max(8, (this.scale.width - worldW) / 2);
    this.mapOffsetY = topHud + Math.max(4, (availH - worldH) / 2);

    this.worldRoot = this.add.container(this.mapOffsetX, this.mapOffsetY);
    this.uiCam.ignore(this.worldRoot);

    this.buildTileLayer();
    this.redrawDestinationLabels();
    // Opening satisfaction is always 50% — first tick recomputes from systems.
    this.sim.happiness = STARTING_HAPPINESS;
    this.sim.peakHappiness = STARTING_HAPPINESS;
    this.sim.recomputeTraffic(this.grid);

    this.hover = this.add
      .rectangle(0, 0, this.cell, this.cell, 0xffffff, 0.25)
      .setOrigin(0)
      .setVisible(false);
    this.worldRoot.add(this.hover);

    this.uiLayer = this.add.container(0, 0).setDepth(200);
    this.cameras.main.ignore(this.uiLayer);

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
    this.uiLayer.add(this.costLabel);

    this.buildHud();
    this.buildToolbar();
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

    this.showToast(
      `${this.sim.difficulty.label}: roads are built — place roundabouts as traffic rises`,
    );
  }

  private baseTexture(terrain: Terrain, x = 0, y = 0): string {
    if (terrain === "water") return "water";
    if (terrain === "road" || terrain === "bridge" || terrain === "roundabout") {
      return roadTextureKey(this.grid, x, y);
    }
    if (terrain === "brewery") return "brewery";
    if (terrain === "dog_park") return "dog_park";
    if (terrain === "pickleball") return "pickleball";
    if (terrain === "volleyball") return "volleyball";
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
          .image(x * this.cell, y * this.cell, this.baseTexture(terrain, x, y))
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

  private redrawDestinationLabels(): void {
    for (const l of this.destLabels) l.destroy();
    this.destLabels = [];
    for (const d of this.grid.destinations) {
      const label = this.add
        .text(d.x * this.cell + this.cell / 2, d.y * this.cell - 1, d.name, {
          fontFamily: "monospace",
          fontSize: "9px",
          color: "#fff8e7",
          backgroundColor: "#1a2330cc",
          padding: { x: 2, y: 1 },
        })
        .setOrigin(0.5, 1);
      this.worldRoot.add(label);
      this.destLabels.push(label);
    }
  }

  private buildHud(): void {
    const style = {
      fontFamily: "monospace",
      fontSize: "12px",
      color: "#e8f0e8",
    } as const;

    const bar = this.add
      .rectangle(0, 0, this.scale.width, 52, 0x101820, 0.95)
      .setOrigin(0);
    this.uiLayer.add(bar);

    this.hudHearts = this.add.text(8, 4, "", {
      fontFamily: "monospace",
      fontSize: "13px",
      color: "#e07070",
    });
    this.hudMoney = this.add.text(168, 6, "", style);
    this.hudPop = this.add.text(236, 6, "", style);
    this.hudHappy = this.add.text(330, 6, "", { ...style, color: "#7ec8a3" });
    this.hudTraffic = this.add.text(430, 6, "", { ...style, color: "#e0b070" });
    this.hudTimer = this.add.text(8, 28, "", style);
    this.hudTool = this.add.text(120, 28, "", style);
    this.hudLife = this.add.text(280, 28, "", {
      ...style,
      fontSize: "11px",
      color: "#b8c8ba",
    });

    for (const t of [
      this.hudHearts,
      this.hudMoney,
      this.hudPop,
      this.hudHappy,
      this.hudTraffic,
      this.hudTimer,
      this.hudTool,
      this.hudLife,
    ]) {
      this.uiLayer.add(t);
    }

    this.toast = this.add
      .text(this.scale.width / 2, 58, "", {
        fontFamily: "monospace",
        fontSize: "13px",
        color: "#fff8e7",
        backgroundColor: "#1a2330dd",
        padding: { x: 10, y: 6 },
      })
      .setOrigin(0.5)
      .setDepth(100)
      .setAlpha(0);
    this.uiLayer.add(this.toast);

    this.refreshHud();
  }

  private buildToolbar(): void {
    const y = this.scale.height - TOOLBAR_H;
    const bg = this.add
      .rectangle(0, y, this.scale.width, TOOLBAR_H, 0x101820, 0.97)
      .setOrigin(0);
    this.uiLayer.add(bg);

    const entries: ToolbarEntry[] = [
      ...ALL_BUILD_TOOLS.map((info) => ({ kind: "build" as const, info })),
      ...LIFESTYLE_ITEMS.map((info) => ({ kind: "life" as const, info })),
    ];

    const pad = 6;
    const gap = 4;
    const zoomW = 36;
    const endW = 52;
    const reserved = zoomW * 2 + endW + gap * 4 + pad * 2;
    const avail = this.scale.width - reserved;
    const btnW = Math.min(86, Math.floor((avail - gap * (entries.length - 1)) / entries.length));
    const btnH = 54;
    let x = pad;

    for (const entry of entries) {
      const box = this.add
        .rectangle(x + btnW / 2, y + TOOLBAR_H / 2, btnW, btnH, 0x2a3a4a)
        .setStrokeStyle(2, 0x5a6a5c)
        .setInteractive({ useHandCursor: true });
      const label = this.add
        .text(x + btnW / 2, y + TOOLBAR_H / 2, this.toolbarLabel(entry), {
          fontFamily: "monospace",
          fontSize: btnW < 72 ? "9px" : "11px",
          color: "#e8f0e8",
          align: "center",
          lineSpacing: 2,
        })
        .setOrigin(0.5);

      box.on("pointerdown", (p: Phaser.Input.Pointer) => {
        p.event?.stopPropagation?.();
        if (entry.kind === "build") {
          this.setTool(entry.info.id, entry.info.hint);
        } else {
          this.buyLifestyle(entry.info.id);
        }
      });

      this.uiLayer.add(box);
      this.uiLayer.add(label);
      this.toolButtons.push({ entry, box, label });
      x += btnW + gap;
    }

    const zy = y + TOOLBAR_H / 2;
    x = this.scale.width - pad - endW - gap - zoomW * 2 - gap;
    this.makeChromeButton(x + zoomW / 2, zy, zoomW, btnH, "−", () =>
      this.nudgeZoom(-0.15),
    );
    x += zoomW + gap;
    this.makeChromeButton(x + zoomW / 2, zy, zoomW, btnH, "+", () =>
      this.nudgeZoom(0.15),
    );
    x += zoomW + gap;
    this.makeChromeButton(x + endW / 2, zy, endW, btnH, "End", () =>
      this.endRun(),
    );

    this.refreshToolbar();
  }

  private makeChromeButton(
    cx: number,
    cy: number,
    w: number,
    h: number,
    text: string,
    onClick: () => void,
  ): void {
    const box = this.add
      .rectangle(cx, cy, w, h, 0x2a3a4a)
      .setStrokeStyle(2, 0x5a6a5c)
      .setInteractive({ useHandCursor: true });
    const label = this.add
      .text(cx, cy, text, {
        fontFamily: "monospace",
        fontSize: "14px",
        color: "#e8f0e8",
      })
      .setOrigin(0.5);
    box.on("pointerdown", (p: Phaser.Input.Pointer) => {
      p.event?.stopPropagation?.();
      onClick();
    });
    this.uiLayer.add(box);
    this.uiLayer.add(label);
  }

  private toolbarLabel(entry: ToolbarEntry): string {
    if (entry.kind === "build") {
      return `${entry.info.shortLabel}\n$${entry.info.cost}`;
    }
    return `${entry.info.shortLabel}\n$${entry.info.cost}`;
  }

  private refreshToolbar(): void {
    for (const b of this.toolButtons) {
      if (b.entry.kind === "build") {
        const selected = b.entry.info.id === this.tool;
        b.box.setFillStyle(selected ? 0x7ec8a3 : 0x2a3a4a);
        b.box.setStrokeStyle(2, selected ? 0x9ee0bb : 0x5a6a5c);
        b.label.setColor(selected ? "#1a2330" : "#e8f0e8");
      } else {
        b.box.setFillStyle(0x2a3a4a);
        b.box.setStrokeStyle(2, 0x5a6a5c);
        b.label.setColor("#e8f0e8");
      }
    }
  }

  private setTool(tool: BuildTool, msg: string): void {
    this.tool = tool;
    this.refreshHud();
    this.refreshToolbar();
    this.showToast(msg);
  }

  refreshHud(): void {
    const m = Math.floor(this.secondsLeft / 60);
    const s = this.secondsLeft % 60;
    this.hudHearts.setText(this.sim.heartsDisplay());
    this.hudMoney.setText(`$${this.grid.money}`);
    this.hudPop.setText(`Pop ${this.sim.population}`);
    this.hudHappy.setText(`Happy ${this.sim.happiness}%`);
    this.hudTraffic.setText(
      `${this.sim.trafficLabel()} · ${this.sim.activeCars} cars`,
    );
    const heartEta = this.sim.secondsToHeartLoss();
    const heartWarn =
      heartEta !== null ? `  ·  ♥ in ${heartEta}s` : "";
    this.hudTimer.setText(
      `Time ${m}:${s.toString().padStart(2, "0")}${heartWarn}`,
    );

    const info = ALL_BUILD_TOOLS.find((t) => t.id === this.tool);
    this.hudTool.setText(info ? `${info.key}:${info.label}` : this.tool);

    const L = this.sim.lifestyle;
    const wait =
      this.sim.waitingCars > 0 ? `  ·  ${this.sim.waitingCars} waiting` : "";
    this.hudLife.setText(
      `${this.sim.difficulty.label}  ·  Circles ${this.grid.roundabouts}  ·  Gear stores ${L.gear}${wait}`,
    );

    this.hudHappy.setColor(
      this.sim.happiness >= 50
        ? "#7ec8a3"
        : this.sim.happiness >= LOW_SAT_THRESHOLD
          ? "#e0b070"
          : "#e07070",
    );
    this.hudTraffic.setColor(
      this.sim.congestion < 0.25
        ? "#7ec8a3"
        : this.sim.congestion < 0.5
          ? "#e0b070"
          : this.sim.congestion < 0.75
            ? "#e09050"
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
      delay: 1700,
      duration: 400,
    });
  }

  private bindInput(): void {
    this.input.keyboard?.on("keydown-ONE", () =>
      this.setTool("roundabout", "Roundabout — best on busy 3–4 way junctions"),
    );
    this.input.keyboard?.on("keydown-TWO", () =>
      this.setTool("brewery", "Brewery — happiness + trips"),
    );
    this.input.keyboard?.on("keydown-THREE", () =>
      this.setTool("dog_park", "Dog Park — parks for pups"),
    );
    this.input.keyboard?.on("keydown-FOUR", () =>
      this.setTool("pickleball", "Pickleball court"),
    );
    this.input.keyboard?.on("keydown-FIVE", () =>
      this.setTool("volleyball", "Volleyball court"),
    );
    this.input.keyboard?.on("keydown-SIX", () => this.buyLifestyle("gear"));
    this.input.keyboard?.on("keydown-ESC", () => this.endRun());
    this.input.keyboard?.on("keydown-PLUS", () => this.nudgeZoom(0.15));
    this.input.keyboard?.on("keydown-NUMPAD_ADD", () => this.nudgeZoom(0.15));
    this.input.keyboard?.on("keydown-MINUS", () => this.nudgeZoom(-0.15));
    this.input.keyboard?.on("keydown-NUMPAD_SUBTRACT", () =>
      this.nudgeZoom(-0.15),
    );

    this.input.on("pointerdown", (p: Phaser.Input.Pointer) => {
      if (this.isUiPointer(p)) return;
      if (p.rightButtonDown()) {
        this.beginPan(p);
        return;
      }
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        this.beginPinch();
        return;
      }
      this.dragStartX = p.x;
      this.dragStartY = p.y;
      this.dragMoved = false;
      this.pendingPlace = p;
      this.painting = false;
    });
    this.input.on("pointerup", (p: Phaser.Input.Pointer) => {
      if (
        this.pendingPlace &&
        !this.dragMoved &&
        !this.panning &&
        !this.isUiPointer(p)
      ) {
        this.tryPlaceAtPointer(p);
      }
      this.painting = false;
      this.panning = false;
      this.pinchStartDist = 0;
      this.pendingPlace = null;
      this.dragMoved = false;
    });
    this.input.on("pointermove", (p: Phaser.Input.Pointer) => {
      if (this.input.pointer1.isDown && this.input.pointer2.isDown) {
        this.beginPinch();
        this.updatePinch();
        return;
      }
      if (p.isDown && !this.isUiPointer(p)) {
        const dist = Phaser.Math.Distance.Between(
          this.dragStartX,
          this.dragStartY,
          p.x,
          p.y,
        );
        if (!this.panning && dist > 16) {
          this.dragMoved = true;
          this.beginPan(p);
        }
      }
      if (this.panning || p.rightButtonDown()) {
        this.updatePan(p);
        return;
      }
      this.updateHover(p);
    });

    this.input.on(
      "wheel",
      (
        _p: Phaser.Input.Pointer,
        _g: unknown,
        _dx: number,
        dy: number,
      ) => {
        this.nudgeZoom(dy > 0 ? -0.1 : 0.1);
      },
    );
  }

  private isUiPointer(p: Phaser.Input.Pointer): boolean {
    return p.y < 52 || p.y > this.scale.height - TOOLBAR_H;
  }

  private beginPan(p: Phaser.Input.Pointer): void {
    this.panning = true;
    this.painting = false;
    this.panLastX = p.x;
    this.panLastY = p.y;
  }

  private updatePan(p: Phaser.Input.Pointer): void {
    if (!this.panning && !p.isDown) return;
    if (!this.panning) this.beginPan(p);
    const zoom = this.cameras.main.zoom;
    const dx = (p.x - this.panLastX) / zoom;
    const dy = (p.y - this.panLastY) / zoom;
    this.panLastX = p.x;
    this.panLastY = p.y;
    this.cameras.main.scrollX -= dx;
    this.cameras.main.scrollY -= dy;
    this.suppressPlaceUntil = this.time.now + 180;
  }

  private beginPinch(): void {
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;
    this.pinchStartDist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
    this.pinchStartZoom = this.cameras.main.zoom;
    this.painting = false;
    this.panning = false;
  }

  private updatePinch(): void {
    const p1 = this.input.pointer1;
    const p2 = this.input.pointer2;
    if (!p1.isDown || !p2.isDown || this.pinchStartDist <= 0) return;
    const dist = Phaser.Math.Distance.Between(p1.x, p1.y, p2.x, p2.y);
    const next = Phaser.Math.Clamp(
      this.pinchStartZoom * (dist / this.pinchStartDist),
      this.minZoom,
      this.maxZoom,
    );
    this.cameras.main.setZoom(next);
    this.suppressPlaceUntil = this.time.now + 180;
  }

  private nudgeZoom(delta: number): void {
    const next = Phaser.Math.Clamp(
      this.cameras.main.zoom + delta,
      this.minZoom,
      this.maxZoom,
    );
    this.cameras.main.setZoom(next);
  }

  private buyLifestyle(item: LifestyleItem): void {
    if (this.ended) return;
    const info = LIFESTYLE_ITEMS.find((i) => i.id === item);
    const happyBefore = this.sim.happiness;
    if (!this.sim.buyLifestyle(item, this.grid)) {
      this.showToast(`Need $${info?.cost ?? "?"}`);
      return;
    }
    this.spawnGearStoreSprite();
    this.refreshHud();
    const happyAfter = this.sim.happiness;
    const delta = happyAfter - happyBefore;
    const deltaTxt = delta >= 0 ? `+${delta}` : `${delta}`;
    this.showToast(
      `Gear store #${this.sim.lifestyle.gear} open — Happy ${happyBefore}% → ${happyAfter}% (${deltaTxt})`,
    );
  }

  private spawnGearStoreSprite(): void {
    const trails = this.grid.destinations.filter(
      (d) =>
        d.id.includes("phils") ||
        d.id.includes("shevlin") ||
        d.id.includes("bachelor") ||
        d.id === "downtown" ||
        d.id.includes("old-mill"),
    );
    const anchor =
      trails[Math.floor(Math.random() * Math.max(1, trails.length))] ??
      this.grid.destinations[0];
    const jitter = (Math.random() - 0.5) * this.cell * 0.6;
    const store = this.add
      .image(
        this.worldRoot.x + anchor.x * this.cell + this.cell / 2 + jitter,
        this.worldRoot.y + anchor.y * this.cell + this.cell / 2 + jitter,
        "brewery",
      )
      .setScale(SCALE * 0.85)
      .setTint(0x8ec8a8)
      .setDepth(11);
    this.ignoreOnUiCam(store);
    this.gearSprites.push(store);
    this.tweens.add({
      targets: store,
      scale: SCALE * 1.05,
      yoyo: true,
      duration: 220,
    });
  }

  private setCarWaiting(carId: string, waiting: boolean): void {
    const before = this.waitingCarIds.size;
    if (waiting) this.waitingCarIds.add(carId);
    else this.waitingCarIds.delete(carId);
    this.sim.waitingCars = this.waitingCarIds.size;
    // Snap happiness when queues form/clear so jams feel immediate
    if (this.waitingCarIds.size !== before) {
      this.sim.recomputeHappiness(this.grid);
    }
  }

  private ignoreOnUiCam(
    obj: Phaser.GameObjects.GameObject | Phaser.GameObjects.GameObject[],
  ): void {
    this.uiCam?.ignore(obj);
  }

  private pointerToTile(
    p: Phaser.Input.Pointer,
  ): { x: number; y: number } | null {
    if (this.isUiPointer(p)) return null;
    const cam = this.cameras.main;
    const worldX = cam.scrollX + p.x / cam.zoom;
    const worldY = cam.scrollY + p.y / cam.zoom;
    const localX = worldX - this.worldRoot.x;
    const localY = worldY - this.worldRoot.y;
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

    const cost = this.grid.costFor(this.tool, tile.x, tile.y);
    const ok =
      this.grid.canPlace(this.tool, tile.x, tile.y) && this.grid.money >= cost;

    this.hover
      .setPosition(tile.x * this.cell, tile.y * this.cell)
      .setVisible(true)
      .setFillStyle(ok ? 0x7ec8a3 : 0xe07070, 0.4);

    const cam = this.cameras.main;
    const screenX =
      (this.worldRoot.x + tile.x * this.cell + 2 - cam.scrollX) * cam.zoom;
    const screenY =
      (this.worldRoot.y + tile.y * this.cell - 14 - cam.scrollY) * cam.zoom;
    this.costLabel
      .setText(ok ? `$${cost}` : "blocked")
      .setPosition(screenX, screenY)
      .setVisible(true);
  }

  private tryPlaceAtPointer(p: Phaser.Input.Pointer): void {
    if (this.ended) return;
    if (this.time.now < this.suppressPlaceUntil) return;
    const tile = this.pointerToTile(p);
    if (!tile) return;

    if (!this.grid.canPlace(this.tool, tile.x, tile.y)) {
      if (!this.painting) {
        const terrain = this.grid.get(tile.x, tile.y);
        if (
          terrain === "destination" ||
          terrain === "brewery" ||
          terrain === "dog_park" ||
          terrain === "pickleball" ||
          terrain === "volleyball"
        )
          this.showToast("Already a destination");
        else if (terrain === "water")
          this.showToast("Roads & bridges are already built");
        else if (terrain === "roundabout")
          this.showToast("Already a roundabout");
        else if (
          (terrain === "road" || terrain === "bridge") &&
          this.tool !== "roundabout"
        )
          this.showToast("Select Roundabout to upgrade this junction");
        else if (this.tool === "roundabout")
          this.showToast("Roundabouts go on existing roads");
      }
      return;
    }

    const cost = this.grid.costFor(this.tool, tile.x, tile.y);
    if (this.grid.money < cost) {
      this.showToast(`Need $${cost}`);
      return;
    }

    const trafficBefore =
      this.tool === "roundabout" ? this.sim.trafficPercent() : 0;

    if (!this.grid.place(this.tool, tile.x, tile.y)) return;

    this.sim.recomputeHappiness(this.grid);
    this.redrawTile(tile.x, tile.y);
    this.refreshRoadNeighbors(tile.x, tile.y);
    if (isAmenityTool(this.tool)) this.redrawDestinationLabels();
    this.refreshHud();
    this.flashPlace(tile.x, tile.y, cost);

    if (this.tool === "roundabout") {
      const after = this.sim.trafficPercent();
      const arms = roadArmCount(this.grid, tile.x, tile.y);
      const bonus = roundaboutCapacityBonus(arms);
      this.showToast(
        roundaboutFeedbackMessage(arms, trafficBefore, after, bonus),
      );
      this.pulseRoundabout(tile.x, tile.y);
    } else if (isAmenityTool(this.tool)) {
      this.showToast(`${this.tool.replace("_", " ")} opened — happiness up`);
    }
  }

  private pulseRoundabout(x: number, y: number): void {
    const cx = this.worldRoot.x + x * this.cell + this.cell / 2;
    const cy = this.worldRoot.y + y * this.cell + this.cell / 2;
    const ring = this.add
      .circle(cx, cy, this.cell * 0.7, 0x7ec8a3, 0.35)
      .setDepth(25);
    this.ignoreOnUiCam(ring);
    this.tweens.add({
      targets: ring,
      scale: 1.8,
      alpha: 0,
      duration: 420,
      onComplete: () => ring.destroy(),
    });
  }

  redrawTile(x: number, y: number): void {
    const terrain = this.grid.terrain[y][x];
    this.tileSprites[y][x].setTexture(this.baseTexture(terrain, x, y));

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

  /** Keep center lines continuous when a neighbor road is placed. */
  private refreshRoadNeighbors(x: number, y: number): void {
    const neighbors: Array<[number, number]> = [
      [x, y - 1],
      [x + 1, y],
      [x, y + 1],
      [x - 1, y],
    ];
    for (const [nx, ny] of neighbors) {
      if (!this.grid.inBounds(nx, ny)) continue;
      const t = this.grid.terrain[ny][nx];
      if (t === "road" || t === "bridge" || t === "roundabout") {
        this.redrawTile(nx, ny);
      }
    }
  }

  private flashPlace(x: number, y: number, cost: number): void {
    const cx = this.worldRoot.x + x * this.cell + this.cell / 2;
    const cy = this.worldRoot.y + y * this.cell + this.cell / 2;

    const fx = this.add
      .rectangle(cx, cy, this.cell, this.cell, 0xffffff, 0.55)
      .setDepth(20);
    this.ignoreOnUiCam(fx);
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
    this.ignoreOnUiCam(tip);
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
    this.sim.tickSecond(this.grid);

    if (this.sim.hearts < this.prevHearts) {
      this.showToast(
        this.sim.outOfLives
          ? "Out of hearts — game over!"
          : `Lost a heart! ${this.sim.hearts} left (sat under ${LOW_SAT_THRESHOLD}%)`,
      );
      this.prevHearts = this.sim.hearts;
    }

    this.refreshHud();
    if (this.sim.outOfLives) {
      this.endRun();
      return;
    }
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

    const demandLoad = connectedDemandLoad(pairs, this.grid);
    const batchSize = this.sim.tripBatchSize(
      this.grid.destinations.length,
      demandLoad,
    );
    // Prefer high-demand corridors (Parkway / downtown) over fringe pairs
    const batch = pickWeightedPairs(pairs, Math.min(batchSize, pairs.length));

    for (const [a, b] of batch) {
      const path = this.grid.pathBetween(a.x, a.y, b.x, b.y);
      if (!path || path.length < 2) continue;

      const circles = this.grid.countRoundaboutsOnPath(path);
      const chance = this.sim.tripSuccessChance(circles, path.length);
      if (Math.random() > chance) continue;

      const mult = this.sim.tripPayoutMultiplier(a, b);
      const payout = Math.max(1, Math.round((TRIP_PAYOUT + (circles > 0 ? 2 : 0)) * mult));
      this.grid.money += payout;
      this.grid.trips += 1;
      this.spawnCar(path, payout, circles);
    }
    this.refreshHud();
  }

  private pickCarTexture(): string {
    return Phaser.Utils.Array.GetRandom([...CAR_KEYS]) as string;
  }

  private spawnCar(
    path: Array<[number, number]>,
    payout: number,
    circles: number,
  ): void {
    if (path.length < 2) return;
    const carId = this.traffic.createCarId();
    const [sx, sy] = path[0];
    const firstDx = path[1][0] - sx;
    const firstDy = path[1][1] - sy;
    const startDir = dirFromDelta(firstDx, firstDy);

    // Only blocked by another car already leaving in the same direction
    if (!this.traffic.canSpawn(sx, sy, carId, startDir)) return;

    this.traffic.occupy(sx, sy, carId, startDir);
    const start = this.laneWorldPos(sx, sy, firstDx, firstDy);
    const car = this.add
      .image(start.x, start.y, this.pickCarTexture())
      .setScale(SCALE)
      .setDepth(10);
    this.ignoreOnUiCam(car);
    car.setAngle(this.facingAngle(sx, sy, path[1][0], path[1][1]));

    this.sim.activeCars += 1;
    const baseStep = this.sim.carStepMs(circles);

    const finish = () => {
      this.setCarWaiting(carId, false);
      this.traffic.releaseAll(carId);
      this.sim.activeCars = Math.max(0, this.sim.activeCars - 1);
      if (!car.active) return;
      const tip = this.add
        .text(car.x, car.y - 12, `+$${payout}`, {
          fontFamily: "monospace",
          fontSize: "12px",
          color: "#7ec8a3",
        })
        .setOrigin(0.5)
        .setDepth(30);
      this.ignoreOnUiCam(tip);
      this.tweens.add({
        targets: tip,
        y: tip.y - 18,
        alpha: 0,
        duration: 500,
        onComplete: () => tip.destroy(),
      });
      car.destroy();
    };

    const advance = (index: number) => {
      if (this.ended || !car.active) {
        this.setCarWaiting(carId, false);
        this.traffic.releaseAll(carId);
        this.sim.activeCars = Math.max(0, this.sim.activeCars - 1);
        if (car.active) car.destroy();
        return;
      }
      if (index >= path.length - 1) {
        finish();
        return;
      }

      const [cx, cy] = path[index];
      const [nx, ny] = path[index + 1];
      const dir = dirFromDelta(nx - cx, ny - cy);

      const tryMove = () => {
        if (this.ended || !car.active) {
          this.setCarWaiting(carId, false);
          this.traffic.releaseAll(carId);
          this.sim.activeCars = Math.max(0, this.sim.activeCars - 1);
          if (car.active) car.destroy();
          return;
        }

        // Wait only for same-lane traffic or conflicting intersection moves
        if (!this.traffic.canEnter(this.grid, carId, nx, ny, dir)) {
          this.setCarWaiting(carId, true);
          this.time.delayedCall(120, tryMove);
          return;
        }

        this.setCarWaiting(carId, false);
        this.traffic.occupy(nx, ny, carId, dir);
        const pos = this.laneWorldPos(nx, ny, nx - cx, ny - cy);
        const angle = this.facingAngle(cx, cy, nx, ny);
        const turning =
          index + 2 < path.length &&
          this.facingAngle(cx, cy, nx, ny) !==
            this.facingAngle(nx, ny, path[index + 2][0], path[index + 2][1]);
        const enteringJunction = isIntersection(this.grid, nx, ny);
        const duration =
          baseStep + (enteringJunction ? 70 : 0) + (turning ? 60 : 0);

        car.setAngle(angle);
        this.tweens.add({
          targets: car,
          x: pos.x,
          y: pos.y,
          duration,
          ease: "Linear",
          onComplete: () => {
            this.traffic.release(cx, cy, carId);
            advance(index + 1);
          },
        });
      };

      // Brief check at stop line only when entering a junction
      if (isIntersection(this.grid, nx, ny)) {
        this.time.delayedCall(60, tryMove);
      } else {
        tryMove();
      }
    };

    advance(0);
  }

  /** Right-hand lane offset from travel direction (dx, dy). */
  private laneWorldPos(
    x: number,
    y: number,
    travelDx: number,
    travelDy: number,
  ): { x: number; y: number } {
    const cx = this.worldRoot.x + x * this.cell + this.cell / 2;
    const cy = this.worldRoot.y + y * this.cell + this.cell / 2;
    const lane = 4;
    if (travelDx > 0) return { x: cx, y: cy + lane }; // east → keep right (south)
    if (travelDx < 0) return { x: cx, y: cy - lane }; // west → north
    if (travelDy > 0) return { x: cx - lane, y: cy }; // south → west
    if (travelDy < 0) return { x: cx + lane, y: cy }; // north → east
    return { x: cx, y: cy };
  }

  private facingAngle(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
  ): number {
    if (x1 > x0) return 90;
    if (x1 < x0) return -90;
    if (y1 > y0) return 180;
    return 0;
  }

  endRun(): void {
    if (this.ended) return;
    this.ended = true;
    if (!this.sim.outOfLives) {
      this.sim.recomputeHappiness(this.grid);
    }
    const avg = this.sim.avgHappiness();
    const result: RunResult = {
      population: this.sim.population,
      happiness: this.sim.happiness,
      peakHappiness: this.sim.peakHappiness,
      avgHappiness: avg,
      money: this.grid.money,
      trips: this.grid.trips,
      roadsBuilt: this.grid.roadsBuilt,
      roundabouts: this.grid.roundabouts,
      amenities: this.grid.amenitiesBuilt,
      breweries: this.grid.countByKind("brewery"),
      dogParks: this.grid.countByKind("dog_park"),
      lifestyle: { ...this.sim.lifestyle },
      outOfLives: this.sim.outOfLives,
      heartsLeft: this.sim.hearts,
      heartsLost: this.sim.heartsLost,
      difficulty: this.sim.difficulty.id,
      grade: gradeFor(avg, this.sim.outOfLives),
      timeLeft: this.secondsLeft,
      nickname: nicknameFor(
        this.sim.happiness,
        this.sim.population,
        this.grid.trips,
        this.sim.lifestyle,
        this.sim.outOfLives,
      ),
    };
    this.scene.start("Results", result);
  }
}
